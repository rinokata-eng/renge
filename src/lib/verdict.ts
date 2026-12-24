import type { ShopVerdictSummary } from '@/types/database';

export type VerdictCategory = 'yes' | 'no' | 'mixed' | 'unverified';

/**
 * あり／なしの判定は yes_pct / no_pct の優劣で決める。
 * 情報の古さ（is_stale / display_status='stale'）は独立した軸で、
 * 判定カテゴリからは外さない。
 */
export function verdictCategory(verdict: ShopVerdictSummary | null): VerdictCategory {
  if (!verdict || verdict.report_count === 0) return 'unverified';
  const yesPct = verdict.yes_pct ?? 0;
  const noPct = verdict.no_pct ?? 0;
  if (yesPct > noPct) return 'yes';
  if (noPct > yesPct) return 'no';
  return 'mixed';
}

export function isStaleVerdict(verdict: ShopVerdictSummary | null): boolean {
  if (!verdict || verdict.report_count === 0) return false;
  return verdict.is_stale || verdict.display_status === 'stale';
}
