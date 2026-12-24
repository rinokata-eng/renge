import type { ShopVerdictSummary } from '@/types/database';
import {
  isStaleVerdict,
  scoreBarColor,
  scoreLabel,
  verdictCategory,
  verdictScore,
} from '@/lib/verdict';

interface VerdictBadgeProps {
  verdict: ShopVerdictSummary | null;
  size?: 'sm' | 'lg';
}

export function VerdictBadge({ verdict, size = 'sm' }: VerdictBadgeProps) {
  const reportCount = verdict?.report_count ?? 0;
  const category = verdictCategory(verdict);
  const stale = isStaleVerdict(verdict);
  const score = verdictScore(verdict);

  if (reportCount === 0 || category === 'unverified') {
    return (
      <span
        className={`inline-flex shrink-0 items-center rounded-full border border-[var(--renge-border)] bg-[var(--renge-bg)] font-bold text-[var(--renge-muted)] ${
          size === 'lg' ? 'px-3.5 py-1.5 text-sm' : 'px-2.5 py-0.5 text-xs'
        }`}
      >
        わからない
      </span>
    );
  }

  const label = `${scoreLabel(score)}${stale ? '（情報が古い）' : ''}`;
  const tone =
    category === 'yes'
      ? 'text-[var(--tashikani-red-dark)]'
      : category === 'no'
        ? 'text-[#4c4447]'
        : 'text-[var(--renge-ink)]';

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border font-bold ${tone} ${
        size === 'lg' ? 'px-3.5 py-1.5 text-sm' : 'px-2.5 py-0.5 text-xs'
      }`}
      style={{
        borderColor: scoreBarColor(score),
        backgroundColor:
          category === 'yes'
            ? 'var(--tashikani-soft)'
            : category === 'no'
              ? '#f4f1f2'
              : 'var(--renge-lotus-soft)',
      }}
    >
      {label}
    </span>
  );
}
