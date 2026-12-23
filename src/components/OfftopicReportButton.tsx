'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type OfftopicReason = 'no_menu' | 'closed' | 'other';

const REASONS: { key: OfftopicReason; label: string }[] = [
  { key: 'no_menu', label: '対象メニューがない' },
  { key: 'closed', label: '閉店した' },
  { key: 'other', label: 'その他' },
];

export function OfftopicReportButton({ shopId }: { shopId: string }) {
  const supabase = createClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<OfftopicReason | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!reason) {
      setError('理由を選んでください。');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push(`/login?next=/shops/${shopId}`);
        return;
      }
      const { error: rpcError } = await supabase.rpc('submit_offtopic_report', {
        p_shop_id: shopId,
        p_reason: reason,
      });
      if (rpcError) {
        if (rpcError.message.includes('Already reported')) {
          setDone(true);
          return;
        }
        setError('報告の送信に失敗しました。時間をおいて再度お試しください。');
        return;
      }
      setDone(true);
      router.refresh();
    } catch {
      setError('通信エラーが発生しました。もう一度お試しください。');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-[var(--renge-border)] bg-white px-4 py-3 text-center text-xs font-bold text-[var(--renge-muted)]">
        報告ありがとうございました。運営が確認します。
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="tap-scale w-full rounded-xl border border-[var(--renge-border)] bg-white py-2.5 text-xs font-bold text-[var(--renge-muted)]"
      >
        このお店、対象じゃないかも…
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-[#d6b68a] bg-[#fbf5ec] p-4">
      <p className="text-xs font-bold text-[#7a5422]">
        対象じゃない理由を教えてください（トークン付与はありません）
      </p>
      <div className="mt-2.5 space-y-2">
        {REASONS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setReason(item.key)}
            className={`tap-scale w-full rounded-xl border py-2.5 text-left text-sm font-bold ${
              reason === item.key
                ? 'border-[#b88746] bg-white text-[#7a5422]'
                : 'border-[var(--renge-border)] bg-white/70 text-[var(--renge-muted)]'
            }`}
          >
            <span className="px-3">{item.label}</span>
          </button>
        ))}
      </div>
      {error && (
        <p className="mt-2 rounded-lg bg-[var(--tashikani-soft)] px-3 py-2 text-xs font-medium text-[var(--tashikani-red-dark)]">
          {error}
        </p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="tap-scale rounded-xl border border-[var(--renge-border)] bg-white py-2.5 text-xs font-bold text-[var(--renge-muted)]"
        >
          やめる
        </button>
        <button
          type="button"
          disabled={loading || !reason}
          onClick={handleSubmit}
          className="tap-scale rounded-xl bg-[#b88746] py-2.5 text-xs font-bold text-white disabled:opacity-50"
        >
          {loading ? '送信中...' : '報告する'}
        </button>
      </div>
    </div>
  );
}
