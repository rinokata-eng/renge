'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, User } from 'lucide-react';
import { TashikaniMascot } from './TashikaniMascot';

export function BottomNav() {
  const pathname = usePathname();
  if (
    pathname.startsWith('/login') ||
    pathname.startsWith('/signup') ||
    pathname.startsWith('/admin') ||
    pathname.endsWith('/report')
  ) {
    return null;
  }

  const isHome = pathname === '/' || pathname.startsWith('/themes') || pathname.startsWith('/shops');
  const isRequests = pathname.startsWith('/requests');
  const isMypage = pathname.startsWith('/mypage') || pathname.startsWith('/mikke');

  const tabs = [
    { href: '/', label: 'さがす', active: isHome, kind: 'search' as const },
    { href: '/requests', label: 'ミツケテ', active: isRequests, kind: 'tashikani' as const },
    { href: '/mypage', label: 'マイページ', active: isMypage, kind: 'user' as const },
  ];

  return (
    <nav
      aria-label="メインナビゲーション"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--renge-border)] bg-white/95 backdrop-blur"
    >
      <div className="mx-auto grid max-w-md grid-cols-3 items-end px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className={`tap-scale flex flex-col items-center justify-center ${tab.active ? '-mt-5' : 'py-1'}`}
          >
            {tab.active ? (
              <div className="flex h-[52px] w-[52px] items-center justify-center rounded-full border-2 border-[var(--tashikani-red)] bg-[var(--renge-lotus-soft)]">
                {tab.kind === 'search' && <Search className="h-6 w-6 text-[var(--tashikani-red)]" strokeWidth={2.5} />}
                {tab.kind === 'tashikani' && <TashikaniMascot size={36} title="ミツケテ" />}
                {tab.kind === 'user' && <User className="h-6 w-6 text-[var(--tashikani-red)]" strokeWidth={2.5} />}
              </div>
            ) : (
              <>
                {tab.kind === 'search' && <Search className="h-5 w-5 text-[var(--renge-muted)]" strokeWidth={2} />}
                {tab.kind === 'tashikani' && <TashikaniMascot size={24} title="ミツケテ" />}
                {tab.kind === 'user' && <User className="h-5 w-5 text-[var(--renge-muted)]" strokeWidth={2} />}
              </>
            )}
            <span className={`mt-0.5 text-[11px] font-bold ${tab.active ? 'text-[var(--tashikani-red)]' : 'text-[var(--renge-muted)]'}`}>
              {tab.label}
            </span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
