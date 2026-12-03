import { NextRequest, NextResponse } from "next/server";

function extractFromText(raw: string): {
  lat: number | null;
  lng: number | null;
  name: string;
} {
  let lat: number | null = null;
  let lng: number | null = null;
  let name = "";

  // Pattern 1: !3dlat!4dlng (exact pin coordinate in Google Maps URLs/HTML)
  const dMatch = raw.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (dMatch) {
    lat = Number(dMatch[1]);
    lng = Number(dMatch[2]);
  }

  // Pattern 2: /@lat,lng,zoom
  if (lat === null || lng === null) {
    const atMatch = raw.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (atMatch) {
      lat = Number(atMatch[1]);
      lng = Number(atMatch[2]);
    }
  }

  // Pattern 3: center=lat%2Clng or center=lat,lng (from og:image / staticmap meta tag)
  if (lat === null || lng === null) {
    const centerMatch = raw.match(/center=(-?\d+\.\d+)(?:%2C|,)(-?\d+\.\d+)/i);
    if (centerMatch) {
      lat = Number(centerMatch[1]);
      lng = Number(centerMatch[2]);
    }
  }

  // Pattern 4: ?q=lat,lng or ?ll=lat,lng
  if (lat === null || lng === null) {
    const qMatch = raw.match(/[?&](?:q|ll)=(-?\d+\.\d+)(?:%2C|,)(-?\d+\.\d+)/i);
    if (qMatch) {
      lat = Number(qMatch[1]);
      lng = Number(qMatch[2]);
    }
  }

  // Place name from /maps/place/NAME/
  const placeMatch = raw.match(/\/maps\/place\/([^/@?&#"]+)/);
  if (placeMatch?.[1]) {
    name = decodeURIComponent(placeMatch[1].replace(/\+/g, " ")).trim();
  }

  // Fallback place name from <meta property="og:title" content="...">
  if (!name) {
    const ogTitle =
      raw.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
      raw.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i)?.[1];
    if (ogTitle) {
      name = ogTitle.replace(/\s*[-·|]\s*Google Maps.*$/i, "").trim();
    }
  }

  return { lat, lng, name };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const inputUrl = (searchParams.get("url") || "").trim();

  if (!inputUrl) {
    return NextResponse.json({ error: "Missing URL" }, { status: 400 });
  }

  let finalUrl = inputUrl;
  let htmlBody = "";

  try {
    const parsed = new URL(inputUrl);
    if (!/google\.|goo\.gl$/i.test(parsed.hostname)) {
      return NextResponse.json({ error: "Please paste a valid Google Maps link" }, { status: 400 });
    }

    // Fetch & follow redirects for short links (maps.app.goo.gl) or full URLs without coords
    if (/goo\.gl$/i.test(parsed.hostname) || !/@|!3d/.test(inputUrl)) {
      const res = await fetch(inputUrl, {
        method: "GET",
        redirect: "follow",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
        signal: AbortSignal.timeout(6000),
      });
      if (res.url) finalUrl = res.url;
      if (res.ok) {
        htmlBody = await res.text();
      }
    }
  } catch {
    return NextResponse.json({ error: "Could not resolve that Google Maps link" }, { status: 400 });
  }

  const fromUrl = extractFromText(finalUrl);
  const fromBody = htmlBody ? extractFromText(htmlBody) : { lat: null, lng: null, name: "" };

  const lat = fromUrl.lat ?? fromBody.lat;
  const lng = fromUrl.lng ?? fromBody.lng;
  let name = fromUrl.name || fromBody.name;

  if (lat === null || lng === null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json(
      {
        error:
          "Could not extract pin coordinates from that link. Open the place on Google Maps and copy the link from your browser address bar or Share button.",
      },
      { status: 422 }
    );
  }

  // Enrich address & area using TomTom first, then Nominatim fallback
  let address = "";
  let area = "";

  const tomtomKey = process.env.TOMTOM_API_KEY;
  if (tomtomKey) {
    try {
      const ttRes = await fetch(
        `https://api.tomtom.com/search/2/reverseGeocode/${lat},${lng}.json?key=${encodeURIComponent(
          tomtomKey
        )}&radius=100`,
        { signal: AbortSignal.timeout(4000) }
      );
      if (ttRes.ok) {
        const data = (await ttRes.json()) as {
          addresses?: Array<{
            address?: {
              freeformAddress?: string;
              municipalitySubdivision?: string;
              municipality?: string;
            };
          }>;
        };
        const a = data.addresses?.[0]?.address;
        if (a?.freeformAddress) {
          address = a.freeformAddress;
          area = a.municipalitySubdivision || a.municipality || "";
        }
      }
    } catch {
      // Fall back to Nominatim
    }
  }

  if (!address) {
    try {
      const revUrl = new URL("https://nominatim.openstreetmap.org/reverse");
      revUrl.searchParams.set("format", "jsonv2");
      revUrl.searchParams.set("lat", String(lat));
      revUrl.searchParams.set("lon", String(lng));
      revUrl.searchParams.set("addressdetails", "1");

      const revRes = await fetch(revUrl.toString(), {
        headers: {
          Accept: "application/json",
          "User-Agent": "GelavuBadminton/1.0 (https://gelavu.in)",
        },
        signal: AbortSignal.timeout(4000),
      });
      if (revRes.ok) {
        const data = (await revRes.json()) as {
          name?: string;
          display_name?: string;
          address?: {
            suburb?: string;
            neighbourhood?: string;
            quarter?: string;
            city_district?: string;
            city?: string;
            town?: string;
          };
        };
        const parts = (data.display_name || "").split(",").map((s) => s.trim());
        address = parts.slice(0, 4).join(", ");
        const a = data.address ?? {};
        area = a.suburb || a.neighbourhood || a.quarter || a.city_district || a.city || a.town || "";
        if (!name) {
          name = data.name || parts[0] || "Selected Venue";
        }
      }
    } catch {
      // Proceed with coordinates + name
    }
  }

  return NextResponse.json({
    id: `gmap-${lat.toFixed(5)}-${lng.toFixed(5)}`,
    name: name || "Selected Venue",
    address: address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    area,
    lat,
    lng,
  });
}
