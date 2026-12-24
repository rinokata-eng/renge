import type { ShopVerdictSummary } from '@/types/database';

export type VerdictCategory = 'yes' | 'no' | 'mixed' | 'unverified';

export interface ScoreReport {
  verdict: 'yes' | 'no';
  observed_at: string;
}

/**
 * ありそうスコア（0〜100点、50点が中立）。
 *
 * - 報告1件（新鮮）で約60点。報告が増えるほど端に近づくが100点にはならない漸近型。
 * - 古い報告ほど影響が弱くなり、50点方向に戻る。
 * - あり／なしが混ざると相殺し、件数が多くても50点付近に寄る。
 *
 * 計算式の詳細（報告者の信頼度など）は公開しない。
 * DB側（migration 0009）でも同じ考え方で計算し、scoreカラムに保持する。
 * フロントは報告一覧から計算する（信頼度は含まない近似）。
 */
const PRIOR_WEIGHT = 2; // 中立（50点）方向への引き。1件で60点になる値
const DECAY_DAYS = 365; // 鮮度の減衰。1年で重み約37%

function freshnessWeight(observedAt: string, now: Date): number {
  const observed = new Date(`${observedAt}T00:00:00`);
  if (Number.isNaN(observed.getTime())) return 0;
  const ageDays = Math.max(0, (now.getTime() - observed.getTime()) / 86_400_000);
  return Math.exp(-ageDays / DECAY_DAYS);
}

export function computeScore(reports: ScoreReport[], now: Date = new Date()): number {
  let yesWeight = 0;
  let noWeight = 0;
  for (const report of reports) {
    const weight = freshnessWeight(report.observed_at, now);
    if (report.verdict === 'yes') yesWeight += weight;
    else noWeight += weight;
  }
  const score =
    (100 * (PRIOR_WEIGHT + yesWeight)) /
    (PRIOR_WEIGHT * 2 + yesWeight + noWeight);
  return Math.round(score * 10) / 10;
}

/**
 * 判定サマリーからスコアを取り出す。
 * DBのscoreがあればそれを使い、なければ集計値（割合・件数・最終確認日）から近似する。
 */
export function verdictScore(
  verdict: ShopVerdictSummary | null,
  now: Date = new Date()
): number {
  if (!verdict || verdict.report_count === 0) return 50;
  if (typeof verdict.score === 'number') return verdict.score;
  const decay = verdict.last_confirmed_at
    ? freshnessWeight(verdict.last_confirmed_at, now)
    : 1;
  const yesWeight = ((verdict.yes_pct ?? 50) / 100) * verdict.report_count * decay;
  const noWeight = ((verdict.no_pct ?? 50) / 100) * verdict.report_count * decay;
  const score =
    (100 * (PRIOR_WEIGHT + yesWeight)) /
    (PRIOR_WEIGHT * 2 + yesWeight + noWeight);
  return Math.round(score * 10) / 10;
}

/** 50点超＝ありそう、50点未満＝なさそう、50点＝どちらとも言えない */
export function verdictCategory(verdict: ShopVerdictSummary | null): VerdictCategory {
  if (!verdict || verdict.report_count === 0) return 'unverified';
  const score = verdictScore(verdict);
  if (score > 50) return 'yes';
  if (score < 50) return 'no';
  return 'mixed';
}

export function scoreLabel(score: number): string {
  if (score >= 80) return 'かなりありそう';
  if (score >= 65) return 'ありそう';
  if (score > 50) return 'ちょっとありそう';
  if (score === 50) return 'わからない';
  if (score > 35) return 'ちょっとなさそう';
  if (score > 20) return 'なさそう';
  return 'かなりなさそう';
}

export function isStaleVerdict(verdict: ShopVerdictSummary | null): boolean {
  if (!verdict || verdict.report_count === 0) return false;
  return verdict.is_stale || verdict.display_status === 'stale';
}

/**
 * スコアに応じたカードの色。50点から離れるほど濃くなる。
 * ありそう側はタシカニ赤、なさそう側はグレー。
 */
export function scoreCardStyle(score: number): {
  backgroundColor: string;
  borderColor: string;
} {
  const strength = Math.min(1, Math.abs(score - 50) / 50);
  if (score > 50) {
    return {
      backgroundColor: `rgba(217, 67, 54, ${(0.03 + strength * 0.13).toFixed(3)})`,
      borderColor: `rgba(217, 67, 54, ${(0.25 + strength * 0.55).toFixed(3)})`,
    };
  }
  if (score < 50) {
    return {
      backgroundColor: `rgba(92, 82, 87, ${(0.03 + strength * 0.13).toFixed(3)})`,
      borderColor: `rgba(92, 82, 87, ${(0.25 + strength * 0.55).toFixed(3)})`,
    };
  }
  return { backgroundColor: '#ffffff', borderColor: 'var(--renge-border)' };
}

export function scoreBarColor(score: number): string {
  const strength = Math.min(1, Math.abs(score - 50) / 50);
  if (score > 50) {
    return `rgba(217, 67, 54, ${(0.45 + strength * 0.55).toFixed(3)})`;
  }
  if (score < 50) {
    return `rgba(92, 82, 87, ${(0.45 + strength * 0.55).toFixed(3)})`;
  }
  return '#cfc7ca';
}
