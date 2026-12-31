export interface CityInfo {
  id: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
  popular?: boolean;
}

export const CITIES: CityInfo[] = [
  { id: "bengaluru", name: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946, popular: true },
  { id: "hyderabad", name: "Hyderabad", state: "Telangana", lat: 17.385, lng: 78.4867, popular: true },
  { id: "chennai", name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707, popular: true },
  { id: "mumbai", name: "Mumbai", state: "Maharashtra", lat: 19.076, lng: 72.8777, popular: true },
  { id: "delhi", name: "Delhi NCR", state: "Delhi", lat: 28.6139, lng: 77.209, popular: true },
  { id: "pune", name: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567, popular: true },
  { id: "mysuru", name: "Mysuru", state: "Karnataka", lat: 12.2958, lng: 76.6394, popular: true },
  { id: "mangaluru", name: "Mangaluru", state: "Karnataka", lat: 12.9141, lng: 74.856, popular: true },
  { id: "hubballi", name: "Hubballi", state: "Karnataka", lat: 15.3647, lng: 75.124, popular: true },
  { id: "kochi", name: "Kochi", state: "Kerala", lat: 9.9312, lng: 76.2673, popular: true },
  { id: "kolkata", name: "Kolkata", state: "West Bengal", lat: 22.5726, lng: 88.3639, popular: true },
  { id: "ahmedabad", name: "Ahmedabad", state: "Gujarat", lat: 23.0225, lng: 72.5714, popular: true },
  { id: "chandigarh", name: "Chandigarh", state: "Punjab / Haryana", lat: 30.7333, lng: 76.7794 },
  { id: "jaipur", name: "Jaipur", state: "Rajasthan", lat: 26.9124, lng: 75.7873 },
  { id: "lucknow", name: "Lucknow", state: "Uttar Pradesh", lat: 26.8467, lng: 80.9462 },
  { id: "indore", name: "Indore", state: "Madhya Pradesh", lat: 22.7196, lng: 75.8577 },
  { id: "coimbatore", name: "Coimbatore", state: "Tamil Nadu", lat: 11.0168, lng: 76.9558 },
  { id: "goa", name: "Goa", state: "Goa", lat: 15.2993, lng: 74.124 },
  { id: "visakhapatnam", name: "Visakhapatnam", state: "Andhra Pradesh", lat: 17.6868, lng: 83.2185 },
  { id: "nagpur", name: "Nagpur", state: "Maharashtra", lat: 21.1458, lng: 79.0882 },
  { id: "belagavi", name: "Belagavi", state: "Karnataka", lat: 15.8497, lng: 74.4977 },
  { id: "thiruvananthapuram", name: "Thiruvananthapuram", state: "Kerala", lat: 8.5241, lng: 76.9366 },
];

export const POPULAR_CITIES = CITIES.filter((c) => c.popular);

const STORAGE_KEY = "gelavu:selected_city";
const STORAGE_META_KEY = "gelavu:city_meta";
export const CITY_EVENT = "gelavu:city_change";

export interface CityMeta {
  city: string;
  method: "gps" | "ip" | "manual";
  timestamp: number;
  lat?: number;
  lng?: number;
  state?: string;
}

interface NominatimItem {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    state_district?: string;
    county?: string;
    state?: string;
  };
}

