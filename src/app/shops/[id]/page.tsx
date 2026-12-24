import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, MapPin } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import type { ShopVerdictSummary } from '@/types/database';
import { VerdictBadge } from '@/components/VerdictBadge';
import { ScoreBar } from '@/components/ScoreBar';
import { computeScore, scoreCardStyle, scoreLabel } from '@/lib/verdict';
import { TashikaniMascot } from '@/components/TashikaniMascot';
import { OfftopicReportButton } from '@/components/OfftopicReportButton';

export const instant = false;

export default async function ShopDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: shop } = await supabase
    .from('shops')
    .select(
      `
      id,
      name,
      area,
      address,
      google_maps_url,
      theme_id,
      themes ( slug, title, target_item ),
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
    .eq('id', id)
    .eq('status', 'published')
    .single();

  if (!shop) {
    notFound();
  }

  const theme = Array.isArray(shop.themes) ? shop.themes[0] : shop.themes;
  const verdict: ShopVerdictSummary | null = Array.isArray(shop.shop_verdict_cache)
    ? (shop.shop_verdict_cache[0] ?? null)
    : shop.shop_verdict_cache;

  const { data: reports } = await supabase
    .from('reports')
    .select('id, verdict, observed_at, observed_date_type, comment, created_at')
    .eq('shop_id', shop.id)
    .eq('status', 'published')
    .order('observed_at', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(30);

  const { data: scoreReports } = await supabase
    .from('reports')
    .select('verdict, observed_at')
    .eq('shop_id', shop.id)
    .eq('status', 'published');

  const reportCount = verdict?.report_count ?? 0;
  const score = computeScore(scoreReports ?? []);
  const verdictWithScore = verdict ? { ...verdict, score } : verdict;

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-40 pt-5">
      <Link
        href={theme ? `/themes/${theme.slug}` : '/'}
        className="inline-flex items-center gap-1 text-xs font-bold text-[var(--renge-muted)]"
      >
        <ArrowLeft className="h-4 w-4" />
        {theme ? `${theme.title}へ戻る` : 'トップへ戻る'}
      </Link>

      <header className="mt-3">
        <p className="text-xs font-bold text-[var(--renge-lotus-deep)]">{shop.area}</p>
        <h1 className="mt-0.5 text-2xl font-bold leading-snug text-[var(--renge-ink)]">{shop.name}</h1>
        <p className="mt-1.5 flex items-start gap-1 text-xs text-[var(--renge-muted)]">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{shop.address}</span>
        </p>
        {shop.google_maps_url && (
          <a
            href={shop.google_maps_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[var(--tashikani-red)] underline underline-offset-2"
          >
            Googleマップで開く
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </header>

      <section
        className="mt-5 rounded-2xl border p-5"
        style={
          reportCount > 0
            ? scoreCardStyle(score)
            : { backgroundColor: '#ffffff', borderColor: 'var(--renge-border)' }
        }
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-[var(--renge-muted)]">
            {theme?.target_item ?? '対象アイテム'}、ありそう？
          </p>
          <TashikaniMascot size={32} />
        </div>
        <div className="mt-2">
          <VerdictBadge verdict={verdictWithScore} size="lg" />
        </div>
        {reportCount > 0 ? (
          <>
            <p className="mt-3 text-3xl font-black text-[var(--renge-ink)]">
              {scoreLabel(score)}
            </p>
            <div className="mt-3">
              <ScoreBar score={score} size="lg" showScale />
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--renge-muted)]">
              棒が右に伸びるほど「ありそう」、左に寄るほど「なさそう」。報告が増えるほど端に寄り、古い報告は影響が弱くなります。
            </p>
          </>
        ) : (
          <p className="mt-3 text-xs leading-relaxed text-[var(--renge-muted)]">
            まだ報告がありません。最初のミッケになって情報を届けませんか？
          </p>
        )}
        <div className="mt-4 flex items-center justify-between border-t border-[var(--renge-border)] pt-3 text-xs text-[var(--renge-muted)]">
          <span>報告件数：{reportCount}件</span>
          <span>最終確認：{verdict?.last_confirmed_at ?? '未確認'}</span>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-bold text-[var(--renge-ink)]">報告履歴</h2>
        <div className="mt-2 space-y-2.5">
          {reports && reports.length > 0 ? (
            reports.map((r) => (
              <article key={r.id} className="rounded-2xl border border-[var(--renge-border)] bg-white p-4">
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      r.verdict === 'yes'
                        ? 'bg-[var(--tashikani-soft)] text-[var(--tashikani-red-dark)]'
                        : 'bg-[#f4f1f2] text-[#4c4447]'
                    }`}
                  >
                    {r.verdict === 'yes' ? 'あった' : 'なかった'}
                  </span>
                  <span className="text-xs text-[var(--renge-muted)]">
                    {r.observed_date_type === 'approx' ? `わりと最近（${r.observed_at}頃）` : r.observed_at}
                  </span>
                </div>
                {r.comment && (
                  <p className="mt-2 text-sm leading-relaxed text-[var(--renge-ink)]">{r.comment}</p>
                )}
              </article>
            ))
          ) : (
            <p className="rounded-2xl border border-[var(--renge-border)] bg-white px-4 py-6 text-center text-xs text-[var(--renge-muted)]">
              まだ報告履歴はありません。
            </p>
          )}
        </div>
      </section>

      <section className="mt-6">
        <OfftopicReportButton shopId={shop.id} />
      </section>

      <div className="fixed bottom-[76px] left-0 right-0 z-30 mx-auto max-w-md px-5">
        <Link
          href={`/shops/${shop.id}/report`}
          className="tap-scale block w-full rounded-2xl bg-[var(--tashikani-red)] py-4 text-center text-sm font-bold text-white"
        >
          あった／なかったを報告する（+5億トークン）
        </Link>
      </div>
    </main>
  );
}
