'use client';

import { useEffect, useRef, useState } from 'react';
import { scoreBarColor, scoreLabel } from '@/lib/verdict';
import { TashikaniMascot } from './TashikaniMascot';

interface ScoreBarProps {
  score: number;
  size?: 'sm' | 'lg';
  showScale?: boolean;
}

/**
 * ありそうスコアのゲージ。
 * 真ん中（50点・中立）に座っていたタシカニが、スコアの位置まで
 * 歩いて行って座る。ゲージの色も真ん中からタシカニの足元まで伸びる。
 * 画面に入ったときに1回だけ動く。reduced-motionでは最初から座った状態。
 */
export function ScoreBar({ score, size = 'sm', showScale = false }: ScoreBarProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const mascotSize = size === 'lg' ? 40 : 30;
  const gaugeHeight = size === 'lg' ? 16 : 10;

  // phase: waiting（真ん中で座ってる）→ rising（立ち上がりかけ）→ walking（歩いてる）
  //        → settling（到着して座りかけ）→ sitting（座った）
  const [phase, setPhase] = useState<'waiting' | 'rising' | 'walking' | 'settling' | 'sitting'>('waiting');
  const rootRef = useRef<HTMLDivElement>(null);

  const distance = Math.abs(clamped - 50);
  const walkMs = Math.round(450 + distance * 20); // 遠いほど長く歩く（最大約1.45秒）

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;

    const timers: ReturnType<typeof setTimeout>[] = [];

    const start = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || distance < 1) {
        setPhase('sitting');
        return;
      }
      // 少し間を置いてから立ち上がって歩き出し、到着したら座る
      timers.push(setTimeout(() => setPhase('rising'), 250));
      timers.push(setTimeout(() => setPhase('walking'), 430));
      timers.push(setTimeout(() => setPhase('settling'), 430 + walkMs));
      timers.push(setTimeout(() => setPhase('sitting'), 430 + walkMs + 200));
    };

    if (typeof IntersectionObserver === 'undefined') {
      start();
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            start();
          }
        },
        { threshold: 0.4 }
      );
      observer.observe(node);
      return () => {
        observer.disconnect();
        timers.forEach(clearTimeout);
      };
    }
    return () => timers.forEach(clearTimeout);
    // スコアが変わったら歩き直す
  }, [clamped, distance, walkMs]);

  const arrived = phase === 'walking' || phase === 'settling' || phase === 'sitting';
  const pose = phase === 'walking' ? 'walk' : phase === 'rising' || phase === 'settling' ? 'rise' : 'sit';
  // 身体の中心がスコア位置に来るよう、絵ごとの中心のずれを補正する
  const anchor = pose === 'sit' ? 0.62 : pose === 'rise' ? 0.58 : 0.545;
  const anchorShift = (anchor - 0.5) * mascotSize;
  const crabLeft = arrived ? clamped : 50;
  const fillLeft = arrived ? Math.min(50, clamped) : 50;
  const fillWidth = arrived ? distance : 0;
  const transition = `left ${walkMs}ms cubic-bezier(0.45, 0, 0.25, 1), width ${walkMs}ms cubic-bezier(0.45, 0, 0.25, 1)`;

  return (
    <div ref={rootRef}>
      <div
        className="relative w-full"
        style={{ height: mascotSize + gaugeHeight - 4 }}
        role="img"
        aria-label={`ありそう度合い: ${scoreLabel(clamped)}`}
      >
        {/* ゲージ本体 */}
        <div
          className="absolute left-0 w-full rounded-full bg-[var(--renge-bg)]"
          style={{ bottom: 0, height: gaugeHeight }}
        >
          {/* 真ん中からタシカニの足元まで伸びる色 */}
          <div
            className="absolute top-0 h-full rounded-full"
            style={{
              left: `${fillLeft}%`,
              width: `${fillWidth}%`,
              backgroundColor: scoreBarColor(clamped),
              transition,
            }}
          />
          {/* 50点（中立）の目印 */}
          <div className="absolute left-1/2 top-[-3px] h-[calc(100%+6px)] w-[2px] -translate-x-1/2 rounded bg-[var(--renge-muted)] opacity-50" />
        </div>
        {/* 歩いて行って座るタシカニ */}
        <div
          className="absolute"
          style={{
            left: `${crabLeft}%`,
            bottom: gaugeHeight - 6,
                        transform: `translateX(calc(-50% - ${anchorShift}px))`,
            transition: `left ${walkMs}ms cubic-bezier(0.45, 0, 0.25, 1), transform 200ms ease`,
          }}
          aria-hidden="true"
        >
          <TashikaniMascot size={mascotSize} pose={pose} direction={clamped >= 50 ? 'right' : 'left'} />
        </div>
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
