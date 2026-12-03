import { NextRequest, NextResponse } from "next/server";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ style: string; z: string; x: string; y: string }> }
) {
  const { style, z, x, y } = await context.params;
  const tomtomKey = process.env.TOMTOM_API_KEY;

  if (tomtomKey && style === "street") {
    const ttUrl = `https://api.tomtom.com/map/1/tile/basic/main/${z}/${x}/${y}.png?key=${encodeURIComponent(
      tomtomKey
    )}&tileSize=256&view=IN`;
    try {
      const res = await fetch(ttUrl, { signal: AbortSignal.timeout(4500) });
      if (res.ok) {
        const buffer = await res.arrayBuffer();
        return new NextResponse(buffer, {
          status: 200,
          headers: {
            "Content-Type": res.headers.get("content-type") || "image/png",
            "Cache-Control": "public, max-age=86400",
          },
        });
      }
    } catch {
      // Fall through to OpenStreetMap tile
    }
  }

  return NextResponse.redirect(`https://tile.openstreetmap.org/${z}/${x}/${y}.png`, 302);
}
