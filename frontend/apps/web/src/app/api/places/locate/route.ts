import { NextRequest, NextResponse } from "next/server";

type LocateResult = {
  city: string;
  area: string;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  method: "gps" | "ip";
  source: string;
};

async function reverseGeocode(
  origin: string,
  lat: number,
  lng: number
): Promise<{ city: string; area: string; name: string; address: string }> {
  const res = await fetch(
    `${origin}/api/places/reverse?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`,
    { cache: "no-store", signal: AbortSignal.timeout(8000) }
  );
  if (!res.ok) {
    return { city: "", area: "", name: "", address: "" };
  }
  const data = (await res.json()) as {
    city?: string;
    area?: string;
    name?: string;
    address?: string;
  };
  return {
    city: data.city || "",
    area: data.area || "",
    name: data.name || "",
    address: data.address || "",
  };
}

export async function GET(req: NextRequest) {
  const latRaw = req.nextUrl.searchParams.get("lat");
  const lngRaw = req.nextUrl.searchParams.get("lng");
  const lat = latRaw ? Number(latRaw) : NaN;
  const lng = lngRaw ? Number(lngRaw) : NaN;

  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    const geo = await reverseGeocode(req.nextUrl.origin, lat, lng);
    const result: LocateResult = {
      city: geo.city,
      area: geo.area,
      name: geo.name,
      address: geo.address,
      lat,
      lng,
      method: "gps",
      source: "openstreetmap-nominatim",
    };
    return NextResponse.json(result);
  }

  const ipRes = await fetch(`${req.nextUrl.origin}/api/places/ip-location`, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const ipData = (await ipRes.json()) as {
    city?: string;
    lat?: number | null;
    lng?: number | null;
    source?: string;
  };

  const result: LocateResult = {
    city: ipData.city || "",
    area: "",
    name: "",
    address: "",
    lat: ipData.lat ?? null,
    lng: ipData.lng ?? null,
    method: "ip",
    source: ipData.source || "ip",
  };
  return NextResponse.json(result);
}
