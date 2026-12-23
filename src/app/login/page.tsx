'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') ?? '/mypage';
  const callbackError = searchParams.get('error');
  const notice = searchParams.get('notice');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(
    callbackError === 'auth_callback_failed'
      ? 'メール確認に失敗しました。リンクの期限が切れている可能性があります。'
      : null
  );
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setIsLoading(false);

    if (error) {
      setErrorMessage('ログインに失敗しました。メールアドレスとパスワードを確認してください。');
      return;
    }

    const safeNext =
      nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/mypage';
    router.replace(safeNext === '/mypage' ? '/mypage?welcome=back' : safeNext);
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <section className="rounded-3xl border border-[var(--renge-border)] bg-[var(--renge-surface)] p-6 shadow-sm">
        <p className="text-sm font-semibold text-[var(--renge-lotus-deep)]">Renge</p>
        <h1 className="mt-2 text-2xl font-bold">ログイン</h1>

        {notice === 'maybe_confirmed' && (
          <div className="mt-4 rounded-xl border border-[var(--renge-lotus)] bg-[var(--renge-lotus-soft)] p-3 text-xs leading-relaxed">
            <p className="font-bold">メール確認は完了している可能性があります</p>
            <p className="mt-1 text-[var(--renge-muted)]">
              メールアプリの先読み機能などで確認リンクが使用済み表示になることがあります。まずはそのままログインをお試しください。
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-semibold">メールアドレス</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className="mt-1 w-full rounded-2xl border border-[var(--renge-border)] px-4 py-3 outline-none focus:border-[var(--renge-lotus-deep)]"
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold">パスワード</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="mt-1 w-full rounded-2xl border border-[var(--renge-border)] px-4 py-3 outline-none focus:border-[var(--renge-lotus-deep)]"
            />
          </label>

          {errorMessage && (
            <p className="rounded-2xl bg-[var(--tashikani-soft)] p-3 text-sm text-[var(--tashikani-red-dark)]">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="tap-scale w-full rounded-2xl bg-[var(--renge-lotus-deep)] py-3 font-bold text-white disabled:opacity-60"
          >
            {isLoading ? 'ログイン中...' : 'ログイン'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[var(--renge-muted)]">
          <Link href="/terms" className="font-semibold underline">利用規約</Link>
          <span className="mx-2">|</span>
          <Link href="/privacy" className="font-semibold underline">プライバシーポリシー</Link>
        </p>
        <p className="mt-3 text-center text-sm text-[var(--renge-muted)]">
          まだ登録していない方は{' '}
          <Link href="/signup" className="font-semibold text-[var(--renge-lotus-deep)]">
            ミッケ登録
          </Link>
        </p>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
