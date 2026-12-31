import { NextRequest, NextResponse } from "next/server";

export interface PlaceSearchResult {
  id: string;
  name: string;
  address: string;
  area: string;
  city?: string;
  lat: number;
  lng: number;
  category?: string;
  isSport?: boolean;
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    osm_type?: string;
    osm_key?: string;
    osm_value?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    suburb?: string;
    locality?: string;
    city?: string;
    state?: string;
    postcode?: string;
    countrycode?: string;
  };
}

interface NominatimItem {
  place_id?: number;
  osm_id?: number;
  display_name?: string;
  name?: string;
  lat?: string;
  lon?: string;
  type?: string;
  class?: string;
  address?: {
    suburb?: string;
    neighbourhood?: string;
    quarter?: string;
    city_district?: string;
    city?: string;
    town?: string;
  };
}

const SPORTS_VALUES = new Set([
  "sports_centre",
  "sports_hall",
  "stadium",
  "pitch",
  "fitness_centre",
  "badminton",
  "club",
  "recreation_ground",
  "athletics",
  "sports center",
]);

function isSportsPlace(name: string, key?: string, value?: string): boolean {
  return (
    key === "leisure" ||
    key === "sport" ||
    (value ? SPORTS_VALUES.has(value.toLowerCase()) : false) ||
    /badminton|arena|sports|shuttle|court|club|stadium|academy|gym|turf|smash/i.test(name)
  );
}

function formatPhotonAddress(p: NonNullable<PhotonFeature["properties"]>, cityFallback: string): string {
  const parts = [
    p.housenumber && p.street ? `${p.housenumber} ${p.street}` : p.street,
    p.suburb || p.district || p.locality,
    p.city || cityFallback,
    p.state,
    p.postcode,
  ].filter(Boolean);
  return Array.from(new Set(parts)).join(", ");
}

async function searchTomTom(
  query: string,
  lat: string,
  lng: string,
  city: string,
  apiKey: string
): Promise<PlaceSearchResult[]> {
  const url = new URL(
    `https://api.tomtom.com/search/2/search/${encodeURIComponent(query)}.json`
  );
  url.searchParams.set("key", apiKey);
  url.searchParams.set("typeahead", "true");
  url.searchParams.set("countrySet", "IN");
  url.searchParams.set("lat", lat);
  url.searchParams.set("lon", lng);
  url.searchParams.set("limit", "10");
  url.searchParams.set("language", "en-US");

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(4500) });
  if (!res.ok) return [];

  const data = (await res.json()) as {
    results?: Array<{
      id?: string;
      poi?: { name?: string; categories?: string[] };
      address?: {
        freeformAddress?: string;
        municipalitySubdivision?: string;
        municipality?: string;
        streetName?: string;
      };
      position?: { lat?: number; lon?: number };
    }>;
  };

  const out: PlaceSearchResult[] = [];
  for (const r of data.results ?? []) {
    const latNum = r.position?.lat;
    const lngNum = r.position?.lon;
    if (typeof latNum !== "number" || typeof lngNum !== "number") continue;

    const name = r.poi?.name || r.address?.streetName || r.address?.freeformAddress || "";
    if (!name) continue;

    const category = r.poi?.categories?.[0];
    const area =
      r.address?.municipalitySubdivision || r.address?.municipality || city;
    const address = r.address?.freeformAddress || `${name}, ${city}`;

    out.push({
      id: `tt-${r.id ?? `${latNum}-${lngNum}`}`,
      name,
      address,
      area,
      city: r.address?.municipality || city,
      lat: latNum,
      lng: lngNum,
      category,
      isSport: isSportsPlace(name, undefined, category),
    });
  }
  return out;
}

async function searchHere(
  query: string,
  lat: string,
  lng: string,
  city: string,
  apiKey: string
): Promise<PlaceSearchResult[]> {
  const url = new URL("https://discover.search.hereapi.com/v1/discover");
  url.searchParams.set("at", `${lat},${lng}`);
  url.searchParams.set("q", query);
  url.searchParams.set("in", "countryCode:IND");
  url.searchParams.set("limit", "10");
  url.searchParams.set("apiKey", apiKey);

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(4500) });
  if (!res.ok) return [];

  const data = (await res.json()) as {
    items?: Array<{
      id?: string;
      title?: string;
      address?: { label?: string; district?: string; city?: string };
      position?: { lat?: number; lng?: number };
      categories?: Array<{ name?: string }>;
    }>;
  };

  const out: PlaceSearchResult[] = [];
  for (const item of data.items ?? []) {
    const latNum = item.position?.lat;
    const lngNum = item.position?.lng;
    if (typeof latNum !== "number" || typeof lngNum !== "number" || !item.title) continue;
    const category = item.categories?.[0]?.name;
    out.push({
      id: `here-${item.id ?? `${latNum}-${lngNum}`}`,
      name: item.title,
      address: item.address?.label || `${item.title}, ${city}`,
      area: item.address?.district || item.address?.city || city,
      lat: latNum,
      lng: lngNum,
      category,
      isSport: isSportsPlace(item.title, undefined, category),
    });
  }
  return out;
}

