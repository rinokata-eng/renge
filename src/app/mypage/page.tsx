export const instant = false;
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import SignOutButton from '@/components/SignOutButton';
import { DeleteOwnButton } from '@/components/DeleteOwnButton';
import { formatTokenDelta, formatTokens, TOKEN_REASON_LABELS } from '@/lib/tokens';
import type { TokenTransaction } from '@/types/database';

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

export default async function MyPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?next=/mypage');
  }

  const [{ data: profile }, { data: transactions }, { data: myReports }, { data: myRequests }] = await Promise.all([
    supabase
      .from('profiles')
      .select('display_name, role, token_balance, lifetime_tokens, created_at')
      .eq('id', user.id)
      .single(),
    supabase
      .from('token_transactions')
      .select('id, amount, reason, ref_type, ref_id, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('reports')
      .select('id, verdict, observed_at, observed_date_type, comment, created_at, shop_id, shops ( name, area )')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('requests')
      .select('id, title, tashikani_count, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  const tokenTransactions = (transactions ?? []) as TokenTransaction[];

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-8 pb-28">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[var(--renge-lotus-deep)]">Renge</p>
          <h1 className="mt-1 text-3xl font-bold">マイページ</h1>
        </div>
        <SignOutButton />
      </header>

      {params.welcome === 'back' && (
        <section className="mt-6 rounded-3xl bg-[var(--renge-lotus-soft)] p-5">
          <h2 className="font-bold">おかえりなさい！</h2>
          <p className="mt-2 text-sm leading-relaxed">
            今日もミッケ、よろしくお願いします。
          </p>
        </section>
      )}
      {params.welcome === '1' && (
        <section className="mt-6 rounded-3xl bg-[var(--renge-lotus-soft)] p-5">
          <h2 className="font-bold">ミッケ登録が完了しました！</h2>
          <p className="mt-2 text-sm leading-relaxed">
            登録特典として50億トークンが付与されています。
          </p>
        </section>
      )}

      <section className="mt-6 rounded-3xl border border-[var(--renge-border)] bg-[var(--renge-surface)] p-6 shadow-sm">
        <p className="text-sm text-[var(--renge-muted)]">ミッケ名</p>
        <h2 className="mt-1 text-2xl font-bold">{profile?.display_name ?? 'ミッケ'}</h2>
        <p className="mt-1 text-sm text-[var(--renge-muted)]">{user.email}</p>
        <div className="mt-2 flex gap-3">
          <Link href={`/mikke/${user.id}`} className="text-xs font-bold text-[var(--tashikani-red)] underline underline-offset-2">
            自分の公開ミッケカードを見る
          </Link>
          {(profile?.role === 'staff' || profile?.role === 'admin') && (
            <Link href="/admin" className="text-xs font-bold text-[var(--renge-ink)] underline underline-offset-2">
              管理画面
            </Link>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[var(--renge-lotus-soft)] p-4">
            <p className="text-xs font-semibold text-[var(--renge-muted)]">保有トークン</p>
            <p className="mt-1 text-xl font-bold">
              {formatTokens(profile?.token_balance ?? 0)}
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--renge-lotus-soft)] p-4">
            <p className="text-xs font-semibold text-[var(--renge-muted)]">累計獲得</p>
            <p className="mt-1 text-xl font-bold">
              {formatTokens(profile?.lifetime_tokens ?? 0)}
            </p>
          </div>
        </div>

        <Link
          href="/"
          className="tap-scale mt-6 block rounded-2xl bg-[var(--renge-lotus-deep)] py-3 text-center font-bold text-white"
        >
          データベースを見る
        </Link>
      </section>

      <section className="mt-6 rounded-3xl border border-[var(--renge-border)] bg-[var(--renge-surface)] p-6 shadow-sm">
        <h2 className="text-xl font-bold">トークン履歴</h2>

        {tokenTransactions.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--renge-muted)]">まだ履歴がありません。</p>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--renge-border)]">
            {tokenTransactions.map((tx) => (
              <li key={tx.id} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="font-semibold">
                    {TOKEN_REASON_LABELS[tx.reason] ?? tx.reason}
                  </p>
                  <p className="text-xs text-[var(--renge-muted)]">
                    {formatDate(tx.created_at)}
                  </p>
                </div>
                <p className="shrink-0 font-bold">{formatTokenDelta(tx.amount)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 rounded-3xl border border-[var(--renge-border)] bg-[var(--renge-surface)] p-6 shadow-sm">
        <h2 className="text-xl font-bold">自分のミツケテ（テーマ提案）</h2>
        <div className="mt-4 space-y-2.5">
          {myRequests && myRequests.length > 0 ? (
            myRequests.map((req) => (
              <div
                key={req.id}
                className="flex items-start justify-between gap-2 rounded-2xl border border-[var(--renge-border)] bg-white p-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold">{req.title}</p>
                  <p className="mt-0.5 text-[11px] text-[var(--renge-muted)]">
                    たしかに {req.tashikani_count}匹 / {new Date(req.created_at).toLocaleDateString('ja-JP')}
                  </p>
                </div>
                <DeleteOwnButton table="requests" id={req.id} label="ミツケテ" />
              </div>
            ))
          ) : (
            <p className="text-sm text-[var(--renge-muted)]">まだミツケテはありません。</p>
          )}
        </div>
      </section>

      <section className="mt-6 rounded-3xl border border-[var(--renge-border)] bg-[var(--renge-surface)] p-6 shadow-sm">
        <h2 className="text-xl font-bold">自分の報告履歴</h2>
        <div className="mt-4 space-y-2.5">
          {myReports && myReports.length > 0 ? (
            myReports.map((r) => {
              const shop = Array.isArray(r.shops) ? r.shops[0] : r.shops;
              return (
                <div
                  key={r.id}
                  className="rounded-2xl border border-[var(--renge-border)] bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{shop?.name ?? 'お店'}</p>
                      <p className="text-[11px] text-[var(--renge-muted)]">
                        {shop?.area ? `${shop.area} / ` : ''}
                        {r.observed_date_type === 'approx'
                          ? `わりと最近（${r.observed_at}頃）`
                          : r.observed_at}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        r.verdict === 'yes'
                          ? 'bg-[var(--tashikani-soft)] text-[var(--tashikani-red-dark)]'
                          : 'bg-[#f4f1f2] text-[#4c4447]'
                      }`}
                    >
                      {r.verdict === 'yes' ? 'あった' : 'なかった'}
                    </span>
                  </div>
                  {r.comment && (
                    <p className="mt-2 text-xs leading-relaxed text-[var(--renge-muted)]">{r.comment}</p>
                  )}
                  <div className="mt-2.5 flex items-center justify-between border-t border-[var(--renge-border)] pt-2">
                    <Link href={`/shops/${r.shop_id}`} className="text-[11px] font-bold text-[var(--tashikani-red)]">
                      お店を見る
                    </Link>
                    <DeleteOwnButton table="reports" id={r.id} label="報告" />
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-sm text-[var(--renge-muted)]">まだ報告はありません。</p>
          )}
        </div>
      </section>
    </main>
  );
}
