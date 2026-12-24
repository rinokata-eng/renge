'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, LocateFixed, MapPin, Search } from 'lucide-react';
import type { ShopWithVerdict } from '@/types/database';
import { calcDistanceMeters, formatDistance } from '@/lib/geo';
import { isStaleVerdict, scoreCardStyle, verdictCategory, verdictScore } from '@/lib/verdict';
import { VerdictBadge } from './VerdictBadge';
import { ScoreBar } from './ScoreBar';

type FilterKey = 'all' | 'yes' | 'no' | 'unverified' | 'stale';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'すべて' },
  { key: 'yes', label: 'ありそう' },
  { key: 'no', label: 'なさそう' },
  { key: 'unverified', label: '未確認' },
  { key: 'stale', label: '古い' },
];

interface ShopListClientProps {
  shops: ShopWithVerdict[];
  themeSlug: string;
  targetType?: string;
}

export function ShopListClient({ shops, themeSlug, targetType = 'お店' }: ShopListClientProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  function handleLocate() {
    setLocationError(null);
    if (coords) {
      setCoords(null);
      return;
    }
    if (!navigator.geolocation) {
      setLocationError('この端末・ブラウザでは位置情報を取得できません。通常表示のままです。');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        setCoords({ lat: position.coords.latitude, lng: position.coords.longitude });
      },
      () => {
        setLocating(false);
        setCoords(null);
        setLocationError('位置情報を取得できませんでした。ブラウザの設定で位置情報を許可してください。通常表示に戻します。');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = shops.filter((shop) => {
      const verdict = shop.shop_verdict_cache;
      const category = verdictCategory(verdict);
      const count = verdict?.report_count ?? 0;
      // ありそう／なさそうはスコア50点超／未満で分ける。古い情報でも外さない。
      // 「古い」は最終確認180日以上という独立した軸で、ありそう／なさそうと重複してよい。
      if (filter === 'yes' && category !== 'yes') return false;
      if (filter === 'no' && category !== 'no') return false;
      if (filter === 'unverified' && count > 0) return false;
      if (filter === 'stale' && !isStaleVerdict(verdict)) return false;
      if (!q) return true;
      return (
        shop.name.toLowerCase().includes(q) ||
        shop.area.toLowerCase().includes(q) ||
        shop.address.toLowerCase().includes(q)
      );
    });
    if (!coords) {
      // ありそうはスコアの高い順、なさそうは低い順に見せる
      if (filter === 'yes') {
        return [...base].sort(
          (a, b) => verdictScore(b.shop_verdict_cache) - verdictScore(a.shop_verdict_cache)
        );
      }
      if (filter === 'no') {
        return [...base].sort(
          (a, b) => verdictScore(a.shop_verdict_cache) - verdictScore(b.shop_verdict_cache)
        );
      }
      return base;
    }
    return [...base].sort((a, b) => {
      const da = a.lat !== null && a.lng !== null ? calcDistanceMeters(coords.lat, coords.lng, a.lat, a.lng) : Number.POSITIVE_INFINITY;
      const db = b.lat !== null && b.lng !== null ? calcDistanceMeters(coords.lat, coords.lng, b.lat, b.lng) : Number.POSITIVE_INFINITY;
      return da - db;
    });
  }, [shops, query, filter, coords]);

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--renge-muted)]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="店名・エリアで検索（例：福島、淀屋橋）"
          className="w-full rounded-xl border border-[var(--renge-border)] bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[var(--tashikani-red)]"
        />
      </div>

      <button
        type="button"
        onClick={handleLocate}
        disabled={locating}
        className={`tap-scale mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border py-3 text-sm font-bold disabled:opacity-60 ${
          coords
            ? 'border-[var(--tashikani-red)] bg-[var(--tashikani-soft)] text-[var(--tashikani-red-dark)]'
            : 'border-[var(--renge-border)] bg-white text-[var(--renge-ink)]'
        }`}
      >
        <LocateFixed className="h-4 w-4" />
        {locating ? '現在地を取得中...' : coords ? '近い順を解除する' : '現在地から近い順'}
      </button>
      {locationError && (
        <p className="mt-2 rounded-xl bg-[var(--tashikani-soft)] px-3 py-2 text-xs font-medium text-[var(--tashikani-red-dark)]">
          {locationError}
        </p>
      )}

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`tap-scale shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                active
                  ? 'border-[var(--tashikani-red)] bg-[var(--tashikani-red)] text-white'
                  : 'border-[var(--renge-border)] bg-white text-[var(--renge-ink)]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-[var(--renge-muted)]">
        <span>{filtered.length}件のお店{coords ? '（現在地から近い順）' : ''}</span>
        <Link href={`/themes/${themeSlug}/shops/new`} className="font-bold text-[var(--tashikani-red)]">
          ＋ {targetType}を追加
        </Link>
      </div>

      <ul className="mt-2 space-y-3">
        {filtered.map((shop) => {
          const verdict = shop.shop_verdict_cache;
          const reportCount = verdict?.report_count ?? 0;
          const lastConfirmed = verdict?.last_confirmed_at;
          const distance =
            coords && shop.lat !== null && shop.lng !== null
              ? calcDistanceMeters(coords.lat, coords.lng, shop.lat, shop.lng)
              : null;
          return (
            <li
              key={shop.id}
              className="rounded-2xl border p-4"
              style={
                reportCount > 0
                  ? scoreCardStyle(verdictScore(verdict))
                  : { backgroundColor: '#ffffff', borderColor: 'var(--renge-border)' }
              }
            >
              <Link href={`/shops/${shop.id}`} className="block">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-bold leading-snug text-[var(--renge-ink)]">{shop.name}</h2>
                  <VerdictBadge verdict={verdict} />
                </div>
                <p className="mt-1.5 flex items-center gap-1 text-xs text-[var(--renge-muted)]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-bold text-[var(--renge-ink)]">{shop.area}</span>
                  <span className="truncate">{shop.address}</span>
                </p>
                {reportCount > 0 && (
                  <div className="mt-3">
                    <ScoreBar score={verdictScore(verdict)} />
                  </div>
                )}
                <div className="mt-3 flex items-center justify-between border-t border-[var(--renge-border)] pt-2.5 text-xs text-[var(--renge-muted)]">
                  <span>
                    報告 {reportCount}件
                    {lastConfirmed ? ` / 最終確認 ${lastConfirmed}` : ''}
                  </span>
                  {distance !== null ? (
                    <span className="rounded-full bg-[var(--renge-lotus-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--tashikani-red-dark)]">
                      現在地から約{formatDistance(distance)}
                    </span>
                  ) : coords ? (
                    <span className="text-[11px]">距離不明</span>
                  ) : (
                    <span className="font-bold text-[var(--tashikani-red)]">くわしく →</span>
                  )}
                </div>
              </Link>
              {shop.google_maps_url && (
                <a
                  href={shop.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[var(--renge-lotus-deep)] underline underline-offset-2"
                >
                  Googleマップで見る
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </li>
          );
        })}
        {filtered.length === 0 && (
          <li className="rounded-2xl border border-[var(--renge-border)] bg-white px-4 py-10 text-center text-sm text-[var(--renge-muted)]">
            該当するお店がありませんでした。
          </li>
        )}
      </ul>
    </div>
  );
}
