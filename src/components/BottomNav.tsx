'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, User } from 'lucide-react';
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
  const isMypage = pathname.startsWith('/mypage');

  return (
    <nav
      aria-label="メインナビゲーション"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--renge-border)] bg-white/95 backdrop-blur"
    >
      <div className="mx-auto grid max-w-md grid-cols-3 items-end px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
        <Link
          href="/"
          className={`tap-scale flex flex-col items-center gap-0.5 py-1 text-[11px] font-bold ${
            isHome ? 'text-[var(--tashikani-red)]' : 'text-[var(--renge-muted)]'
          }`}
        >
          <Home className="h-5 w-5" strokeWidth={isHome ? 2.4 : 2} />
          <span>さがす</span>
        </Link>

        <Link href="/requests" className="tap-scale -mt-5 flex flex-col items-center justify-center">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-full border-2 bg-[var(--renge-lotus-soft)] ${
              isRequests ? 'border-[var(--tashikani-red)]' : 'border-[var(--renge-border)]'
            }`}
          >
            <TashikaniMascot size={40} title="ミツケテ" />
          </div>
          <span
            className={`mt-0.5 text-[11px] font-bold ${
              isRequests ? 'text-[var(--tashikani-red)]' : 'text-[var(--renge-muted)]'
            }`}
          >
            ミツケテ
          </span>
        </Link>

        <Link
          href="/mypage"
          className={`tap-scale flex flex-col items-center gap-0.5 py-1 text-[11px] font-bold ${
            isMypage ? 'text-[var(--tashikani-red)]' : 'text-[var(--renge-muted)]'
          }`}
        >
          <User className="h-5 w-5" strokeWidth={isMypage ? 2.4 : 2} />
          <span>マイページ</span>
        </Link>
      </div>
    </nav>
  );
}
