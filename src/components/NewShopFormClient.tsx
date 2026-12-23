'use client';

import { useMemo, useState} from 'react';
import Link from 'next/link';
import { useRouter} from 'next/navigation';
import { createClient} from '@/lib/supabase/client';
import { extractLatLngFromMapsUrl } from '@/lib/geo';

export interface ExistingShopRef {
id: string;
name: string;
area: string;
address: string;
google_maps_url: string | null;
}

interface NewShopFormClientProps {
themeId: string;
themeSlug: string;
userId: string;
existingShops: ExistingShopRef[];
}

function normalize(value: string): string {
return value
.toLowerCase()
.replace(/[\s　・･\-ー―‐_.,。、()（）[\]]/g, '');
}

export function NewShopFormClient({
themeId,
themeSlug,
userId,
existingShops,
}: NewShopFormClientProps) {
const router = useRouter();
const [name, setName] = useState('');
const [area, setArea] = useState('');
const [address, setAddress] = useState('');
const [googleMapsUrl, setGoogleMapsUrl] = useState('');
const [pasteText, setPasteText] = useState('');
const [resolving, setResolving] = useState(false);
const [resolvedCoords, setResolvedCoords] = useState<{ lat: number; lng: number } | null>(null);
const [resolveNote, setResolveNote] = useState<string | null>(null);

async function resolvePaste(value: string) {
setPasteText(value);
if (!/https?:\/\//.test(value)) return;
setResolving(true);
setResolveNote(null);
try {
const res = await fetch('/api/maps-resolve', {
method: 'POST',
headers: { 'content-type': 'application/json' },
body: JSON.stringify({ url: value }),
});
const data = await res.json().catch(() => null);
if (!res.ok || !data) {
setResolveNote('Googleマップのリンクを読み取れませんでした。下の欄に手入力してください。');
return;
}
if (data.name) setName(data.name);
if (data.address) setAddress(data.address);
if (data.area) setArea(data.area);
if (data.googleMapsUrl) setGoogleMapsUrl(data.googleMapsUrl);
if (typeof data.lat === 'number' && typeof data.lng === 'number') {
setResolvedCoords({ lat: data.lat, lng: data.lng });
}
setResolveNote('リンクから読み取りました。店名・エリア・住所を確認してください。');
} catch {
setResolveNote('Googleマップのリンクを読み取れませんでした。下の欄に手入力してください。');
} finally {
setResolving(false);
}
}
const [confirmedDifferent, setConfirmedDifferent] = useState(false);
const [loading, setLoading] = useState(false);
const [error, setError] = useState<string | null>(null);

const duplicates = useMemo(() => {
const n = normalize(name);
const a = normalize(address);
if (!n) return [];
return existingShops.filter((shop) => {
const shopName = normalize(shop.name);
const shopAddress = normalize(shop.address);
const nameMatch = shopName === n || shopName.includes(n) || n.includes(shopName);
const addressMatch = a.length > 0 && shopAddress === a;
return nameMatch || addressMatch;
});
}, [name, address, existingShops]);

const exactDuplicate = useMemo(() => {
const n = normalize(name);
const a = normalize(address);
if (!n ||!a) return null;
return (
existingShops.find(
(shop) => normalize(shop.name) === n && normalize(shop.address) === a
)?? null
);
}, [name, address, existingShops]);

async function handleSubmit(e: React.FormEvent) {
e.preventDefault();
setError(null);
if (!name.trim() ||!area.trim() ||!address.trim()) {
setError('店名・エリア・住所を入力してください。');
return;
}
if (exactDuplicate) {
setError('同じ店名・住所のお店がすでに登録されています。');
return;
}
if (duplicates.length > 0 &&!confirmedDifferent) {
setError('似たお店が登録されています。別のお店であることを確認してください。');
return;
}
const mapsUrl = googleMapsUrl.trim();
if (mapsUrl &&!/^https:\/\//.test(mapsUrl)) {
setError('GoogleマップのURLは https:// から始まるものを入力してください。');
return;
}
setLoading(true);
try {
const supabase = createClient();
const { data, error: insertError} = await supabase
.from('shops')
.insert({
theme_id: themeId,
name: name.trim(),
area: area.trim(),
address: address.trim(),
google_maps_url: mapsUrl || null,
lat: resolvedCoords?.lat ?? extractLatLngFromMapsUrl(mapsUrl)?.lat ?? null,
lng: resolvedCoords?.lng ?? extractLatLngFromMapsUrl(mapsUrl)?.lng ?? null,
status: 'published',
created_by: userId,
})
.select('id')
.single();
if (insertError ||!data) {
setError('お店を追加できませんでした。時間をおいて再度お試しください。');
return;
}
router.push(`/shops/${data.id}`);
router.refresh();
} catch {
setError('お店を追加できませんでした。時間をおいて再度お試しください。');
} finally {
setLoading(false);
}
}

const inputClass =
'mt-1.5 w-full rounded-xl border border-[var(--renge-border)] bg-[var(--renge-bg)] px-3.5 py-3 text-sm outline-none focus:border-[var(--tashikani-red)]';

return (
<form onSubmit={handleSubmit} className="space-y-4">
<section className="rounded-2xl border border-[var(--renge-lotus)] bg-[var(--renge-lotus-soft)] p-5">
<label htmlFor="paste" className="text-sm font-bold text-[var(--renge-ink)]">
Googleマップの共有リンクを貼り付け
</label>
<p className="mt-1 text-xs leading-relaxed text-[var(--renge-muted)]">
Googleマップでお店を開いて「共有」→「リンクをコピー」したものを貼ると、店名と場所を自動で読み取ります。
</p>
<textarea
id="paste"
value={pasteText}
onChange={(e) => resolvePaste(e.target.value)}
placeholder="https://maps.app.goo.gl/..."
rows={2}
className="mt-2 w-full rounded-xl border border-[var(--renge-border)] bg-white px-3.5 py-3 text-sm outline-none focus:border-[var(--tashikani-red)]"
/>
{resolving && <p className="mt-2 text-xs font-bold text-[var(--renge-muted)]">読み取り中…</p>}
{resolveNote && <p className="mt-2 text-xs font-bold text-[var(--tashikani-red-dark)]">{resolveNote}</p>}
</section>
<section className="space-y-4 rounded-2xl border border-[var(--renge-border)] bg-white p-5">
<div>
<label htmlFor="name" className="text-sm font-bold text-[var(--renge-ink)]">
店名
</label>
<input
id="name"
value={name}
onChange={(e) => {
setName(e.target.value);
setConfirmedDifferent(false);
}}
placeholder="例：担々麺 ○○"
className={inputClass}
/>
</div>
<div>
<label htmlFor="area" className="text-sm font-bold text-[var(--renge-ink)]">
エリア
</label>
<input
id="area"
value={area}
onChange={(e) => setArea(e.target.value)}
placeholder="例：福島、淀屋橋"
className={inputClass}
/>
</div>
<div>
<label htmlFor="address" className="text-sm font-bold text-[var(--renge-ink)]">
住所
</label>
<input
id="address"
value={address}
onChange={(e) => {
setAddress(e.target.value);
setConfirmedDifferent(false);
}}
placeholder="例：大阪市福島区福島1-2-3"
className={inputClass}
/>
</div>
<div>
<label htmlFor="googleMapsUrl" className="text-sm font-bold text-[var(--renge-ink)]">
GoogleマップURL（任意）
</label>
<input
id="googleMapsUrl"
type="url"
value={googleMapsUrl}
onChange={(e) => setGoogleMapsUrl(e.target.value)}
placeholder="https://maps.google.com/..."
className={inputClass}
/>
</div>
</section>

{duplicates.length > 0 && (
<section className="rounded-2xl border border-[#d6b68a] bg-[#fbf5ec] p-4">
<h2 className="text-sm font-bold text-[#7a5422]">
似たお店がすでに登録されています
</h2>
<ul className="mt-2 space-y-2">
{duplicates.map((shop) => (
<li key={shop.id} className="rounded-xl bg-white p-3">
<Link href={`/shops/${shop.id}`} className="block">
<span className="text-sm font-bold text-[var(--renge-ink)]">{shop.name}</span>
<span className="mt-0.5 block text-xs text-[var(--renge-muted)]">
{shop.area}／{shop.address}
</span>
</Link>
</li>
))}
</ul>
{!exactDuplicate && (
<label className="mt-3 flex items-start gap-2 text-xs font-bold text-[#7a5422]">
<input
type="checkbox"
checked={confirmedDifferent}
onChange={(e) => setConfirmedDifferent(e.target.checked)}
className="mt-0.5 h-4 w-4"
/>
上記とは別のお店です
</label>
)}
</section>
)}

{error && (
<p className="rounded-lg bg-[var(--tashikani-soft)] px-3 py-2 text-xs font-medium text-[var(--tashikani-red-dark)]">
{error}
</p>
)}

<button
type="submit"
disabled={loading}
className="tap-scale w-full rounded-2xl bg-[var(--tashikani-red)] py-4 text-sm font-bold text-white disabled:opacity-50"
>
{loading? '追加中...': 'お店を追加する'}
</button>
<Link
href={`/themes/${themeSlug}`}
className="block text-center text-xs font-bold text-[var(--renge-muted)]"
>
店舗一覧へ戻る
</Link>
</form>
);
}
