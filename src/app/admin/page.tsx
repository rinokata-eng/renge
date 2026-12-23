import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { requireStaff } from '@/lib/admin-auth';
import { ThemeCreateForm } from '@/components/admin/ThemeCreateForm';
import { AdminActionButton } from '@/components/admin/AdminActionButton';
import {
  toggleReportVisibilityAction,
  toggleRequestVisibilityAction,
  toggleShopVisibilityAction,
  toggleThemeActiveAction,
} from './actions';

export const instant = false;

export default async function AdminPage() {
  const ctx = await requireStaff();
  const supabase = await createClient();
  const isAdmin = ctx.role === 'admin';

  const [profilesRes, themesRes, shopsRes, reportsRes, requestsRes, offtopicRes, pendingRes, themesListRes, shopsListRes, reportsListRes, requestsListRes] =
    await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('themes').select('*', { count: 'exact', head: true }),
      supabase.from('shops').select('*', { count: 'exact', head: true }),
      supabase.from('reports').select('*', { count: 'exact', head: true }),
      supabase.from('requests').select('*', { count: 'exact', head: true }),
      supabase.from('shop_offtopic_reports').select('*', { count: 'exact', head: true }),
      supabase.from('shops').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('themes').select('id, slug, title, is_active, sort_order').order('sort_order', { ascending: true }),
      supabase.from('shops').select('id, name, area, status, themes ( title )').order('created_at', { ascending: false }).limit(30),
      supabase.from('reports').select('id, verdict, comment, observed_at, status, shop_id, shops ( name )').order('created_at', { ascending: false }).limit(30),
      supabase.from('requests').select('id, title, tashikani_count, status, created_at').order('created_at', { ascending: false }).limit(30),
    ]);

  const summary = [
    { label: 'ミッケ数', value: profilesRes.count ?? 0 },
    { label: 'テーマ数', value: themesRes.count ?? 0 },
    { label: '店舗数', value: shopsRes.count ?? 0 },
    { label: '報告数', value: reportsRes.count ?? 0 },
    { label: 'ミツケテ数', value: requestsRes.count ?? 0 },
    { label: '対象外報告', value: offtopicRes.count ?? 0 },
    { label: '確認待ち店舗', value: pendingRes.count ?? 0 },
  ];
  const cardClass = 'rounded-2xl border border-[var(--renge-border)] bg-white p-4';
  const sectionTitleClass = 'text-sm font-bold text-[var(--renge-ink)]';

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-5 pb-28 pt-6">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[var(--renge-lotus-deep)]">ADMIN</p>
          <h1 className="mt-0.5 text-2xl font-bold text-[var(--renge-ink)]">管理画面</h1>
          <p className="mt-1 text-xs text-[var(--renge-muted)]">
            {ctx.displayName}（{ctx.role}）としてログイン中
          </p>
        </div>
        <Link href="/" className="rounded-lg border border-[var(--renge-border)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--renge-ink)]">
          サイトへ戻る
        </Link>
      </header>

      <section className="mt-5 grid grid-cols-5 gap-2">
        {summary.map((item) => (
          <div key={item.label} className={`${cardClass} px-2 py-3 text-center`}>
            <p className="text-[11px] font-bold text-[var(--renge-muted)]">{item.label}</p>
            <p className="mt-1 text-xl font-bold text-[var(--renge-ink)]">{item.value}</p>
          </div>
        ))}
      </section>

      <section className={`mt-6 ${cardClass}`}>
        <h2 className={sectionTitleClass}>テーマを追加</h2>
        <div className="mt-3">
          {isAdmin ? (
            <ThemeCreateForm />
          ) : (
            <p className="rounded-xl bg-[var(--renge-lotus-soft)] px-3.5 py-2.5 text-xs text-[var(--renge-muted)]">
              テーマ追加は admin のみ実行できます（RLSでも制限済み）。
            </p>
          )}
        </div>
      </section>

      <section className="mt-6">
        <h2 className={sectionTitleClass}>テーマ一覧</h2>
        <ul className="mt-2 space-y-2.5">
          {(themesListRes.data ?? []).map((theme) => (
            <li key={theme.id} className={`${cardClass} flex items-center justify-between gap-3`}>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[var(--renge-ink)]">{theme.title}</p>
                <p className="text-[11px] text-[var(--renge-muted)]">
                  /themes/{theme.slug}・表示順 {theme.sort_order}・{theme.is_active ? '有効' : '無効'}
                </p>
              </div>
              {isAdmin && (
                <AdminActionButton
                  action={toggleThemeActiveAction}
                  fields={{ theme_id: theme.id, next_active: theme.is_active ? 'false' : 'true' }}
                  label={theme.is_active ? '無効化' : '有効化'}
                  tone={theme.is_active ? 'danger' : 'default'}
                />
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6">
        <h2 className={sectionTitleClass}>店舗（新しい順・30件）</h2>
        <ul className="mt-2 space-y-2.5">
          {(shopsListRes.data ?? []).map((shop) => {
            const theme = Array.isArray(shop.themes) ? shop.themes[0] : shop.themes;
            const isHidden = shop.status === 'hidden';
            return (
              <li key={shop.id} className={`${cardClass} flex items-center justify-between gap-3`}>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--renge-ink)]">{shop.name}</p>
                  <p className="truncate text-[11px] text-[var(--renge-muted)]">
                    {shop.area}・{theme?.title ?? ''}・{isHidden ? '非表示中' : '表示中'}
                  </p>
                </div>
                <AdminActionButton
                  action={toggleShopVisibilityAction}
                  fields={{ shop_id: shop.id, next_status: isHidden ? 'published' : 'hidden' }}
                  label={isHidden ? '再表示' : '非表示'}
                  tone={isHidden ? 'default' : 'danger'}
                />
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-6">
        <h2 className={sectionTitleClass}>報告（新しい順・30件）</h2>
        <ul className="mt-2 space-y-2.5">
          {(reportsListRes.data ?? []).map((report) => {
            const shop = Array.isArray(report.shops) ? report.shops[0] : report.shops;
            const isHidden = report.status === 'hidden';
            return (
              <li key={report.id} className={`${cardClass} flex items-center justify-between gap-3`}>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--renge-ink)]">
                    {shop?.name ?? 'お店'}：{report.verdict === 'yes' ? 'あった' : 'なかった'}
                  </p>
                  <p className="truncate text-[11px] text-[var(--renge-muted)]">
                    {report.observed_at}
                    {report.comment ? `・${report.comment}` : ''}・{isHidden ? '非表示中' : '表示中'}
                  </p>
                </div>
                <AdminActionButton
                  action={toggleReportVisibilityAction}
                  fields={{ report_id: report.id, shop_id: report.shop_id, next_status: isHidden ? 'published' : 'hidden' }}
                  label={isHidden ? '再表示' : '非表示'}
                  tone={isHidden ? 'default' : 'danger'}
                />
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-6">
        <h2 className={sectionTitleClass}>ミツケテ（新しい順・30件）</h2>
        <ul className="mt-2 space-y-2.5">
          {(requestsListRes.data ?? []).map((req) => {
            const isHidden = req.status === 'hidden';
            return (
              <li key={req.id} className={`${cardClass} flex items-center justify-between gap-3`}>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--renge-ink)]">{req.title}</p>
                  <p className="text-[11px] text-[var(--renge-muted)]">
                    たしかに {req.tashikani_count}匹・{isHidden ? '非表示中' : '表示中'}
                  </p>
                </div>
                <AdminActionButton
                  action={toggleRequestVisibilityAction}
                  fields={{ request_id: req.id, next_status: isHidden ? 'open' : 'hidden' }}
                  label={isHidden ? '再表示' : '非表示'}
                  tone={isHidden ? 'default' : 'danger'}
                />
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
