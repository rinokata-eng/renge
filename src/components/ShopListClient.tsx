'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, MapPin, Search } from 'lucide-react';
import type { ShopWithVerdict } from '@/types/database';
import { VerdictBadge } from './VerdictBadge';

type FilterKey = 'all' | 'yes' | 'no' | 'unverified' | 'stale';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'すべて' },
  { key: 'yes', label: 'あり' },
  { key: 'no', label: 'なし' },
  { key: 'unverified', label: '未確認' },
  { key: 'stale', label: '古い' },
];

interface ShopListClientProps {
  shops: ShopWithVerdict[];
  themeSlug: string;
}

export function ShopListClient({ shops, themeSlug }: ShopListClientProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shops.filter((shop) => {
      const verdict = shop.shop_verdict_cache;
      const status = verdict?.display_status ?? 'unverified';
      const count = verdict?.report_count ?? 0;
      if (filter === 'yes' && !(count > 0 && status === 'yes')) return false;
      if (filter === 'no' && !(count > 0 && status === 'no')) return false;
      if (filter === 'unverified' && count > 0) return false;
      if (filter === 'stale' && status !== 'stale') return false;
      if (!q) return true;
      return (
        shop.name.toLowerCase().includes(q) ||
        shop.area.toLowerCase().includes(q) ||
        shop.address.toLowerCase().includes(q)
      );
    });
  }, [shops, query, filter]);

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
        <span>{filtered.length}件のお店</span>
        <Link href={`/themes/${themeSlug}/shops/new`} className="font-bold text-[var(--tashikani-red)]">
          ＋ お店を追加
        </Link>
      </div>

      <ul className="mt-2 space-y-3">
        {filtered.map((shop) => {
          const verdict = shop.shop_verdict_cache;
          const reportCount = verdict?.report_count ?? 0;
          const lastConfirmed = verdict?.last_confirmed_at;
          return (
            <li key={shop.id} className="rounded-2xl border border-[var(--renge-border)] bg-white p-4">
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
                <div className="mt-3 flex items-center justify-between border-t border-[var(--renge-border)] pt-2.5 text-xs text-[var(--renge-muted)]">
                  <span>
                    報告 {reportCount}件
                    {lastConfirmed ? ` / 最終確認 ${lastConfirmed}` : ''}
                  </span>
                  <span className="font-bold text-[var(--tashikani-red)]">くわしく →</span>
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
