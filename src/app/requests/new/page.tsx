import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { NewRequestFormClient } from '@/components/NewRequestFormClient';

export const instant = false;

export default async function NewRequestPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect('/login?next=/requests/new');
  }
  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-28 pt-5">
      <Link href="/requests" className="inline-flex items-center gap-1 text-xs font-bold text-[var(--renge-muted)]">
        <ArrowLeft className="h-4 w-4" />
        ミツケテ一覧へ戻る
      </Link>
      <header className="mt-3">
        <p className="text-xs font-bold text-[var(--renge-lotus-deep)]">Renge / テーマ提案</p>
        <h1 className="mt-0.5 text-2xl font-bold text-[var(--renge-ink)]">ミツケテ依頼を出す</h1>
        <p className="mt-1 text-xs text-[var(--renge-muted)]">
          データベース化してほしい組み合わせをみんなに投げかけよう。
        </p>
      </header>
      <div className="mt-5">
        <NewRequestFormClient userId={user.id} />
      </div>
    </main>
  );
}
