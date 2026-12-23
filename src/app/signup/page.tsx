'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function SignupPage() {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    const supabase = createClient();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin;

    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${siteUrl}/auth/callback`,
        data: {
          display_name: displayName.trim() || 'ミッケ',
        },
      },
    });

    setIsLoading(false);

    if (error) {
      setErrorMessage('登録に失敗しました。入力内容を確認して、もう一度お試しください。');
      return;
    }

    setIsSent(true);
  }

  if (isSent) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
        <section className="rounded-3xl border border-[var(--renge-border)] bg-[var(--renge-surface)] p-6 shadow-sm">
          <h1 className="text-2xl font-bold">確認メールを送信しました</h1>
          <p className="mt-4 leading-relaxed text-[var(--renge-muted)]">
            {email} に確認メールを送りました。メール内のリンクを開いて登録を完了してください。
          </p>
          <p className="mt-4 rounded-2xl bg-[var(--renge-lotus-soft)] p-4 text-sm leading-relaxed">
            ※確認リンクの有効期限は登録から1時間です。期限を過ぎると未確認アカウントは自動的に削除されます。その場合はもう一度登録してください。
          </p>
          <Link href="/login" className="mt-6 block text-center font-semibold text-[var(--renge-lotus-deep)]">
            ログイン画面へ
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <section className="rounded-3xl border border-[var(--renge-border)] bg-[var(--renge-surface)] p-6 shadow-sm">
        <p className="text-sm font-semibold text-[var(--renge-lotus-deep)]">Renge</p>
        <h1 className="mt-2 text-2xl font-bold">ミッケ登録</h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--renge-muted)]">
          登録特典として50億トークンをプレゼントします。メール確認リンクの有効期限は1時間です。
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-semibold">ミッケ名</span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={30}
              placeholder="例：れんげ太郎"
              className="mt-1 w-full rounded-2xl border border-[var(--renge-border)] px-4 py-3 outline-none focus:border-[var(--renge-lotus-deep)]"
            />
          </label>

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
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              className="mt-1 w-full rounded-2xl border border-[var(--renge-border)] px-4 py-3 outline-none focus:border-[var(--renge-lotus-deep)]"
            />
            <span className="mt-1 block text-xs text-[var(--renge-muted)]">8文字以上</span>
          </label>

          <label className="flex items-start gap-2.5 rounded-2xl border border-[var(--renge-border)] bg-[var(--renge-lotus-soft)] p-3.5 text-xs leading-relaxed">
            <input type="checkbox" required className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--tashikani-red)]" />
            <span>
              <Link href="/terms" target="_blank" className="font-bold underline">利用規約</Link>
              と
              <Link href="/privacy" target="_blank" className="font-bold underline">プライバシーポリシー</Link>
              を読み、同意します。とくに、掲載情報の正確性は保証されず、利用は自己責任であることを理解しました。
            </span>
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
            {isLoading ? '登録中...' : '登録して確認メールを受け取る'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--renge-muted)]">
          すでに登録済みの方は{' '}
          <Link href="/login" className="font-semibold text-[var(--renge-lotus-deep)]">
            ログイン
          </Link>
        </p>
      </section>
    </main>
  );
}
