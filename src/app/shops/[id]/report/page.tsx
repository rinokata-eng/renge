import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { ReportFormClient } from '@/components/ReportFormClient';

export const instant = false;

export default async function ShopReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/login?next=/shops/${id}/report`);
  }

  const { data: shop } = await supabase
    .from('shops')
    .select('id, name, area, themes ( target_item )')
    .eq('id', id)
    .eq('status', 'published')
    .single();
  if (!shop) {
    notFound();
  }

  const theme = Array.isArray(shop.themes) ? shop.themes[0] : shop.themes;
  const targetItem = theme?.target_item ?? '対象アイテム';

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-32 pt-5">
      <Link
        href={`/shops/${shop.id}`}
        className="inline-flex items-center gap-1 text-xs font-bold text-[var(--renge-muted)]"
      >
        <ArrowLeft className="h-4 w-4" />
        お店の詳細へ戻る
      </Link>
      <header className="mt-3">
        <p className="text-xs font-bold text-[var(--renge-lotus-deep)]">{shop.area}</p>
        <h1 className="mt-0.5 text-xl font-bold leading-snug text-[var(--renge-ink)]">{shop.name}</h1>
        <p className="mt-1 text-xs text-[var(--renge-muted)]">
          片手で1タップ、写真のアップロードは不要です。
        </p>
      </header>
      <div className="mt-6">
        <ReportFormClient shopId={shop.id} shopName={shop.name} targetItem={targetItem} />
      </div>
    </main>
  );
}
