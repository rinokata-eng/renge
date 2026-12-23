import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { TashikaniMascot } from '@/components/TashikaniMascot';

export const instant = false;

interface MikkeCardData {
  id: string;
  display_name: string;
  joined_at: string;
  report_count: number;
  request_count: number;
  tashikani_received: number;
}

export default async function MikkeProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data }, { data: myRequests }] = await Promise.all([
    supabase.rpc('get_mikke_card', { p_user_id: id }),
    supabase
      .from('requests')
      .select('id, title, tashikani_count, created_at')
      .eq('user_id', id)
      .neq('status', 'hidden')
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  if (!data) notFound();
  const card = data as MikkeCardData;
  const stats = [
    { label: 'ミッケ回数（報告）', value: `${card.report_count}回` },
    { label: 'ミツケテ投稿数', value: `${card.request_count}件` },
    { label: 'たしかに獲得数', value: `${card.tashikani_received}匹` },
  ];

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-28 pt-5">
      <Link href="/requests" className="inline-flex items-center gap-1 text-xs font-bold text-[var(--renge-muted)]">
        <ArrowLeft className="h-4 w-4" />
        ミツケテへ戻る
      </Link>

      <section className="mt-4 rounded-2xl border border-[var(--renge-lotus)] bg-white p-6 text-center">
        <div className="mx-auto flex justify-center">
          <TashikaniMascot size={60} />
        </div>
        <p className="mt-2 text-xs font-bold tracking-wider text-[var(--renge-lotus-deep)]">
          Renge / ミッケカード
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[var(--renge-ink)]">{card.display_name}</h1>
        <p className="mt-1 text-xs text-[var(--renge-muted)]">
          登録日：{new Date(card.joined_at).toLocaleDateString('ja-JP')}
        </p>
        <div className="mt-5 grid grid-cols-1 gap-2.5 text-left">
          {stats.map((s) => (
            <div
              key={s.label}
              className="flex items-center justify-between rounded-xl border border-[var(--renge-border)] bg-[var(--renge-lotus-soft)] px-4 py-3"
            >
              <span className="text-xs font-bold text-[var(--renge-muted)]">{s.label}</span>
              <span className="text-lg font-bold text-[var(--tashikani-red)]">{s.value}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-[var(--renge-muted)]">
          ※プライバシー保護のため、訪れたエリアや店舗名は公開していません。
        </p>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-bold text-[var(--renge-ink)]">ミツケテ履歴</h2>
        <div className="mt-2 space-y-2.5">
          {myRequests && myRequests.length > 0 ? (
            myRequests.map((req) => (
              <div key={req.id} className="rounded-2xl border border-[var(--renge-border)] bg-white p-4">
                <p className="text-sm font-bold text-[var(--renge-ink)]">{req.title}</p>
                <p className="mt-0.5 text-[11px] text-[var(--renge-muted)]">
                  たしかに {req.tashikani_count}匹 / {new Date(req.created_at).toLocaleDateString('ja-JP')}
                </p>
              </div>
            ))
          ) : (
            <p className="rounded-2xl border border-[var(--renge-border)] bg-white px-4 py-6 text-center text-xs text-[var(--renge-muted)]">
              まだミツケテはありません。
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
