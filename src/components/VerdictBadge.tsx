import type { ShopVerdictSummary } from '@/types/database';
import { isStaleVerdict, verdictCategory } from '@/lib/verdict';

interface VerdictBadgeProps {
  verdict: ShopVerdictSummary | null;
  size?: 'sm' | 'lg';
}

export function VerdictBadge({ verdict, size = 'sm' }: VerdictBadgeProps) {
  const reportCount = verdict?.report_count ?? 0;
  const category = verdictCategory(verdict);
  const stale = isStaleVerdict(verdict);
  const yesPct = verdict?.yes_pct;
  const noPct = verdict?.no_pct;

  if (reportCount === 0 || category === 'unverified') {
    return (
      <span
        className={`inline-flex shrink-0 items-center rounded-full border border-[var(--renge-border)] bg-[var(--renge-bg)] font-bold text-[var(--renge-muted)] ${
          size === 'lg' ? 'px-3.5 py-1.5 text-sm' : 'px-2.5 py-0.5 text-xs'
        }`}
      >
        未確認
      </span>
    );
  }

  // あり／なしを主表示にして、古さは補助表示にする
  const mainLabel =
    category === 'yes' && (yesPct ?? 0) >= 65
      ? `あり ${yesPct ?? 0}%`
      : category === 'no' && (noPct ?? 0) >= 65
        ? `なし ${noPct ?? 0}%`
        : `あり ${yesPct ?? 0}% / なし ${noPct ?? 0}%`;
  const label = stale ? `${mainLabel}（情報が古い）` : mainLabel;

  const tone =
    category === 'yes'
      ? 'border-[var(--tashikani-red)] bg-[var(--tashikani-soft)] text-[var(--tashikani-red-dark)]'
      : category === 'no'
        ? 'border-[#b8b0b3] bg-[#f4f1f2] text-[#4c4447]'
        : 'border-[var(--renge-lotus)] bg-[var(--renge-lotus-soft)] text-[var(--renge-ink)]';

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border font-bold ${tone} ${
        size === 'lg' ? 'px-3.5 py-1.5 text-sm' : 'px-2.5 py-0.5 text-xs'
      }`}
    >
      {label}
    </span>
  );
}
