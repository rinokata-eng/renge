'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { TashikaniMascot } from './TashikaniMascot';

const FLY_VECTORS = [
  { x: '-140px', y: '-150px', d: '0ms' },
  { x: '0px', y: '-175px', d: '60ms' },
  { x: '135px', y: '-145px', d: '120ms' },
  { x: '-170px', y: '-45px', d: '90ms' },
  { x: '170px', y: '-45px', d: '140ms' },
  { x: '-155px', y: '85px', d: '160ms' },
  { x: '155px', y: '85px', d: '40ms' },
  { x: '-85px', y: '150px', d: '190ms' },
  { x: '85px', y: '150px', d: '110ms' },
  { x: '0px', y: '175px', d: '220ms' },
];

export function NewRequestFormClient({ userId }: { userId: string }) {
  const supabase = createClient();
  const router = useRouter();
  const [subject, setSubject] = useState('');
  const TARGET_TYPES = ['お店', '駅', '公園', '学校', '病院', '施設', '商品'];
  const [targetType, setTargetType] = useState('お店');
  const [customTargetType, setCustomTargetType] = useState('');
  const [neededItem, setNeededItem] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flying, setFlying] = useState(false);
  const [submittedTitle, setSubmittedTitle] = useState<string | null>(null);
  const [existing, setExisting] = useState<{ title: string; href: string; kind: string }[]>([]);

  useEffect(() => {
    (async () => {
      const [{ data: themes }, { data: requests }] = await Promise.all([
        supabase.from('themes').select('slug, target_subject, target_item').eq('is_active', true),
        supabase.from('requests').select('title').eq('status', 'open').limit(100),
      ]);
      setExisting([
        ...(themes ?? []).map((t) => ({
          title: `${t.target_subject}には${t.target_item}が必要`,
          href: `/themes/${t.slug}`,
          kind: 'ミッケ募集中',
        })),
        ...(requests ?? []).map((r) => ({ title: r.title, href: '/requests', kind: 'ミツケテ依頼中' })),
      ]);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const suggestions = useMemo(() => {
    const s = subject.trim();
    const item = neededItem.trim();
    if (s.length < 2 && item.length < 2) return [];
    const norm = (v: string) => v.toLowerCase().replace(/[\s・ー]/g, '');
    return existing
      .filter((e) => {
        const t = norm(e.title);
        return (s.length >= 2 && t.includes(norm(s))) || (item.length >= 2 && t.includes(norm(item)));
      })
      .slice(0, 3);
  }, [subject, neededItem, existing]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const s = subject.trim();
    const item = neededItem.trim();
    if (!s || !item) {
      setError('「〇〇」と「必要なもの」を両方入力してください。');
      return;
    }
    setError(null);
    setLoading(true);
    const title = `${s}には${item}が必要`;
    try {
      const chosenType = (targetType === 'その他' ? customTargetType.trim() : targetType) || 'お店';
      let { error: insertError } = await supabase.from('requests').insert({
        user_id: userId,
        title,
        description: description.trim() || null,
        status: 'open',
        tashikani_count: 0,
        target_type: chosenType,
      });
      if (insertError) {
        // Fallback until the target_type column migration is applied.
        ({ error: insertError } = await supabase.from('requests').insert({
          user_id: userId,
          title,
          description: description.trim() || null,
          status: 'open',
          tashikani_count: 0,
        }));
      }
      if (insertError) {
        setError('依頼の投稿に失敗しました。時間をおいて再度お試しください。');
        return;
      }
      setSubmittedTitle(title);
      setFlying(true);
      router.refresh();
    } catch {
      setError('通信エラーが発生しました。もう一度お試しください。');
    } finally {
      setLoading(false);
    }
  }

  if (submittedTitle) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-[var(--renge-lotus)] bg-white px-6 py-10 text-center">
        {flying && (
          <div className="pointer-events-none absolute inset-0">
            {FLY_VECTORS.map((v, i) => (
              <div
                key={i}
                className="request-fly-particle absolute left-1/2 top-1/2"
                style={{ '--fly-x': v.x, '--fly-y': v.y, animationDelay: v.d } as React.CSSProperties}
              >
                <TashikaniMascot size={28} pose="walk" />
              </div>
            ))}
          </div>
        )}
        <div className="relative z-10">
          <div className="mx-auto flex justify-center">
            <TashikaniMascot size={64} pose="stand" />
          </div>
          <h2 className="mt-3 text-xl font-bold text-[var(--renge-ink)]">みんなに依頼を飛ばしたよ！</h2>
          <p className="mt-2 text-sm font-bold text-[var(--tashikani-red)]">「{submittedTitle}」</p>
          <p className="mt-2 text-xs leading-relaxed text-[var(--renge-muted)]">
            誰かが「たしかに」を押すたびに、あなたに{' '}
            <strong className="text-[var(--tashikani-red-dark)]">+5億トークン</strong> が届きます。
          </p>
          <div className="mt-6 space-y-2.5">
            <Link
              href="/requests"
              className="tap-scale block w-full rounded-2xl bg-[var(--tashikani-red)] py-3.5 text-sm font-bold text-white"
            >
              ミツケテ一覧を見る
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmittedTitle(null);
                setFlying(false);
                setSubject('');
                setNeededItem('');
                setDescription('');
              }}
              className="tap-scale block w-full rounded-xl border border-[var(--renge-border)] bg-white py-3 text-sm font-bold text-[var(--renge-muted)]"
            >
              もう1件依頼を出す
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-2xl border border-[var(--renge-lotus)] bg-[var(--renge-lotus-soft)] p-4">
        <p className="text-xs font-bold text-[var(--tashikani-red-dark)]">プレビュー</p>
        <p className="mt-1 text-base font-bold text-[var(--renge-ink)]">
          {subject.trim() || '〇〇'}には{neededItem.trim() || '〇〇'}が必要
        </p>
      </div>
      <div>
        <p className="mb-1.5 text-xs font-bold text-[var(--renge-ink)]">何のDB？</p>
        <div className="flex flex-wrap gap-1.5">
          {[...TARGET_TYPES, 'その他'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTargetType(t)}
              className={`tap-scale rounded-full border px-3 py-1.5 text-xs font-bold ${
                targetType === t
                  ? 'border-[var(--tashikani-red)] bg-[var(--tashikani-red)] text-white'
                  : 'border-[var(--renge-border)] bg-white text-[var(--renge-muted)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        {targetType === 'その他' && (
          <input
            type="text"
            maxLength={10}
            value={customTargetType}
            onChange={(e) => setCustomTargetType(e.target.value)}
            placeholder="例：自動販売機、展望台、銭湯"
            className="mt-2 w-full rounded-xl border border-[var(--renge-border)] bg-white px-3.5 py-3 text-sm outline-none focus:border-[var(--tashikani-red)]"
          />
        )}
        <p className="mt-1.5 text-[11px] text-[var(--renge-muted)]">
          テーマ化されると「登録{(targetType === 'その他' ? customTargetType.trim() : targetType) || 'お店'}」「{(targetType === 'その他' ? customTargetType.trim() : targetType) || 'お店'}を追加」のように表示されます。
        </p>
      </div>
      <div>
        <label htmlFor="subject" className="mb-1 block text-xs font-bold text-[var(--renge-ink)]">
          対象（〇〇には） <span className="text-[var(--tashikani-red)]">*</span>
        </label>
        <input
          id="subject"
          type="text"
          required
          maxLength={40}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="例：二郎系ラーメン、カレー屋、子連れカフェ"
          className="w-full rounded-xl border border-[var(--renge-border)] bg-white px-3.5 py-3 text-sm outline-none focus:border-[var(--tashikani-red)]"
        />
      </div>
      <div>
        <label htmlFor="neededItem" className="mb-1 block text-xs font-bold text-[var(--renge-ink)]">
          必要なもの（〇〇が必要） <span className="text-[var(--tashikani-red)]">*</span>
        </label>
        <input
          id="neededItem"
          type="text"
          required
          maxLength={40}
          value={neededItem}
          onChange={(e) => setNeededItem(e.target.value)}
          placeholder="例：紙エプロン、おしぼり、キッズチェア"
          className="w-full rounded-xl border border-[var(--renge-border)] bg-white px-3.5 py-3 text-sm outline-none focus:border-[var(--tashikani-red)]"
        />
      </div>
      {suggestions.length > 0 && (
        <div className="rounded-xl border border-[#d6b68a] bg-[#fbf5ec] p-3.5 text-xs text-[#7a5422]">
          <p className="font-bold">似たミツケテがすでにあるかも</p>
          <ul className="mt-2 space-y-1.5">
            {suggestions.map((sug) => (
              <li key={sug.title}>
                <Link href={sug.href} className="flex items-center justify-between gap-2 rounded-lg bg-white/80 px-2.5 py-2">
                  <span className="font-bold text-[var(--renge-ink)]">{sug.title}</span>
                  <span className="shrink-0 rounded-full bg-[var(--renge-lotus-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--tashikani-red-dark)]">
                    {sug.kind}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px]">同じ内容なら、新しく出さずにそちらへ「たしかに」を押すのがおすすめです。違う内容ならこのまま投稿できます。</p>
        </div>
      )}
      <div>
        <label htmlFor="description" className="mb-1 block text-xs font-bold text-[var(--renge-ink)]">
          くわしい説明（任意）
        </label>
        <textarea
          id="description"
          rows={3}
          maxLength={300}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="例：スーツで行ったときに紙エプロンの有無を事前に知っておきたい！"
          className="w-full rounded-xl border border-[var(--renge-border)] bg-white px-3.5 py-3 text-sm leading-relaxed outline-none focus:border-[var(--tashikani-red)]"
        />
      </div>
      {error && (
        <p className="rounded-xl bg-[var(--tashikani-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--tashikani-red-dark)]">
          {error}
        </p>
      )}
      <div className="space-y-2.5 pt-2">
        <button
          type="submit"
          disabled={loading}
          className="tap-scale w-full rounded-2xl bg-[var(--tashikani-red)] py-4 text-sm font-bold text-white disabled:opacity-60"
        >
          {loading ? '送信中...' : 'ミツケテ依頼を飛ばす！'}
        </button>
        <Link
          href="/requests"
          className="tap-scale block w-full rounded-xl border border-[var(--renge-border)] bg-white py-3 text-center text-sm font-bold text-[var(--renge-muted)]"
        >
          戻る
        </Link>
      </div>
    </form>
  );
}