/** Real-time pan-India city/town/district search via OpenStreetMap Nominatim (`countrycodes=in`). */
export async function searchIndiaPlaces(query: string, signal?: AbortSignal): Promise<CityInfo[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&addressdetails=1&limit=12&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: signal ?? AbortSignal.timeout(4500),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as NominatimItem[];
    if (!Array.isArray(data)) return [];

    const seen = new Set<string>();
    const results: CityInfo[] = [];

    for (const item of data) {
      const addr = item.address ?? {};
      const rawName =
        addr.city ||
        addr.town ||
        addr.municipality ||
        addr.village ||
        addr.state_district ||
        addr.county ||
        item.display_name.split(",")[0]?.trim();
      const name = (rawName || "").replace(/\s+District$/i, "").trim();
      const state = (addr.state || "India").trim();
      if (!name) continue;

      const key = `${name.toLowerCase()}::${state.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const lat = Number.parseFloat(item.lat);
      const lng = Number.parseFloat(item.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      results.push({
        id: `in-${item.place_id}`,
        name,
        state,
        lat,
        lng,
      });
    }
    return results;
  } catch {
    return [];
  }
}

// Haversine formula to compute distance in km between two lat/lng coordinates
export function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Find closest supported sports city from coordinates
export function findClosestCity(lat: number, lng: number): CityInfo {
  let closest = CITIES[0];
  let minDistance = Infinity;

  for (const city of CITIES) {
    const d = getDistanceKm(lat, lng, city.lat, city.lng);
    if (d < minDistance) {
      minDistance = d;
      closest = city;
    }
  }

  return closest;
}

// Reverse geocode via BigDataCloud (free client-side reverse geocoding with no key requirement)
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (res.ok) {
      const data = await res.json();
      const detectedName = data.city || data.locality || data.principalSubdivision;
      if (detectedName) {
        // Match with known cities if possible
        const match = CITIES.find(
          (c) =>
            c.name.toLowerCase() === detectedName.toLowerCase() ||
            detectedName.toLowerCase().includes(c.name.toLowerCase()) ||
            c.name.toLowerCase().includes(detectedName.toLowerCase())
        );
        if (match) return match.name;
        return detectedName;
      }
    }
  } catch {
    // If external service fails, fallback to distance calculation
  }

  const closest = findClosestCity(lat, lng);
  return closest.name;
}

export interface LiveIpLocation {
  ip: string;
  city: string;
  area: string;
  region: string;
  postal: string;
  lat: number | null;
  lng: number | null;
  isp: string;
  country: string;
  source: string;
}

/** Live city for this network, resolved from the visitor public IP. */
export async function detectLiveIpLocation(): Promise<LiveIpLocation | null> {
  try {
    const res = await fetch("/api/places/ip-location", {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<LiveIpLocation>;
    if (!data.city) return null;
    return {
      ip: data.ip || "",
      city: data.city,
      area: data.area || "",
      region: data.region || "",
      postal: data.postal || "",
      lat: data.lat ?? null,
      lng: data.lng ?? null,
      isp: data.isp || "",
      country: data.country || "",
      source: data.source || "ip",
    };
  } catch {
    return null;
  }
}

export async function detectCityByIP(): Promise<string | null> {
  const live = await detectLiveIpLocation();
  return live?.city || null;
}

export interface AccurateLocation {
  city: string;
  area: string;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  method: "gps" | "ip";
  source: string;
}

function readBrowserPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Geolocation is not available"));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 0,
    });
  });
}

async function reverseLiveCoords(lat: number, lng: number): Promise<AccurateLocation | null> {
  const res = await fetch(
    `/api/places/locate?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`,
    { cache: "no-store", signal: AbortSignal.timeout(9000) }
  );
  if (!res.ok) return null;
  const data = (await res.json()) as Partial<AccurateLocation>;
  if (!data.city && !data.area) return null;
  return {
    city: data.city || "",
    area: data.area || "",
    name: data.name || "",
    address: data.address || "",
    lat,
    lng,
    method: "gps",
    source: data.source || "openstreetmap-nominatim",
  };
}

/**
 * Accurate live location:
 * 1. Device GPS coordinates
 * 2. OpenStreetMap reverse geocode to city + area
 * 3. Network IP city only if GPS is denied or unavailable
 */
export async function detectAccurateLocation(): Promise<AccurateLocation | null> {
  try {
    const position = await readBrowserPosition();
    const precise = await reverseLiveCoords(position.coords.latitude, position.coords.longitude);
    if (precise) return precise;
  } catch {
    // Fall through to network IP city
  }

  const live = await detectLiveIpLocation();
  if (!live?.city) return null;
  return {
    city: live.city,
    area: "",
    name: "",
    address: "",
    lat: live.lat,
    lng: live.lng,
    method: "ip",
    source: live.source,
  };
}

// Get stored city. Empty means live IP detection has not finished yet.
export function getStoredCity(): string {
  if (typeof window === "undefined") return "";
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const paramCity = urlParams.get("city");
    if (paramCity) {
      const match = CITIES.find(
        (c) =>
          c.name.toLowerCase() === paramCity.toLowerCase() ||
          c.id.toLowerCase() === paramCity.toLowerCase() ||
          c.state.toLowerCase() === paramCity.toLowerCase()
      );
      if (match) return match.name;
    }
    return localStorage.getItem(STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function getStoredCityMeta(): CityMeta | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_META_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Set city and broadcast change
export function setStoredCity(
  city: string,
  method: "gps" | "ip" | "manual" = "manual",
  extra?: { lat?: number; lng?: number; state?: string }
) {
  if (typeof window === "undefined") return;
  try {
    const known = CITIES.find((c) => c.name.toLowerCase() === city.toLowerCase());
    localStorage.setItem(STORAGE_KEY, city);
    const meta: CityMeta = {
      city,
      method,
      timestamp: Date.now(),
      lat: extra?.lat ?? known?.lat,
      lng: extra?.lng ?? known?.lng,
      state: extra?.state ?? known?.state,
    };
    localStorage.setItem(STORAGE_META_KEY, JSON.stringify(meta));
    window.dispatchEvent(new CustomEvent(CITY_EVENT, { detail: meta }));
  } catch {
    // storage not available
  }
}
