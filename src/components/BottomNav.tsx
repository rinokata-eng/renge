'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { House, Lightbulb, User } from 'lucide-react';
import { TashikaniMascot } from './TashikaniMascot';

export function BottomNav() {
  const pathname = usePathname();
  if (
    pathname.startsWith('/login') ||
    pathname.startsWith('/signup') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/terms') ||
    pathname.startsWith('/privacy') ||
    pathname.endsWith('/report')
  ) {
    return null;
  }

  const isHome = pathname === '/' || pathname.startsWith('/themes') || pathname.startsWith('/shops');
  const isRequests = pathname.startsWith('/requests');
  const isMypage = pathname.startsWith('/mypage') || pathname.startsWith('/mikke');

  const tabs = [
    { href: '/requests', label: 'ミツケテ', active: isRequests, kind: 'tashikani' as const },
    { href: '/', label: 'ホーム', active: isHome, kind: 'home' as const },
    { href: '/mypage', label: 'マイページ', active: isMypage, kind: 'user' as const },
  ];
  const activeIndex = Math.max(0, tabs.findIndex((t) => t.active));
  const [moving, setMoving] = useState(false);
  const [direction, setDirection] = useState<'left' | 'right'>('right');
  const prevIndex = useRef(activeIndex);
  useEffect(() => {
    if (prevIndex.current !== activeIndex) {
      setDirection(activeIndex > prevIndex.current ? 'right' : 'left');
      prevIndex.current = activeIndex;
      setMoving(true);
      const timer = window.setTimeout(() => setMoving(false), 520);
      return () => window.clearTimeout(timer);
    }
  }, [activeIndex]);

  return (
    <nav
      aria-label="メインナビゲーション"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--renge-border)] bg-white/95 backdrop-blur"
    >
      <div className="relative mx-auto max-w-md px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
        {/* タシカニが横移動（カニだけに）して選択中タブへ */}
        <div
          aria-hidden
          className="tashikani-nav-move pointer-events-none absolute top-0 z-10 transition-transform duration-500 ease-[cubic-bezier(0.34,1.3,0.64,1)]"
          style={{
            left: 0,
            width: '100%',
            transform: `translateX(${(activeIndex * 100) / 3}%)`,
          }}
        >
          <div className="flex w-1/3 justify-center">
            <div className="-mt-5 flex h-[52px] w-[52px] items-center justify-center rounded-full border-2 border-[var(--tashikani-red)] bg-[var(--renge-lotus-soft)] shadow-sm">
              <TashikaniMascot size={36} pose={moving ? 'walk' : 'sit'} direction={direction} title="タシカニ" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 items-end">
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="tap-scale flex flex-col items-center justify-center py-1"
            >
              <span className="flex h-[30px] items-center">
                {!tab.active && tab.kind === 'home' && (
                  <House className="h-5 w-5 text-[var(--renge-muted)]" strokeWidth={2} />
                )}
                {!tab.active && tab.kind === 'tashikani' && (
                  <Lightbulb className="h-5 w-5 text-[var(--renge-muted)]" strokeWidth={2} />
                )}
                {!tab.active && tab.kind === 'user' && (
                  <User className="h-5 w-5 text-[var(--renge-muted)]" strokeWidth={2} />
                )}
              </span>
              <span
                className={`mt-0.5 text-[11px] font-bold ${
                  tab.active ? 'text-[var(--tashikani-red)]' : 'text-[var(--renge-muted)]'
                }`}
              >
                {tab.label}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
