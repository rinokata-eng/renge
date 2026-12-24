import { scoreBarColor, scoreLabel } from '@/lib/verdict';

interface ScoreBarProps {
  score: number;
  size?: 'sm' | 'lg';
  showScale?: boolean;
}

/**
 * ありそうスコアの横棒。50点（中央）が中立で、表示時にビヨーンと伸びる。
 */
export function ScoreBar({ score, size = 'sm', showScale = false }: ScoreBarProps) {
  const clamped = Math.max(0, Math.min(100, score));
  return (
    <div>
      <div
        className={`relative w-full overflow-visible rounded-full bg-[var(--renge-bg)] ${
          size === 'lg' ? 'h-4' : 'h-2.5'
        }`}
        role="img"
        aria-label={`ありそう度合い: ${scoreLabel(clamped)}`}
      >
        <div
          className="score-bar-fill h-full rounded-full"
          style={{ width: `${clamped}%`, backgroundColor: scoreBarColor(clamped) }}
        />
        {/* 50点（中立）の目印 */}
        <div className="absolute left-1/2 top-[-3px] h-[calc(100%+6px)] w-[2px] -translate-x-1/2 rounded bg-[var(--renge-muted)] opacity-50" />
      </div>
      {showScale && (
        <div className="mt-1.5 flex justify-between text-[11px] font-bold text-[var(--renge-muted)]">
          <span>なさそう</span>
          <span>まんなか</span>
          <span>ありそう</span>
        </div>
      )}
    </div>
  );
}
