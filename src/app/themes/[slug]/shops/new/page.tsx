import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { NewShopFormClient, type ExistingShopRef } from '@/components/NewShopFormClient';

export const instant = false;

export default async function NewShopPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/login?next=/themes/${slug}/shops/new`);
  }

  const { data: theme } = await supabase
    .from('themes')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .single();
  if (!theme) {
    notFound();
  }

  const { data: existingShops } = await supabase
    .from('shops')
    .select('id, name, area, address, google_maps_url')
    .eq('theme_id', theme.id)
    .eq('status', 'published');

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-28 pt-5">
      <Link
        href={`/themes/${theme.slug}`}
        className="inline-flex items-center gap-1 text-xs font-bold text-[var(--renge-muted)]"
      >
        <ArrowLeft className="h-4 w-4" />
        {theme.title}へ戻る
      </Link>
      <header className="mt-3">
        <p className="text-xs font-bold text-[var(--renge-lotus-deep)]">{theme.title}</p>
        <h1 className="mt-0.5 text-2xl font-bold text-[var(--renge-ink)]">{(theme as { target_type?: string }).target_type || 'お店'}を追加する</h1>
        <p className="mt-1 text-xs text-[var(--renge-muted)]">
          入力すると、登録済みのお店と重複していないか自動で確認します。
        </p>
      </header>
      <div className="mt-5">
        <NewShopFormClient
          themeId={theme.id}
          themeSlug={theme.slug}
          userId={user.id}
          existingShops={(existingShops ?? []) as ExistingShopRef[]}
        />
      </div>
    </main>
  );
}
