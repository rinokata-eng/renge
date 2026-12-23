import type { ShopVerdictSummary } from '@/types/database';

interface VerdictBadgeProps {
  verdict: ShopVerdictSummary | null;
  size?: 'sm' | 'lg';
}

export function VerdictBadge({ verdict, size = 'sm' }: VerdictBadgeProps) {
  const reportCount = verdict?.report_count ?? 0;
  const status = verdict?.display_status ?? 'unverified';
  const yesPct = verdict?.yes_pct;
  const noPct = verdict?.no_pct;

  if (reportCount === 0 || status === 'unverified') {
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

  const label =
    status === 'yes'
      ? `あり ${yesPct ?? 0}%`
      : status === 'no'
        ? `なし ${noPct ?? 0}%`
        : status === 'stale'
          ? `情報が古い（あり ${yesPct ?? 0}%）`
          : `あり ${yesPct ?? 0}% / なし ${noPct ?? 0}%`;

  const tone =
    status === 'yes'
      ? 'border-[var(--tashikani-red)] bg-[var(--tashikani-soft)] text-[var(--tashikani-red-dark)]'
      : status === 'no'
        ? 'border-[#b8b0b3] bg-[#f4f1f2] text-[#4c4447]'
        : status === 'stale'
          ? 'border-[#d6b68a] bg-[#fbf5ec] text-[#7a5422]'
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
