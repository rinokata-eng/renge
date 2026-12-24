'use client';

import { useEffect, useRef, useState } from 'react';
import { TashikaniMascot } from '@/components/TashikaniMascot';
import { playTashikaniVoice } from '@/lib/sound';

type Pose = 'sit' | 'rise' | 'stand';

export function TashikaniTap({ size = 48 }: { size?: number }) {
  const [pose, setPose] = useState<Pose>('sit');
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  const handleTap = () => {
    if (pose !== 'sit') return;
    playTashikaniVoice();
    setPose('rise');
    timers.current.push(window.setTimeout(() => setPose('stand'), 250));
    timers.current.push(window.setTimeout(() => setPose('rise'), 1100));
    timers.current.push(window.setTimeout(() => setPose('sit'), 1350));
  };

  return (
    <button
      type="button"
      onClick={handleTap}
      aria-label="タシカニ"
      className="shrink-0 cursor-pointer bg-transparent p-0"
    >
      <TashikaniMascot size={size} pose={pose} />
    </button>
  );
}