async function searchRadar(
  query: string,
  lat: string,
  lng: string,
  city: string,
  apiKey: string
): Promise<PlaceSearchResult[]> {
  const url = new URL("https://api.radar.io/v1/search/autocomplete");
  url.searchParams.set("query", query);
  url.searchParams.set("near", `${lat},${lng}`);
  url.searchParams.set("countryCode", "IN");
  url.searchParams.set("limit", "10");

  const res = await fetch(url.toString(), {
    headers: { Authorization: apiKey },
    signal: AbortSignal.timeout(4500),
  });
  if (!res.ok) return [];

  const data = (await res.json()) as {
    addresses?: Array<{
      placeLabel?: string;
      formattedAddress?: string;
      neighborhood?: string;
      city?: string;
      latitude?: number;
      longitude?: number;
    }>;
  };

  const out: PlaceSearchResult[] = [];
  for (const a of data.addresses ?? []) {
    if (typeof a.latitude !== "number" || typeof a.longitude !== "number") continue;
    const name = a.placeLabel || a.formattedAddress || "";
    if (!name) continue;
    out.push({
      id: `radar-${a.latitude}-${a.longitude}`,
      name,
      address: a.formattedAddress || `${name}, ${city}`,
      area: a.neighborhood || a.city || city,
      lat: a.latitude,
      lng: a.longitude,
      isSport: isSportsPlace(name),
    });
  }
  return out;
}

async function searchGeoapify(
  query: string,
  lat: string,
  lng: string,
  city: string,
  apiKey: string
): Promise<PlaceSearchResult[]> {
  const url = new URL("https://api.geoapify.com/v1/geocode/autocomplete");
  url.searchParams.set("text", query);
  url.searchParams.set("filter", "countrycode:in");
  url.searchParams.set("bias", `proximity:${lng},${lat}`);
  url.searchParams.set("limit", "10");
  url.searchParams.set("apiKey", apiKey);

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(4500) });
  if (!res.ok) return [];

  const data = (await res.json()) as {
    features?: Array<{
      properties?: {
        place_id?: string;
        name?: string;
        formatted?: string;
        suburb?: string;
        district?: string;
        city?: string;
        category?: string;
        lat?: number;
        lon?: number;
      };
    }>;
  };

  const out: PlaceSearchResult[] = [];
  for (const f of data.features ?? []) {
    const p = f.properties;
    if (!p || typeof p.lat !== "number" || typeof p.lon !== "number") continue;
    const name = p.name || p.formatted?.split(",")[0] || "";
    if (!name) continue;
    out.push({
      id: `geo-${p.place_id ?? `${p.lat}-${p.lon}`}`,
      name,
      address: p.formatted || `${name}, ${city}`,
      area: p.suburb || p.district || p.city || city,
      lat: p.lat,
      lng: p.lon,
      category: p.category,
      isSport: isSportsPlace(name, undefined, p.category),
    });
  }
  return out;
}

