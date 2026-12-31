import { NextRequest, NextResponse } from "next/server";

type IpPlace = {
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
};

const CACHE_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; place: IpPlace }>();

const CITY_ALIASES: Record<string, string> = {
  bangalore: "Bengaluru",
  bengaluru: "Bengaluru",
  bombay: "Mumbai",
  mumbai: "Mumbai",
  madras: "Chennai",
  chennai: "Chennai",
  calcutta: "Kolkata",
  kolkata: "Kolkata",
  "new delhi": "Delhi NCR",
  delhi: "Delhi NCR",
  "delhi ncr": "Delhi NCR",
  gurgaon: "Gurugram",
  gurugram: "Gurugram",
  trivandrum: "Thiruvananthapuram",
  cochin: "Kochi",
  mysore: "Mysuru",
  mangalore: "Mangaluru",
  hubli: "Hubballi",
  belgaum: "Belagavi",
  pondicherry: "Puducherry",
  puducherry: "Puducherry",
};

function isPrivateIp(ip: string): boolean {
  const value = ip.replace(/^::ffff:/, "").trim();
  return (
    !value ||
    value === "::1" ||
    value === "localhost" ||
    value.startsWith("127.") ||
    value.startsWith("10.") ||
    value.startsWith("192.168.") ||
    value.startsWith("169.254.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(value) ||
    value.startsWith("fc") ||
    value.startsWith("fd") ||
    value.startsWith("fe80:")
  );
}

function normalizeCity(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return CITY_ALIASES[trimmed.toLowerCase()] || trimmed;
}

function clientIpFromRequest(req: NextRequest): string {
  const candidates = [
    req.headers.get("cf-connecting-ip"),
    req.headers.get("true-client-ip"),
    req.headers.get("x-real-ip"),
    req.headers.get("x-forwarded-for")?.split(",")[0],
  ]
    .map((value) => (value || "").trim().replace(/^::ffff:/, ""))
    .filter(Boolean);

  return candidates.find((ip) => !isPrivateIp(ip)) || "";
}

async function fetchJson<T>(url: string, timeoutMs = 4500): Promise<T | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function resolvePublicIp(req: NextRequest): Promise<string> {
  const fromHeaders = clientIpFromRequest(req);
  if (fromHeaders) return fromHeaders;

  const ipify = await fetchJson<{ ip?: string }>("https://api.ipify.org?format=json");
  if (ipify?.ip && !isPrivateIp(ipify.ip)) return ipify.ip;

  const ipwho = await fetchJson<{ ip?: string }>("https://ipwho.is/");
  if (ipwho?.ip && !isPrivateIp(ipwho.ip)) return ipwho.ip;

  return "";
}

async function lookupIpWho(ip: string): Promise<IpPlace | null> {
  const data = await fetchJson<{
    success?: boolean;
    ip?: string;
    city?: string;
    region?: string;
    postal?: string;
    latitude?: number;
    longitude?: number;
    country?: string;
    connection?: { isp?: string; org?: string };
  }>(`https://ipwho.is/${encodeURIComponent(ip)}`);

  if (!data || data.success === false || !data.city) return null;
  return {
    ip: data.ip || ip,
    city: normalizeCity(data.city),
    area: "",
    region: data.region || "",
    postal: data.postal || "",
    lat: data.latitude ?? null,
    lng: data.longitude ?? null,
    isp: data.connection?.isp || data.connection?.org || "",
    country: data.country || "",
    source: "ipwho.is",
  };
}

async function lookupIpApi(ip: string): Promise<IpPlace | null> {
  const data = await fetchJson<{
    status?: string;
    query?: string;
    city?: string;
    regionName?: string;
    zip?: string;
    lat?: number;
    lon?: number;
    isp?: string;
    country?: string;
  }>(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,query,city,regionName,zip,lat,lon,isp,country`);

  if (!data || data.status !== "success" || !data.city) return null;
  return {
    ip: data.query || ip,
    city: normalizeCity(data.city),
    area: "",
    region: data.regionName || "",
    postal: data.zip || "",
    lat: data.lat ?? null,
    lng: data.lon ?? null,
    isp: data.isp || "",
    country: data.country || "",
    source: "ip-api.com",
  };
}

function pickBestPlace(primary: IpPlace | null, secondary: IpPlace | null): IpPlace | null {
  if (primary && secondary) {
    if (primary.city.toLowerCase() === secondary.city.toLowerCase()) {
      return {
        ...primary,
        region: primary.region || secondary.region,
        postal: primary.postal || secondary.postal,
        lat: primary.lat ?? secondary.lat,
        lng: primary.lng ?? secondary.lng,
        isp: primary.isp || secondary.isp,
        source: `${primary.source}+${secondary.source}`,
      };
    }
    return primary.country === "India" || primary.country === "IN" ? primary : secondary;
  }
  return primary || secondary;
}

export async function GET(req: NextRequest) {
  const ip = await resolvePublicIp(req);
  if (!ip) {
    return NextResponse.json(
      {
        ip: "",
        city: "",
        area: "",
        region: "",
        postal: "",
        lat: null,
        lng: null,
        isp: "",
        country: "",
        source: "none",
        error: "Could not read the public IP of this network.",
      },
      { status: 200 }
    );
  }

  const cached = cache.get(ip);
  if (cached && Date.now() - cached.at < CACHE_MS) {
    return NextResponse.json(cached.place);
  }

  const [ipwho, ipapi] = await Promise.all([lookupIpWho(ip), lookupIpApi(ip)]);
  const place = pickBestPlace(ipwho, ipapi);

  if (!place?.city) {
    return NextResponse.json(
      {
        ip,
        city: "",
        area: "",
        region: "",
        postal: "",
        lat: null,
        lng: null,
        isp: "",
        country: "",
        source: "none",
        error: "IP geolocation providers did not return a city.",
      },
      { status: 200 }
    );
  }

  cache.set(ip, { at: Date.now(), place });
  return NextResponse.json(place);
}
