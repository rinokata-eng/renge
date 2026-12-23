import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { TashikaniMascot } from '@/components/TashikaniMascot';
import { ThemeTashikaniButton } from '@/components/ThemeTashikaniButton';

export const instant = false;

export default async function HomePage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  const [{ data: themes }, { data: shopCounts }, { data: originators }, { data: themeTashikanis }] = await Promise.all([
    supabase
      .from('themes')
      .select('id, slug, title, target_subject, target_item, description')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabase.from('shops').select('theme_id').eq('status', 'published'),
    supabase.from('theme_originators').select('theme_id, user_id'),
    supabase.from('theme_tashikanis').select('theme_id, user_id'),
  ]);
  const tashikaniCount = new Map<string, number>();
  const myTashikani = new Set<string>();
  for (const row of themeTashikanis ?? []) {
    tashikaniCount.set(row.theme_id, (tashikaniCount.get(row.theme_id) ?? 0) + 1);
    if (user && row.user_id === user.id) myTashikani.add(row.theme_id);
  }

  const originatorNames = new Map<string, { id: string; name: string }[]>();
  if (originators && originators.length > 0) {
    const { data: profiles } = await supabase
      .from('public_profiles')
      .select('id, display_name')
      .in('id', [...new Set(originators.map((o) => o.user_id))]);
    const nameMap = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
    for (const o of originators) {
      const list = originatorNames.get(o.theme_id) ?? [];
      list.push({ id: o.user_id, name: nameMap.get(o.user_id) ?? 'ミッケ' });
      originatorNames.set(o.theme_id, list);
    }
  }

  const countMap = new Map<string, number>();
  for (const row of shopCounts ?? []) {
    countMap.set(row.theme_id, (countMap.get(row.theme_id) ?? 0) + 1);
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-28 pt-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-4xl font-black tracking-wide text-[var(--renge-lotus-deep)]">Renge</p>
          <h1 className="mt-1 whitespace-nowrap text-[17px] font-bold text-[var(--renge-ink)]">
            ここだけのみんなで作るデータベース
          </h1>
        </div>
        <TashikaniMascot size={56} className="shrink-0" />
      </header>

      <p className="mt-3 text-sm leading-relaxed text-[var(--renge-muted)]">
        「これにはアレが必要なのに、調べても出てこない」という困ったをみんなでミツケテ解決する、データベース化プラットフォームです。
      </p>
      <p className="mt-2 text-xs">
        <Link href="/about" className="font-bold text-[var(--tashikani-red-dark)] underline">
          Renge（レンゲ）とは？ ミッケ・ミツケテ・タシカニの説明はこちら
        </Link>
      </p>

      <section className="mt-6">
        <div className="flex items-baseline justify-between"><h2 className="text-sm font-bold text-[var(--renge-ink)]">ミッケ募集中のミツケテ</h2><span className="text-[11px] text-[var(--renge-muted)]">報告を集めているテーマ</span></div>
        <div className="mt-2.5 space-y-3">
          {(themes ?? []).map((theme) => {
            const count = countMap.get(theme.id) ?? 0;
            return (
              <div
                key={theme.id}
                className="rounded-2xl border border-[var(--renge-border)] bg-white p-5"
              >
                <Link href={`/themes/${theme.slug}`} className="tap-scale flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-full bg-[var(--renge-lotus-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--tashikani-red-dark)]">
                      {theme.title}DB
                    </span>
                    <h3 className="mt-1.5 text-lg font-bold text-[var(--renge-ink)]">
                      {theme.target_subject}には{theme.target_item}が必要
                    </h3>
                  </div>
                  <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-[var(--renge-muted)]" />
                </Link>
                {theme.description && (
                  <p className="mt-2 text-xs leading-relaxed text-[var(--renge-muted)]">
                    {theme.description}
                  </p>
                )}
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--renge-border)] pt-2.5">
                <p className="text-xs font-bold text-[var(--renge-ink)]">
                  登録店舗 {count}件
                  {(originatorNames.get(theme.id) ?? []).length > 0 && (
                    <span className="ml-2 font-medium text-[var(--renge-muted)]">
                      考案：{(originatorNames.get(theme.id) ?? []).map((o) => o.name).join('・')}さん
                    </span>
                  )}
                </p>
                <ThemeTashikaniButton
                  themeId={theme.id}
                  initialCount={tashikaniCount.get(theme.id) ?? 0}
                  initialPressed={myTashikani.has(theme.id)}
                  loggedIn={!!user}
                />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-[var(--renge-lotus)] bg-[var(--renge-lotus-soft)] p-4">
        <div className="flex items-center gap-3">
          <TashikaniMascot size={40} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-[var(--renge-ink)]">
              ミツケテ（次のDB候補を提案する）
            </h2>
            <p className="mt-0.5 text-xs text-[var(--renge-muted)]">
              「たしかに」が多く集まったアイデアは、上の正式テーマに昇格します。
            </p>
          </div>
        </div>
        <Link
          href="/requests"
          className="tap-scale mt-3 block w-full rounded-xl bg-[var(--tashikani-red)] py-3 text-center text-sm font-bold text-white"
        >
          みんなのミツケテを見る
        </Link>
      </section>
    </main>
  );
}
