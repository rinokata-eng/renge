'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { playTashikaniVoice } from '@/lib/sound';
import { TashikaniMascot } from './TashikaniMascot';

export function ThemeTashikaniButton({
  themeId,
  initialCount,
  initialPressed,
  loggedIn,
}: {
  themeId: string;
  initialCount: number;
  initialPressed: boolean;
  loggedIn: boolean;
}) {
  const router = useRouter();
  const [count, setCount] = useState(initialCount);
  const [pressed, setPressed] = useState(initialPressed);
  const [pose, setPose] = useState<'sit' | 'rise' | 'stand' | 'walk'>('sit');
  const [pop, setPop] = useState(false);

  async function handlePress(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!loggedIn) {
      router.push('/login?next=/');
      return;
    }
    playTashikaniVoice();
    setPose('rise');
    setPop(true);
    window.setTimeout(() => setPose('stand'), 200);
    window.setTimeout(() => setPose('walk'), 450);
    window.setTimeout(() => { setPose('sit'); setPop(false); }, 1300);
    if (pressed) return;
    setPressed(true);
    setCount((c) => c + 1);
    const supabase = createClient();
    const { data, error } = await supabase.rpc('press_theme_tashikani', { p_theme_id: themeId });
    if (!error && typeof data === 'number') setCount(data);
  }

  return (
    <button
      type="button"
      onClick={handlePress}
      aria-label="たしかに"
      className={`tap-scale relative flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${
        pressed
          ? 'border-[var(--tashikani-red)] bg-[var(--renge-lotus-soft)] text-[var(--tashikani-red-dark)]'
          : 'border-[var(--renge-border)] bg-white text-[var(--renge-ink)]'
      }`}
    >
      <span className={pose !== 'sit' ? 'tashikani-stand inline-block' : 'inline-block'}>
        <TashikaniMascot size={26} pose={pose} title="タシカニ" />
      </span>
      {loggedIn ? `たしかに ${count}匹` : `ログインしてたしかに ${count}匹`}
      {pop && (
        <span className="tashikani-pop-fx pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-bold text-[var(--tashikani-red)]">
          タシカニ！
        </span>
      )}
    </button>
  );
}
