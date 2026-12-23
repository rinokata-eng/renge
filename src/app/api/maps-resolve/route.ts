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

function splitAddressAndName(q: string): { name: string | null; address: string | null; area: string | null } {
  // q often looks like: 〒550-0002 大阪府大阪市西区江戸堀２丁目６−２５ 土佐堀ビューハイツ らーめん つけ麺 いちよし
  const m = q.match(/^(〒\d{3}-\d{4}\s*)?(.+?[0-9０-９]+\s*丁目\s*[0-9０-９]+(?:\s*[-−ー]\s*[0-9０-９]+)?)\s+(.+)$/);
  if (!m) return { name: null, address: null, area: null };
  const address = m[2].replace(/\s+/g, '');
  let rest = m[3].trim();
  // Drop a leading building name token, e.g. 土佐堀ビューハイツ らーめん つけ麺 いちよし
  const tokens = rest.split(/\s+/);
  if (tokens.length > 1 && /(ハイツ|ビル|マンション|コーポ|館|タワー|プラザ|センター|モール|アパート|荘|邸|家屋)$/.test(tokens[0])) {
    rest = tokens.slice(1).join(' ');
  }
  const areaMatch = address.match(/区([^0-9０-９]+?)[0-9０-９]+\s*丁目/) ?? address.match(/市([^0-9０-９]+?)[0-9０-９]+\s*丁目/);
  return { name: rest, address, area: areaMatch ? areaMatch[1] : null };
}

function parseMapsUrl(raw: string) {
  let name: string | null = null;
  let address: string | null = null;
  let area: string | null = null;
  let lat: number | null = null;
  let lng: number | null = null;
  try {
    const url = new URL(raw);
    const place = url.pathname.match(/\/maps\/place\/([^/]+)/);
    if (place) name = decodeURIComponent(place[1].replace(/\+/g, ' '));
    const q = url.searchParams.get('q') || url.searchParams.get('query');
    if (!name && q && !/^-?\d+\.\d+,-?\d+\.\d+$/.test(q)) {
      const split = splitAddressAndName(q);
      name = split.name ?? q;
      address = split.address;
      area = split.area;
    }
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
  return { name, address, area, lat, lng };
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

  // If the pasted text includes a name line before the URL (share-sheet text), prefer it.
  const beforeUrl = input.slice(0, input.indexOf(urlMatch[0])).trim().split('\n').map((l) => l.trim()).filter(Boolean);
  const pastedName = beforeUrl.length > 0 ? beforeUrl[beforeUrl.length - 1] : null;
  const parsed = parseMapsUrl(finalUrl);
  const fallback = parseMapsUrl(target.toString());
  return NextResponse.json({
    name: pastedName ?? parsed.name ?? fallback.name,
    address: parsed.address ?? fallback.address,
    area: parsed.area ?? fallback.area,
    lat: parsed.lat ?? fallback.lat,
    lng: parsed.lng ?? fallback.lng,
    googleMapsUrl: finalUrl,
  });
}
