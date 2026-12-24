import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import type { ShopWithVerdict } from '@/types/database';
import { ShopListClient } from '@/components/ShopListClient';
import { computeScore, type ScoreReport } from '@/lib/verdict';

export const instant = false;

export default async function ThemeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: theme } = await supabase
    .from('themes')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .single();

  if (!theme) {
    notFound();
  }

  const { data: shops } = await supabase
    .from('shops')
    .select(
      `
      id,
      theme_id,
      name,
      area,
      address,
      google_maps_url,
      google_place_id,
      lat,
      lng,
      status,
      created_at,
      shop_verdict_cache (
        yes_pct,
        no_pct,
        report_count,
        last_confirmed_at,
        is_stale,
        display_status
      )
    `
    )
    .eq('theme_id', theme.id)
    .eq('status', 'published')
    .order('area', { ascending: true })
    .order('name', { ascending: true });

  const { data: originators } = await supabase
    .from('theme_originators')
    .select('user_id')
    .eq('theme_id', theme.id);
  let originatorList: { id: string; name: string }[] = [];
  if (originators && originators.length > 0) {
    const { data: profiles } = await supabase
      .from('public_profiles')
      .select('id, display_name')
      .in('id', originators.map((o) => o.user_id));
    const nameMap = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
    originatorList = originators.map((o) => ({ id: o.user_id, name: nameMap.get(o.user_id) ?? 'ミッケ' }));
  }

  // ありそうスコアは報告一覧（あり／なし＋日付）から計算する。
  // DBのscoreカラム（migration 0009）が入ったらそちらへ寄せる。
  const shopIds = (shops ?? []).map((shop) => shop.id);
  const reportsByShop = new Map<string, ScoreReport[]>();
  if (shopIds.length > 0) {
    const { data: scoreReports } = await supabase
      .from('reports')
      .select('shop_id, verdict, observed_at')
      .in('shop_id', shopIds)
      .eq('status', 'published');
    for (const report of scoreReports ?? []) {
      const list = reportsByShop.get(report.shop_id) ?? [];
      list.push({ verdict: report.verdict, observed_at: report.observed_at });
      reportsByShop.set(report.shop_id, list);
    }
  }

  const normalizedShops: ShopWithVerdict[] = (shops ?? []).map((shop) => {
    const cache = Array.isArray(shop.shop_verdict_cache)
      ? (shop.shop_verdict_cache[0] ?? null)
      : shop.shop_verdict_cache;
    return {
      ...shop,
      shop_verdict_cache: cache
        ? { ...cache, score: computeScore(reportsByShop.get(shop.id) ?? []) }
        : cache,
    };
  });

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-28 pt-5">
      <Link href="/" className="inline-flex items-center gap-1 text-xs font-bold text-[var(--renge-muted)]">
        <ArrowLeft className="h-4 w-4" />
        テーマ一覧へ
      </Link>

      <header className="mt-3">
        <span className="inline-block rounded-full border border-[var(--renge-lotus)] bg-[var(--renge-lotus-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--tashikani-red-dark)]">
          {theme.target_subject} × {theme.target_item}
        </span>
        <h1 className="mt-1.5 text-2xl font-bold text-[var(--renge-ink)]">{theme.title}</h1>
        {theme.description && (
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--renge-muted)]">{theme.description}</p>
        )}
        {originatorList.length > 0 && (
          <p className="mt-2 text-xs text-[var(--renge-muted)]">
            考案：
            {originatorList.map((o, i) => (
              <span key={o.id}>
                {i > 0 && '・'}
                <Link href={`/mikke/${o.id}`} className="font-bold text-[var(--renge-ink)] underline decoration-[var(--renge-lotus)] underline-offset-2">
                  {o.name}さん
                </Link>
              </span>
            ))}
          </p>
        )}
      </header>

      <section className="mt-5">
        <ShopListClient shops={normalizedShops} themeSlug={theme.slug} targetType={(theme as { target_type?: string }).target_type || 'お店'} />
      </section>
    </main>
  );
}
