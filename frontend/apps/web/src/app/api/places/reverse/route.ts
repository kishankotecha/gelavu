import { NextRequest, NextResponse } from "next/server";

interface NominatimReverse {
  name?: string;
  display_name?: string;
  address?: {
    amenity?: string;
    leisure?: string;
    building?: string;
    road?: string;
    suburb?: string;
    neighbourhood?: string;
    quarter?: string;
    city_district?: string;
    city?: string;
    town?: string;
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");

  if (!lat || !lng) {
    return NextResponse.json({ error: "Missing coordinates" }, { status: 400 });
  }

  const tomtomKey = process.env.TOMTOM_API_KEY;
  if (tomtomKey) {
    try {
      const ttUrl = `https://api.tomtom.com/search/2/reverseGeocode/${encodeURIComponent(
        lat
      )},${encodeURIComponent(lng)}.json?key=${encodeURIComponent(tomtomKey)}&radius=100`;
      const ttRes = await fetch(ttUrl, { signal: AbortSignal.timeout(4000) });
      if (ttRes.ok) {
        const data = (await ttRes.json()) as {
          addresses?: Array<{
            address?: {
              freeformAddress?: string;
              streetName?: string;
              municipalitySubdivision?: string;
              municipality?: string;
            };
          }>;
        };
        const a = data.addresses?.[0]?.address;
        if (a?.freeformAddress) {
          return NextResponse.json({
            name: a.streetName || a.municipalitySubdivision || "",
            address: a.freeformAddress,
            area: a.municipalitySubdivision || a.municipality || "",
            city: a.municipality || "",
          });
        }
      }
    } catch {
      // Fall back to Nominatim
    }
  }

  try {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("lat", lat);
    url.searchParams.set("lon", lng);
    url.searchParams.set("addressdetails", "1");

    const res = await fetch(url.toString(), {
      headers: {
        Accept: "application/json",
        "User-Agent": "GelavuBadminton/1.0 (https://gelavu.in)",
      },
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) {
      return NextResponse.json({ name: "", address: "", area: "" });
    }

    const data = (await res.json()) as NominatimReverse;
    const addr = data.address ?? {};
    const displayParts = (data.display_name || "").split(",").map((s) => s.trim());

    const name =
      data.name ||
      addr.leisure ||
      addr.amenity ||
      addr.building ||
      addr.road ||
      displayParts[0] ||
      "";
    const area =
      addr.suburb ||
      addr.neighbourhood ||
      addr.quarter ||
      addr.city_district ||
      addr.city ||
      addr.town ||
      "";
    const city = addr.city || addr.town || addr.city_district || "";
    const address = displayParts.slice(0, 4).join(", ");

    return NextResponse.json({ name, address, area, city });
  } catch {
    return NextResponse.json({ name: "", address: "", area: "" });
  }
}
