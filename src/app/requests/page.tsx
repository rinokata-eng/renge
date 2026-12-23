import { createClient } from '@/lib/supabase/server';
import { RequestsListClient, type RequestCardItem } from '@/components/RequestsListClient';
import { TashikaniMascot } from '@/components/TashikaniMascot';

export const instant = false;

export default async function RequestsPage() {
  const supabase = await createClient();
  const [{ data: { user } }, { data: requests }] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from('requests')
      .select('id, user_id, title, description, tashikani_count, status, created_at')
      .neq('status', 'hidden')
      .order('tashikani_count', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);

  const rows = requests ?? [];
  const authorIds = Array.from(new Set(rows.map((r) => r.user_id)));

  const [{ data: authors }, { data: myPresses }] = await Promise.all([
    authorIds.length > 0
      ? supabase.from('public_profiles').select('id, display_name').in('id', authorIds)
      : Promise.resolve({ data: [] as { id: string; display_name: string }[] }),
    user && rows.length > 0
      ? supabase.from('request_tashikanis').select('request_id').eq('user_id', user.id)
      : Promise.resolve({ data: [] as { request_id: string }[] }),
  ]);

  const authorMap = new Map<string, string>();
  for (const a of authors ?? []) authorMap.set(a.id, a.display_name);
  const pressedSet = new Set((myPresses ?? []).map((p) => p.request_id));

  const items: RequestCardItem[] = rows.map((r) => ({
    ...r,
    author_name: authorMap.get(r.user_id) ?? 'ミッケ',
    pressed_by_me: pressedSet.has(r.id),
  }));

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-40 pt-6">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[var(--renge-lotus-deep)]">Renge / テーマ提案</p>
          <h1 className="mt-0.5 text-2xl font-bold text-[var(--renge-ink)]">ミツケテ</h1>
          <p className="mt-1 text-xs leading-relaxed text-[var(--renge-muted)]">
            これからデータベース化してほしい「〇〇には〇〇が必要」を募る場所。「たしかに」が集まると「さがす」のテーマに昇格します。
          </p>
        </div>
        <TashikaniMascot size={48} className="shrink-0" />
      </header>
      <section className="mt-5">
        <RequestsListClient initialRequests={items} currentUserId={user?.id ?? null} />
      </section>
    </main>
  );
}
