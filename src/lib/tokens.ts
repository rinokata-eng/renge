/**
 * DB上のトークン数値を「◯億トークン」形式で表示する
 */
export function formatTokens(amount: number): string {
  const formatted = new Intl.NumberFormat('ja-JP').format(amount);
  return `${formatted}億トークン`;
}

export function formatTokenDelta(amount: number): string {
  const sign = amount > 0 ? '+' : '';
  return `${sign}${formatTokens(amount)}`;
}

export const TOKEN_REASON_LABELS: Record<string, string> = {
  signup_bonus: 'ミッケ登録特典',
  report_submitted: '報告ありがとう',
  tashikani_given: 'たしかに押下',
  tashikani_received: 'たしかに獲得',
  admin_adjustment: '運営調整',
};
