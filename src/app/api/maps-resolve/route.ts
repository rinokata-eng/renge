import { NextResponse } from 'next/server';

const ALLOWED_HOSTS = new Set([
  'maps.app.goo.gl',
  'goo.gl',
  'www.google.com',
  'google.com',
  'maps.google.com',
  'www.google.co.jp',
  'google.co.jp',
]);

function parseMapsUrl(raw: string) {
  let name: string | null = null;
  let lat: number | null = null;
  let lng: number | null = null;
  try {
    const url = new URL(raw);
    const place = url.pathname.match(/\/maps\/place\/([^/]+)/);
    if (place) name = decodeURIComponent(place[1].replace(/\+/g, ' '));
    const q = url.searchParams.get('q') || url.searchParams.get('query');
    if (!name && q && !/^-?\d+\.\d+,-?\d+\.\d+$/.test(q)) name = q;
    const at = raw.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    const d3 = raw.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    const coords = d3 ?? at;
    if (coords) {
      lat = Number(coords[1]);
      lng = Number(coords[2]);
    }
    if ((lat === null || lng === null) && q) {
      const m = q.match(/^(-?\d+\.\d+),(-?\d+\.\d+)$/);
      if (m) {
        lat = Number(m[1]);
        lng = Number(m[2]);
      }
    }
  } catch {
    // ignore
  }
  return { name, lat, lng };
}

export async function POST(request: Request) {
  let body: { url?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }
  const input = (body.url ?? '').trim();
  const urlMatch = input.match(/https?:\/\/[^\s]+/);
  if (!urlMatch) return NextResponse.json({ error: 'no_url' }, { status: 400 });
  let target: URL;
  try {
    target = new URL(urlMatch[0]);
  } catch {
    return NextResponse.json({ error: 'invalid_url' }, { status: 400 });
  }
  if (!ALLOWED_HOSTS.has(target.hostname)) {
    return NextResponse.json({ error: 'not_google_maps' }, { status: 400 });
  }

  let finalUrl = target.toString();
  try {
    const res = await fetch(target.toString(), {
      redirect: 'follow',
      headers: { 'user-agent': 'Mozilla/5.0' },
    });
    finalUrl = res.url || finalUrl;
    // Drain body to avoid hanging connections; content itself is not used.
    await res.arrayBuffer().catch(() => undefined);
  } catch {
    // Fall back to parsing the pasted URL itself.
  }

  const parsed = parseMapsUrl(finalUrl);
  const fallback = parseMapsUrl(target.toString());
  return NextResponse.json({
    name: parsed.name ?? fallback.name,
    lat: parsed.lat ?? fallback.lat,
    lng: parsed.lng ?? fallback.lng,
    googleMapsUrl: finalUrl,
  });
}
