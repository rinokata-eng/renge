import type { ShopVerdictSummary } from '@/types/database';

export type VerdictCategory = 'yes' | 'no' | 'mixed' | 'unverified';

export interface ScoreReport {
  verdict: 'yes' | 'no';
  observed_at: string;
}

/**
 * ありそうスコア（0〜100点、50点が中立）。
 *
 * - 反対報告がなければ、古い「あり」1件でも「ありそう」側に寄る。
 *   鮮度で重みは弱くなるが、下限があるので消えはしない。
 * - 古い「あり」の後に新しい「なし」が来ると、新しい報告の重みが
 *   相対的に大きいので一気になさそう側へ傾く。
 * - 同じ側の報告は増えるほど1件あたりの効きが緩やかになる
 *   （古い報告が何件あっても、新しい反対報告1件で大きく戻せる）。
 * - 報告が増えるほど端に近づくが100点／0点にはならない漸近型。
 *
 * 目安: 新鮮なあり1件で約75点、1年前で約69点、2年前で約67点。
 * 2年前のあり1件＋新鮮ななし1件で約40点。
 *
 * 計算式の詳細（報告者の信頼度など）は公開しない。
 * DB側（migration 0009）でも同じ考え方で計算し、scoreカラムに保持する。
 * フロントは報告一覧から計算する（信頼度は含まない近似）。
 */
const PRIOR_WEIGHT = 0.5; // 中立（50点）方向への引き
const FRESHNESS_FLOOR = 0.35; // 古くなっても残る重みの下限
const DECAY_DAYS = 300; // 鮮度の減衰。下限分を除き約300日で37%に
const SIDE_EXPONENT = 0.75; // 同じ側の報告の効きを緩やかにする指数

function freshnessWeight(observedAt: string, now: Date): number {
  const observed = new Date(`${observedAt}T00:00:00`);
  if (Number.isNaN(observed.getTime())) return 0;
  const ageDays = Math.max(0, (now.getTime() - observed.getTime()) / 86_400_000);
  return FRESHNESS_FLOOR + (1 - FRESHNESS_FLOOR) * Math.exp(-ageDays / DECAY_DAYS);
}

function scoreFromWeights(yesWeight: number, noWeight: number): number {
  const yes = yesWeight > 0 ? Math.pow(yesWeight, SIDE_EXPONENT) : 0;
  const no = noWeight > 0 ? Math.pow(noWeight, SIDE_EXPONENT) : 0;
  const score = (100 * (PRIOR_WEIGHT + yes)) / (PRIOR_WEIGHT * 2 + yes + no);
  return Math.round(score * 10) / 10;
}

export function computeScore(reports: ScoreReport[], now: Date = new Date()): number {
  let yesWeight = 0;
  let noWeight = 0;
  for (const report of reports) {
    const weight = freshnessWeight(report.observed_at, now);
    if (report.verdict === 'yes') yesWeight += weight;
    else noWeight += weight;
  }
  return scoreFromWeights(yesWeight, noWeight);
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
  return scoreFromWeights(yesWeight, noWeight);
}

/** 50点超＝ありそう、50点未満＝なさそう、50点＝どちらとも言えない */
export function verdictCategory(verdict: ShopVerdictSummary | null): VerdictCategory {
  if (!verdict || verdict.report_count === 0) return 'unverified';
  const score = verdictScore(verdict);
  if (score > 50) return 'yes';
  if (score < 50) return 'no';
  return 'mixed';
}

/**
 * スコアのゆるい評価ラベル（数字は画面に出さない）。
 * ありそう側の最大は「かなりありそう」、なさそう側の最大は「ほぼなさそう」
 * （「ほぼありそう」は日本語としておかしいので使わない、2026-12-24 ユーザー決定）。
 * 目安: 新鮮な報告1件で「ありそう／なさそう」、2件で最大段階に届く。
 * 古い報告だけでも「ありそう／なさそう」には届く。
 */
export function scoreLabel(score: number): string {
  if (score >= 80) return 'かなりありそう';
  if (score >= 65) return 'ありそう';
  if (score > 50) return 'ちょっとありそう';
  if (score === 50) return 'わからない';
  if (score > 35) return 'ちょっとなさそう';
  if (score > 20) return 'なさそう';
  return 'ほぼなさそう';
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
