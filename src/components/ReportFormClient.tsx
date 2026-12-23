'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { TashikaniMascot } from './TashikaniMascot';

interface ReportFormClientProps {
  shopId: string;
  shopName: string;
  targetItem: string;
}

type Verdict = 'yes' | 'no';
type DateType = 'approx' | 'exact';

export function ReportFormClient({ shopId, shopName, targetItem }: ReportFormClientProps) {
  const router = useRouter();
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [dateType, setDateType] = useState<DateType>('approx');
  const [observedAt, setObservedAt] = useState('');
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!verdict) {
      setError('「あった」か「なかった」を選んでください。');
      return;
    }
    if (dateType === 'exact' && !observedAt) {
      setError('確認した日付を入力してください。');
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc('submit_report', {
        p_shop_id: shopId,
        p_verdict: verdict,
        p_observed_date_type: dateType,
        p_observed_at: dateType === 'exact' ? observedAt : null,
        p_comment: comment.trim() || null,
      });
      if (rpcError) {
        setError('報告を送信できませんでした。時間をおいて再度お試しください。');
        return;
      }
      setDone(true);
      router.refresh();
    } catch {
      setError('報告を送信できませんでした。時間をおいて再度お試しください。');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <section className="rounded-2xl border border-[var(--renge-lotus)] bg-[var(--renge-lotus-soft)] p-6 text-center">
        <div className="flex justify-center">
          <TashikaniMascot size={56} />
        </div>
        <h2 className="mt-3 text-lg font-bold text-[var(--renge-ink)]">報告ありがとう、ミッケ！</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--renge-muted)]">
          {shopName}の報告を受け付けました。+5億トークンが付与されています。
        </p>
        <Link
          href={`/shops/${shopId}`}
          className="tap-scale mt-5 block w-full rounded-xl bg-[var(--tashikani-red)] py-3.5 text-center text-sm font-bold text-white"
        >
          お店の判定を見る
        </Link>
        <Link
          href="/mypage"
          className="tap-scale mt-2 block w-full rounded-xl border border-[var(--renge-border)] bg-white py-3.5 text-center text-sm font-bold text-[var(--renge-ink)]"
        >
          マイページでトークンを確認
        </Link>
      </section>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <section className="rounded-2xl border border-[var(--renge-border)] bg-white p-5">
        <h2 className="text-sm font-bold text-[var(--renge-ink)]">
          {targetItem}はありましたか？
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setVerdict('yes')}
            aria-pressed={verdict === 'yes'}
            className={`tap-scale rounded-2xl border-2 py-5 text-base font-bold ${
              verdict === 'yes'
                ? 'border-[var(--tashikani-red)] bg-[var(--tashikani-soft)] text-[var(--tashikani-red-dark)]'
                : 'border-[var(--renge-border)] bg-white text-[var(--renge-ink)]'
            }`}
          >
            あった
          </button>
          <button
            type="button"
            onClick={() => setVerdict('no')}
            aria-pressed={verdict === 'no'}
            className={`tap-scale rounded-2xl border-2 py-5 text-base font-bold ${
              verdict === 'no'
                ? 'border-[#4c4447] bg-[#f4f1f2] text-[#4c4447]'
                : 'border-[var(--renge-border)] bg-white text-[var(--renge-ink)]'
            }`}
          >
            なかった
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--renge-border)] bg-white p-5">
        <h2 className="text-sm font-bold text-[var(--renge-ink)]">いつ頃の情報ですか？</h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setDateType('approx')}
            aria-pressed={dateType === 'approx'}
            className={`tap-scale rounded-xl border-2 py-3 text-sm font-bold ${
              dateType === 'approx'
                ? 'border-[var(--tashikani-red)] bg-[var(--tashikani-soft)] text-[var(--tashikani-red-dark)]'
                : 'border-[var(--renge-border)] bg-white text-[var(--renge-ink)]'
            }`}
          >
            わりと最近
          </button>
          <button
            type="button"
            onClick={() => setDateType('exact')}
            aria-pressed={dateType === 'exact'}
            className={`tap-scale rounded-xl border-2 py-3 text-sm font-bold ${
              dateType === 'exact'
                ? 'border-[var(--tashikani-red)] bg-[var(--tashikani-soft)] text-[var(--tashikani-red-dark)]'
                : 'border-[var(--renge-border)] bg-white text-[var(--renge-ink)]'
            }`}
          >
            日付を正確に入れる
          </button>
        </div>
        {dateType === 'exact' && (
          <input
            type="date"
            value={observedAt}
            max={today}
            onChange={(e) => setObservedAt(e.target.value)}
            className="mt-3 w-full rounded-xl border border-[var(--renge-border)] bg-[var(--renge-bg)] px-3.5 py-3 text-sm outline-none focus:border-[var(--tashikani-red)]"
          />
        )}
      </section>

      <section className="rounded-2xl border border-[var(--renge-border)] bg-white p-5">
        <label htmlFor="comment" className="text-sm font-bold text-[var(--renge-ink)]">
          ひとこと（任意）
        </label>
        <textarea
          id="comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          maxLength={300}
          placeholder="例：言わなくても最初から付いてきました"
          className="mt-2 w-full rounded-xl border border-[var(--renge-border)] bg-[var(--renge-bg)] px-3.5 py-3 text-sm outline-none focus:border-[var(--tashikani-red)]"
        />
      </section>

      {error && (
        <p className="rounded-lg bg-[var(--tashikani-soft)] px-3 py-2 text-xs font-medium text-[var(--tashikani-red-dark)]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || !verdict}
        className="tap-scale w-full rounded-2xl bg-[var(--tashikani-red)] py-4 text-sm font-bold text-white disabled:opacity-50"
      >
        {loading ? '送信中...' : '報告する（+5億トークン）'}
      </button>
    </form>
  );
}
