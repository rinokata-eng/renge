import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { TashikaniMascot } from '@/components/TashikaniMascot';

export const instant = false;

export default async function HomePage() {
  const supabase = await createClient();

  const [{ data: themes }, { data: shopCounts }] = await Promise.all([
    supabase
      .from('themes')
      .select('id, slug, title, target_subject, target_item, description')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabase.from('shops').select('theme_id').eq('status', 'published'),
  ]);

  const countMap = new Map<string, number>();
  for (const row of shopCounts ?? []) {
    countMap.set(row.theme_id, (countMap.get(row.theme_id) ?? 0) + 1);
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-28 pt-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-[var(--renge-lotus-deep)]">Renge</p>
          <h1 className="mt-0.5 text-2xl font-bold text-[var(--renge-ink)]">
            必要なものだけ、すくい上げる。
          </h1>
        </div>
        <TashikaniMascot size={48} className="shrink-0" />
      </header>

      <p className="mt-3 text-sm leading-relaxed text-[var(--renge-muted)]">
        「これにはアレが必要なのに、調べても出てこない」という困ったをみんなでミツケテ解決する、データベース化プラットフォームです。
      </p>

      <section className="mt-6">
        <div className="flex items-baseline justify-between"><h2 className="text-sm font-bold text-[var(--renge-ink)]">さがす（できたDB）</h2><span className="text-[11px] text-[var(--renge-muted)]">今すぐ調べられるテーマ</span></div>
        <div className="mt-2.5 space-y-3">
          {(themes ?? []).map((theme) => {
            const count = countMap.get(theme.id) ?? 0;
            return (
              <Link
                key={theme.id}
                href={`/themes/${theme.slug}`}
                className="tap-scale block rounded-2xl border border-[var(--renge-border)] bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-full border border-[var(--renge-lotus)] bg-[var(--renge-lotus-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--tashikani-red-dark)]">
                      {theme.target_subject} × {theme.target_item}
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-[var(--renge-ink)]">{theme.title}</h3>
                  </div>
                  <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-[var(--renge-muted)]" />
                </div>
                {theme.description && (
                  <p className="mt-2 text-xs leading-relaxed text-[var(--renge-muted)]">
                    {theme.description}
                  </p>
                )}
                <p className="mt-3 border-t border-[var(--renge-border)] pt-2.5 text-xs font-bold text-[var(--renge-ink)]">
                  登録店舗 {count}件
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-[var(--renge-lotus)] bg-[var(--renge-lotus-soft)] p-4">
        <div className="flex items-center gap-3">
          <TashikaniMascot size={40} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-[var(--renge-ink)]">
              ミツケテ（次のDB候補を提案する）
            </h2>
            <p className="mt-0.5 text-xs text-[var(--renge-muted)]">
              「たしかに」が多く集まったアイデアは、上の「さがす」の正式テーマに昇格します。
            </p>
          </div>
        </div>
        <Link
          href="/requests"
          className="tap-scale mt-3 block w-full rounded-xl bg-[var(--tashikani-red)] py-3 text-center text-sm font-bold text-white"
        >
          みんなのミツケテを見る
        </Link>
      </section>
    </main>
  );
}
