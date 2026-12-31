import { NextRequest, NextResponse } from "next/server";

const REVERSE_CACHE = new Map<
  string,
  { data: { name: string; address: string; area: string; city: string }; expiresAt: number }
>();
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes

function getCachedReverse(key: string) {
  const hit = REVERSE_CACHE.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    REVERSE_CACHE.delete(key);
    return null;
  }
  return hit.data;
}

function setCachedReverse(
  key: string,
  data: { name: string; address: string; area: string; city: string }
) {
  if (REVERSE_CACHE.size > 500) {
    const firstKey = REVERSE_CACHE.keys().next().value;
    if (firstKey) REVERSE_CACHE.delete(firstKey);
  }
  REVERSE_CACHE.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

interface NominatimReverse {
  name?: string;
  display_name?: string;
  address?: {
    amenity?: string;
    leisure?: string;
    building?: string;
    road?: string;
    residential?: string;
    suburb?: string;
    neighbourhood?: string;
    quarter?: string;
    hamlet?: string;
    village?: string;
    city_district?: string;
    state_district?: string;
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

  const latNum = Number(lat);
  const lngNum = Number(lng);
  const cacheKey =
    Number.isFinite(latNum) && Number.isFinite(lngNum)
      ? `${latNum.toFixed(4)},${lngNum.toFixed(4)}`
      : `${lat},${lng}`;
  const cached = getCachedReverse(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  const googleKey =
    process.env.GOOGLE_MAPS_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (googleKey) {
    try {
      const gUrl = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(lat)},${encodeURIComponent(lng)}&key=${encodeURIComponent(googleKey)}`;
      const gRes = await fetch(gUrl, { signal: AbortSignal.timeout(4000) });
      if (gRes.ok) {
        const gData = (await gRes.json()) as {
          results?: Array<{
            formatted_address?: string;
            address_components?: Array<{
              long_name: string;
              types: string[];
            }>;
          }>;
        };
        const first = gData.results?.[0];
        if (first?.address_components?.length) {
          const pick = (t: string) =>
            first.address_components?.find((c) => c.types.includes(t))?.long_name || "";
          const city = pick("locality") || pick("administrative_area_level_2");
          const area =
            pick("sublocality_level_1") ||
            pick("sublocality") ||
            pick("neighborhood") ||
            pick("sublocality_level_2") ||
            pick("route") ||
            "";
          const name = pick("premise") || pick("route") || area;
          return NextResponse.json({
            name,
            address: first.formatted_address || "",
            area,
            city,
          });
        }
      }
    } catch {
      // Fall through to TomTom / Nominatim
    }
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
              localName?: string;
              neighbourhood?: string;
              municipalitySubdivision?: string;
              municipality?: string;
            };
          }>;
        };
        const a = data.addresses?.[0]?.address;
        if (a?.freeformAddress) {
          const ttCity = a.municipality || "";
          const ttSub =
            a.neighbourhood ||
            (a.municipalitySubdivision &&
            a.municipalitySubdivision.toLowerCase() !== ttCity.toLowerCase()
              ? a.municipalitySubdivision
              : "") ||
            (a.localName && a.localName.toLowerCase() !== ttCity.toLowerCase()
              ? a.localName
              : "") ||
            a.streetName ||
            "";
          const isRoadOnly =
            !ttSub || /\b(road|street|rd|st|ave|avenue|lane|marg|highway)\b/i.test(ttSub);
          if (!isRoadOnly) {
            return NextResponse.json({
              name: a.streetName || ttSub || "",
              address: a.freeformAddress,
              area: ttSub,
              city: ttCity,
            });
          }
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
    const cityName = addr.city || addr.town || addr.state_district || "";
    const rawDistrict =
      addr.city_district && !addr.city_district.toLowerCase().includes(cityName.toLowerCase() || "___")
        ? addr.city_district
        : "";
    let area =
      addr.neighbourhood ||
      addr.suburb ||
      addr.quarter ||
      addr.hamlet ||
      addr.village ||
      addr.residential ||
      rawDistrict ||
      (displayParts[1] && displayParts[1].toLowerCase() !== cityName.toLowerCase() ? displayParts[1] : "") ||
      addr.road ||
      "";
    const city = cityName || addr.city_district || "";
    const address = displayParts.slice(0, 4).join(", ");

    // If Nominatim only gave a road or empty area, enrich via Photon (free OSM), BigDataCloud, and India Post pincode
    const isRoadOrEmpty =
      !area || /\b(road|street|rd|st|ave|avenue|lane|marg|highway)\b/i.test(area);
    if (isRoadOrEmpty) {
      try {
        const photonRes = await fetch(
          `https://photon.komoot.io/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&lang=en`,
          { signal: AbortSignal.timeout(3000) }
        );
        if (photonRes.ok) {
          const pData = (await photonRes.json()) as {
            features?: Array<{
              properties?: {
                district?: string;
                locality?: string;
                suburb?: string;
                city?: string;
              };
            }>;
          };
          const props = pData.features?.[0]?.properties;
          const pArea = props?.locality || props?.suburb || props?.district || "";
          if (
            pArea &&
            pArea.toLowerCase() !== (props?.city || city).toLowerCase() &&
            !/\b(road|street|rd|st|ave|avenue|lane|marg|highway)\b/i.test(pArea)
          ) {
            area = pArea;
          }
        }
      } catch {
        // Continue to BigDataCloud / India Post
      }
    }

    if (!area || /\b(road|street|rd|st|ave|avenue|lane|marg|highway)\b/i.test(area)) {
      try {
        const bdc = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}&localityLanguage=en`,
          { signal: AbortSignal.timeout(3000) }
        );
        if (bdc.ok) {
          const bData = (await bdc.json()) as {
            locality?: string;
            city?: string;
            postcode?: string;
          };
          if (
            bData.locality &&
            bData.locality.toLowerCase() !== (bData.city || city).toLowerCase() &&
            !/\b(road|street|rd|st|ave|avenue|lane|marg|highway)\b/i.test(bData.locality)
          ) {
            area = bData.locality;
          } else {
            const pinMatch =
              bData.postcode?.match(/\b\d{6}\b/) ||
              (data.display_name || "").match(/\b\d{6}\b/);
            if (pinMatch) {
              const pinRes = await fetch(
                `https://api.postalpincode.in/pincode/${pinMatch[0]}`,
                { signal: AbortSignal.timeout(2500) }
              );
              if (pinRes.ok) {
                const pinJson = (await pinRes.json()) as Array<{
                  Status?: string;
                  PostOffice?: Array<{ Name?: string; Block?: string }>;
                }>;
                const po = pinJson?.[0]?.PostOffice?.[0];
                const poName = po?.Name || po?.Block;
                if (poName && poName.toLowerCase() !== city.toLowerCase()) {
                  area = poName;
                }
              }
            }
          }
        }
      } catch {
        // Keep best available area
      }
    }

    const payload = { name, address, area, city };
    if (area || city) setCachedReverse(cacheKey, payload);
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json({ name: "", address: "", area: "" });
  }
}