async function searchGooglePlaces(
  query: string,
  lat: string,
  lng: string,
  city: string,
  apiKey: string
): Promise<PlaceSearchResult[]> {
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress,places.location,places.primaryTypeDisplayName",
    },
    body: JSON.stringify({
      textQuery: query,
      regionCode: "IN",
      locationBias: {
        circle: {
          center: { latitude: Number(lat), longitude: Number(lng) },
          radius: 45000,
        },
      },
      maxResultCount: 10,
    }),
    signal: AbortSignal.timeout(4500),
  });

  if (!res.ok) return [];
  const data = (await res.json()) as {
    places?: Array<{
      id?: string;
      displayName?: { text?: string };
      formattedAddress?: string;
      location?: { latitude?: number; longitude?: number };
      primaryTypeDisplayName?: { text?: string };
    }>;
  };

  const out: PlaceSearchResult[] = [];
  for (const p of data.places ?? []) {
    const latNum = p.location?.latitude;
    const lngNum = p.location?.longitude;
    const name = p.displayName?.text || "";
    if (typeof latNum !== "number" || typeof lngNum !== "number" || !name) continue;
    const addr = p.formattedAddress || `${name}, ${city}`;
    const area = addr.split(",").map((s) => s.trim())[1] || city;
    const category = p.primaryTypeDisplayName?.text;
    out.push({
      id: p.id || `g-${latNum}-${lngNum}`,
      name,
      address: addr,
      area,
      lat: latNum,
      lng: lngNum,
      category,
      isSport: isSportsPlace(name, undefined, category),
    });
  }
  return out;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const city = (searchParams.get("city") || "Bengaluru").trim();
  const lat = searchParams.get("lat") || "12.9716";
  const lng = searchParams.get("lng") || "77.5946";
  const west = searchParams.get("west") || "77.38";
  const south = searchParams.get("south") || "12.72";
  const east = searchParams.get("east") || "77.88";
  const north = searchParams.get("north") || "13.28";
  const sportsFirst = searchParams.get("sportsOnly") === "1";

  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const results: PlaceSearchResult[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: PlaceSearchResult) => {
    const key = `${item.name.toLowerCase()}|${item.lat.toFixed(3)}|${item.lng.toFixed(3)}`;
    if (seen.has(key)) return;
    seen.add(key);
    results.push(item);
  };

  // Search across all of India using the user's exact query (with soft lat/lng proximity bias)
  const queryText = q;

  // 1. Commercial-grade providers (when API keys are configured in .env.local)
  const googleKey = process.env.GOOGLE_MAPS_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const tomtomKey = process.env.TOMTOM_API_KEY;
  const hereKey = process.env.HERE_API_KEY;
  const radarKey = process.env.RADAR_API_KEY;
  const geoapifyKey = process.env.GEOAPIFY_API_KEY;

  const commercialTasks: Array<Promise<PlaceSearchResult[]>> = [];
  if (googleKey) commercialTasks.push(searchGooglePlaces(queryText, lat, lng, city, googleKey));
  if (tomtomKey) commercialTasks.push(searchTomTom(queryText, lat, lng, city, tomtomKey));
  if (hereKey) commercialTasks.push(searchHere(queryText, lat, lng, city, hereKey));
  if (radarKey) commercialTasks.push(searchRadar(queryText, lat, lng, city, radarKey));
  if (geoapifyKey) commercialTasks.push(searchGeoapify(queryText, lat, lng, city, geoapifyKey));

  if (commercialTasks.length > 0) {
    const settled = await Promise.allSettled(commercialTasks);
    for (const s of settled) {
      if (s.status === "fulfilled") {
        for (const item of s.value) pushUnique(item);
      }
    }
  }

