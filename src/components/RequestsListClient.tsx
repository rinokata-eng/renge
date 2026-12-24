'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Volume2, VolumeX } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatTokenDelta } from '@/lib/tokens';
import { getSoundEnabled, playTashikaniVoice, setSoundEnabled } from '@/lib/sound';
import { TashikaniMascot } from './TashikaniMascot';

export interface RequestCardItem {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  tashikani_count: number;
  status: string;
  created_at: string;
  author_name: string;
  pressed_by_me: boolean;
}

type PoseState = 'sit' | 'rise' | 'stand' | 'walk';

export function RequestsListClient({
  initialRequests,
  currentUserId,
}: {
  initialRequests: RequestCardItem[];
  currentUserId: string | null;
}) {
  const supabase = createClient();
  const router = useRouter();
  const [items, setItems] = useState<RequestCardItem[]>(initialRequests);
  const [soundOn, setSoundOn] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [poseMap, setPoseMap] = useState<Record<string, PoseState>>({});
  const [fxMap, setFxMap] = useState<Record<string, number>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => { setSoundOn(getSoundEnabled()); }, []);

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
  }

  function triggerAnimation(requestId: string) {
    setPoseMap((prev) => ({ ...prev, [requestId]: 'rise' }));
    setFxMap((prev) => ({ ...prev, [requestId]: Date.now() }));
    window.setTimeout(() => setPoseMap((prev) => ({ ...prev, [requestId]: 'stand' })), 200);
    window.setTimeout(() => setPoseMap((prev) => ({ ...prev, [requestId]: 'walk' })), 450);
    window.setTimeout(() => setPoseMap((prev) => ({ ...prev, [requestId]: 'sit' })), 1550);
  }

  async function handleTashikani(item: RequestCardItem) {
    setErrorMsg(null);
    if (!currentUserId) {
      router.push('/login?next=/requests');
      return;
    }
    if (item.user_id === currentUserId || item.pressed_by_me || busyId) return;
    setBusyId(item.id);
    playTashikaniVoice();
    try {
      const { data, error } = await supabase.rpc('press_tashikani', { p_request_id: item.id });
      if (error) {
        if (error.message.includes('Already pressed')) {
          setItems((prev) => prev.map((r) => (r.id === item.id ? { ...r, pressed_by_me: true } : r)));
          return;
        }
        setErrorMsg('「たしかに」の送信に失敗しました。');
        return;
      }
      const newCount =
        typeof data === 'object' && data && 'tashikani_count' in data
          ? Number((data as { tashikani_count: number }).tashikani_count)
          : item.tashikani_count + 1;
      triggerAnimation(item.id);
      setItems((prev) =>
        prev.map((r) => (r.id === item.id ? { ...r, tashikani_count: newCount, pressed_by_me: true } : r)),
      );
      router.refresh();
    } catch {
      setErrorMsg('通信エラーが発生しました。');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: RequestCardItem) {
    if (!window.confirm(`「${item.title}」を削除しますか？（獲得済みトークンはそのまま残ります）`)) return;
    setErrorMsg(null);
    setDeletingId(item.id);
    try {
      const { error } = await supabase.from('requests').delete().eq('id', item.id);
      if (error) {
        setErrorMsg('削除に失敗しました。時間をおいて再度お試しください。');
        return;
      }
      setItems((prev) => prev.filter((r) => r.id !== item.id));
      router.refresh();
    } catch {
      setErrorMsg('通信エラーが発生しました。');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--renge-muted)]">依頼 {items.length}件</p>
        <button
          type="button"
          onClick={toggleSound}
          className="tap-scale inline-flex items-center gap-1.5 rounded-full border border-[var(--renge-border)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--renge-ink)]"
        >
          {soundOn ? (
            <><Volume2 className="h-3.5 w-3.5 text-[var(--tashikani-red)]" />音声 ON</>
          ) : (
            <><VolumeX className="h-3.5 w-3.5 text-[var(--renge-muted)]" />音声 OFF</>
          )}
        </button>
      </div>

      {errorMsg && (
        <p className="mt-3 rounded-xl bg-[var(--tashikani-soft)] px-3 py-2 text-xs font-medium text-[var(--tashikani-red-dark)]">
          {errorMsg}
        </p>
      )}

      <ul className="mt-4 space-y-3.5">
        {items.map((item) => {
          const isMine = currentUserId !== null && item.user_id === currentUserId;
          const isDisabled = isMine || item.pressed_by_me || busyId === item.id;
          const pose = poseMap[item.id] ?? 'sit';
          const fxKey = fxMap[item.id];
          const crowdCount = Math.min(item.tashikani_count, 12);
          const overflow = item.tashikani_count - crowdCount;
          return (
            <li key={item.id} className="rounded-2xl border border-[var(--renge-border)] bg-white p-4">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--renge-muted)]">
                <Link href={`/mikke/${item.user_id}`} className="underline decoration-[var(--renge-lotus)] underline-offset-2">
                  ミッケ：<strong className="text-[var(--renge-ink)]">{item.author_name}</strong>
                </Link>
                <div className="flex items-center gap-2">
                  <span>{new Date(item.created_at).toLocaleDateString('ja-JP')}</span>
                  {isMine && (
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDelete(item)}
                      aria-label="このミツケテを削除"
                      className="tap-scale inline-flex items-center gap-0.5 rounded-lg border border-[var(--renge-border)] px-2 py-0.5 text-[10px] font-bold text-[var(--renge-muted)]"
                    >
                      <Trash2 className="h-3 w-3" />
                      削除
                    </button>
                  )}
                </div>
              </div>
              <h2 className="mt-1.5 text-base font-bold leading-snug text-[var(--renge-ink)]">{item.title}</h2>
              {item.description && (
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--renge-muted)]">{item.description}</p>
              )}
              <div className="mt-3 rounded-xl border border-[var(--renge-lotus)] bg-[var(--renge-lotus-soft)] px-3 py-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--tashikani-red-dark)]">
                    たしかに {item.tashikani_count}匹
                  </span>
                  {item.tashikani_count >= 5 && (
                    <span className="rounded-full bg-[var(--tashikani-red)] px-2 py-0.5 text-[10px] font-bold text-white">注目</span>
                  )}
                </div>
                <div className="mt-1.5 flex min-h-[26px] flex-wrap items-center gap-1">
                  {item.tashikani_count === 0 ? (
                    <span className="text-[11px] text-[var(--renge-muted)]">まだタシカニは集まっていません</span>
                  ) : (
                    <>
                      {Array.from({ length: crowdCount }).map((_, idx) => (
                        <TashikaniMascot key={idx} size={22} title="タシカニ" />
                      ))}
                      {overflow > 0 && (
                        <span className="ml-1 text-xs font-bold text-[var(--tashikani-red)]">+{overflow}匹</span>
                      )}
                    </>
                  )}
                </div>
              </div>
              <div className="relative mt-3 flex items-center justify-between gap-3">
                <p className="text-[11px] text-[var(--renge-muted)]">
                  {isMine
                    ? 'あなたの依頼（押されたら+5億）'
                    : item.pressed_by_me
                      ? 'たしかに済み（+1億獲得）'
                      : '押すと +1億 / 依頼者に +5億'}
                </p>
                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handleTashikani(item)}
                  className={`tap-scale relative inline-flex shrink-0 items-center gap-2 rounded-2xl border-2 px-3.5 py-2 text-xs font-bold transition ${
                    item.pressed_by_me
                      ? 'border-[var(--tashikani-red)] bg-[var(--tashikani-soft)] text-[var(--tashikani-red-dark)]'
                      : isMine
                        ? 'border-[var(--renge-border)] bg-[var(--renge-bg)] text-[var(--renge-muted)] opacity-70'
                        : 'border-[var(--tashikani-red)] bg-white text-[var(--tashikani-red)] active:bg-[var(--tashikani-soft)]'
                  }`}
                >
                  <TashikaniMascot size={30} pose={pose} />
                  <span>{item.pressed_by_me ? 'たしかに！' : isMine ? '自分の依頼' : 'たしかに'}</span>
                </button>
                {fxKey && (
                  <div
                    key={fxKey}
                    className="tashikani-pop-fx pointer-events-none absolute -top-3 right-3 rounded-full bg-[var(--tashikani-red)] px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    タシカニ！ {formatTokenDelta(1)}
                  </div>
                )}
              </div>
            </li>
          );
        })}
        {items.length === 0 && (
          <li className="rounded-2xl border border-[var(--renge-border)] bg-white px-4 py-10 text-center text-sm text-[var(--renge-muted)]">
            まだミツケテ依頼がありません。最初の依頼を出してみませんか？
          </li>
        )}
      </ul>

      <div className="fixed bottom-[76px] left-0 right-0 z-30 mx-auto max-w-md px-5">
        <Link
          href="/requests/new"
          className="tap-scale flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[var(--tashikani-red)] py-4 text-sm font-bold text-white"
        >
          <Plus className="h-4 w-4" strokeWidth={2.8} />
          新しいテーマを提案する
        </Link>
      </div>
    </div>
  );
}