async function searchOverpassSports(
  q: string,
  west: string | number,
  south: string | number,
  east: string | number,
  north: string | number,
  city: string
): Promise<PlaceSearchResult[]> {
  const safeQ = q.replace(/["\\^$.*+?()[\]{}|]/g, " ").trim().slice(0, 60);
  if (!safeQ) return [];
  const pattern = safeQ.split(/\s+/).filter(Boolean).slice(0, 3).join(".*");
  const bbox = `${south},${west},${north},${east}`;
  const ql = `[out:json][timeout:4];(node["leisure"~"sports_centre|stadium|pitch|fitness_centre"]["name"~"${pattern}",i](${bbox});way["leisure"~"sports_centre|stadium|pitch|fitness_centre"]["name"~"${pattern}",i](${bbox});node["sport"]["name"~"${pattern}",i](${bbox}););out center 8;`;

  try {
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `data=${encodeURIComponent(ql)}`,
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      elements?: Array<{
        id: number;
        type: string;
        lat?: number;
        lon?: number;
        center?: { lat: number; lon: number };
        tags?: Record<string, string>;
      }>;
    };
    const out: PlaceSearchResult[] = [];
    for (const el of data.elements ?? []) {
      const latNum = el.lat ?? el.center?.lat;
      const lngNum = el.lon ?? el.center?.lon;
      const tags = el.tags ?? {};
      const name = tags.name;
      if (!name || latNum == null || lngNum == null) continue;
      const area =
        tags["addr:suburb"] ||
        tags["addr:neighbourhood"] ||
        tags["addr:city"] ||
        city;
      const address =
        tags["addr:full"] ||
        [tags["addr:street"], area, city].filter(Boolean).join(", ") ||
        `${name}, ${city}`;
      out.push({
        id: `overpass-${el.type}-${el.id}`,
        name,
        address,
        area,
        city: tags["addr:city"] || city,
        lat: latNum,
        lng: lngNum,
        category: tags.sport || tags.leisure || "sports_centre",
        isSport: true,
      });
    }
    return out;
  } catch {
    return [];
  }
}

  // 2. Always supplement / fallback with zero-key OpenStreetMap (Photon + Nominatim + Overpass)
  if (results.length < 6) {
    const nomQuery = `${q}, India`;
    const [photonRes, nomRes, overpassRes] = await Promise.allSettled([
      (async () => {
        const url = new URL("https://photon.komoot.io/api/");
        url.searchParams.set("q", queryText);
        url.searchParams.set("lat", lat);
        url.searchParams.set("lon", lng);
        url.searchParams.set("location_bias_scale", "0.2");
        url.searchParams.set("limit", "10");
        url.searchParams.set("lang", "en");

        const res = await fetch(url.toString(), {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(4500),
        });
        if (!res.ok) return [];
        const data = (await res.json()) as { features?: PhotonFeature[] };
        return data.features ?? [];
      })(),
      (async () => {
        const url = new URL("https://nominatim.openstreetmap.org/search");
        url.searchParams.set("q", nomQuery);
        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("addressdetails", "1");
        url.searchParams.set("countrycodes", "in");
        url.searchParams.set("viewbox", `${west},${north},${east},${south}`);
        url.searchParams.set("bounded", "0");
        url.searchParams.set("limit", "8");

        const res = await fetch(url.toString(), {
          headers: {
            Accept: "application/json",
            "User-Agent": "GelavuBadminton/1.0 (https://gelavu.in)",
          },
          signal: AbortSignal.timeout(4500),
        });
        if (!res.ok) return [];
        return (await res.json()) as NominatimItem[];
      })(),
      searchOverpassSports(q, west, south, east, north, city),
    ]);

    if (photonRes.status === "fulfilled") {
      for (const f of photonRes.value) {
        const coords = f.geometry?.coordinates;
        const p = f.properties;
        if (!coords || !p) continue;
        if (p.countrycode && p.countrycode.toUpperCase() !== "IN") continue;

        const [lonVal, latVal] = coords;
        const name = p.name || p.street || p.suburb || p.locality || "";
        if (!name) continue;

        const area = p.suburb || p.district || p.locality || p.city || city;
        const address = formatPhotonAddress(p, city) || `${name}, ${city}`;
        const sport = isSportsPlace(name, p.osm_key, p.osm_value);

        pushUnique({
          id: `osm-${p.osm_type ?? "n"}-${p.osm_id ?? `${latVal}-${lonVal}`}`,
          name,
          address,
          area,
          lat: latVal,
          lng: lonVal,
          category: p.osm_value || p.osm_key,
          isSport: sport,
        });
      }
    }

    if (nomRes.status === "fulfilled") {
      for (const item of nomRes.value) {
        const latNum = Number(item.lat);
        const lngNum = Number(item.lon);
        if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) continue;

        const displayParts = (item.display_name || "").split(",").map((s) => s.trim());
        const name = item.name || displayParts[0] || "";
        if (!name) continue;

        const addr = item.address ?? {};
        const area =
          addr.suburb ||
          addr.neighbourhood ||
          addr.quarter ||
          addr.city_district ||
          addr.city ||
          addr.town ||
          city;

        const address = displayParts.slice(0, 4).join(", ") || `${name}, ${city}`;
        const sport = isSportsPlace(name, item.class, item.type);

        pushUnique({
          id: `nom-${item.place_id ?? item.osm_id ?? `${latNum}-${lngNum}`}`,
          name,
          address,
          area,
          lat: latNum,
          lng: lngNum,
          category: item.type || item.class,
          isSport: sport,
        });
      }
    }

    if (overpassRes.status === "fulfilled") {
      for (const item of overpassRes.value) {
        pushUnique(item);
      }
    }
  }

  const sorted = sportsFirst
    ? [...results].sort((a, b) => Number(Boolean(b.isSport)) - Number(Boolean(a.isSport)))
    : results;

  return NextResponse.json({ results: sorted.slice(0, 10) });
}
