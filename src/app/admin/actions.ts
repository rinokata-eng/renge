'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getStaffContext } from '@/lib/admin-auth';

export interface AdminActionResult {
  ok: boolean;
  message: string;
}

function revalidateAdminAndPublic() {
  revalidatePath('/admin');
  revalidatePath('/');
  revalidatePath('/requests');
}

export async function createThemeAction(
  _prev: AdminActionResult,
  formData: FormData,
): Promise<AdminActionResult> {
  const ctx = await getStaffContext();
  if (!ctx) return { ok: false, message: '権限がありません。' };
  if (ctx.role !== 'admin') return { ok: false, message: 'テーマ追加は admin のみ実行できます。' };

  const slug = String(formData.get('slug') ?? '').trim().toLowerCase();
  const targetSubject = String(formData.get('target_subject') ?? '').trim();
  const targetItem = String(formData.get('target_item') ?? '').trim();
  const title = String(formData.get('title') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const sortOrderRaw = Number(formData.get('sort_order') ?? 0);
  const sortOrder = Number.isFinite(sortOrderRaw) ? sortOrderRaw : 0;

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return { ok: false, message: 'slug は半角英小文字・数字・ハイフンで入力してください（例：curry-paper-apron）。' };
  }
  if (!targetSubject || !targetItem || !title) {
    return { ok: false, message: '対象・必要なもの・タイトルは必須です。' };
  }

  const supabase = await createClient();
  const { error } = await supabase.from('themes').insert({
    slug,
    target_subject: targetSubject,
    target_item: targetItem,
    title,
    description: description || null,
    is_active: true,
    sort_order: sortOrder,
  });
  if (error) {
    if (error.code === '23505') return { ok: false, message: '同じ slug のテーマがすでに存在します。' };
    return { ok: false, message: 'テーマの追加に失敗しました。' };
  }
  revalidateAdminAndPublic();
  return { ok: true, message: `テーマ「${title}」を追加しました。` };
}

export async function toggleThemeActiveAction(
  _prev: AdminActionResult,
  formData: FormData,
): Promise<AdminActionResult> {
  const ctx = await getStaffContext();
  if (!ctx || ctx.role !== 'admin') {
    return { ok: false, message: 'テーマの有効/無効切り替えは admin のみ実行できます。' };
  }
  const themeId = String(formData.get('theme_id') ?? '');
  const nextActive = String(formData.get('next_active') ?? '') === 'true';
  if (!themeId) return { ok: false, message: 'テーマIDが不正です。' };
  const supabase = await createClient();
  const { error } = await supabase.from('themes').update({ is_active: nextActive }).eq('id', themeId);
  if (error) return { ok: false, message: '更新に失敗しました。' };
  revalidateAdminAndPublic();
  return { ok: true, message: nextActive ? 'テーマを有効化しました。' : 'テーマを無効化しました。' };
}

export async function toggleShopVisibilityAction(
  _prev: AdminActionResult,
  formData: FormData,
): Promise<AdminActionResult> {
  const ctx = await getStaffContext();
  if (!ctx) return { ok: false, message: '権限がありません。' };
  const shopId = String(formData.get('shop_id') ?? '');
  const nextStatus = String(formData.get('next_status') ?? '');
  if (!shopId || (nextStatus !== 'published' && nextStatus !== 'hidden')) {
    return { ok: false, message: '入力が不正です。' };
  }
  const supabase = await createClient();
  const { error } = await supabase.from('shops').update({ status: nextStatus }).eq('id', shopId);
  if (error) return { ok: false, message: '店舗の更新に失敗しました。' };
  revalidateAdminAndPublic();
  revalidatePath(`/shops/${shopId}`);
  return { ok: true, message: nextStatus === 'hidden' ? '店舗を非表示にしました。' : '店舗を再表示しました。' };
}

export async function toggleReportVisibilityAction(
  _prev: AdminActionResult,
  formData: FormData,
): Promise<AdminActionResult> {
  const ctx = await getStaffContext();
  if (!ctx) return { ok: false, message: '権限がありません。' };
  const reportId = String(formData.get('report_id') ?? '');
  const shopId = String(formData.get('shop_id') ?? '');
  const nextStatus = String(formData.get('next_status') ?? '');
  if (!reportId || (nextStatus !== 'published' && nextStatus !== 'hidden')) {
    return { ok: false, message: '入力が不正です。' };
  }
  const supabase = await createClient();
  const { error } = await supabase.from('reports').update({ status: nextStatus }).eq('id', reportId);
  if (error) return { ok: false, message: '報告の更新に失敗しました。' };
  revalidateAdminAndPublic();
  if (shopId) revalidatePath(`/shops/${shopId}`);
  return { ok: true, message: nextStatus === 'hidden' ? '報告を非表示にしました。' : '報告を再表示しました。' };
}

export async function toggleRequestVisibilityAction(
  _prev: AdminActionResult,
  formData: FormData,
): Promise<AdminActionResult> {
  const ctx = await getStaffContext();
  if (!ctx) return { ok: false, message: '権限がありません。' };
  const requestId = String(formData.get('request_id') ?? '');
  const nextStatus = String(formData.get('next_status') ?? '');
  if (!requestId || (nextStatus !== 'open' && nextStatus !== 'hidden')) {
    return { ok: false, message: '入力が不正です。' };
  }
  const supabase = await createClient();
  const { error } = await supabase.from('requests').update({ status: nextStatus }).eq('id', requestId);
  if (error) return { ok: false, message: 'ミツケテの更新に失敗しました。' };
  revalidateAdminAndPublic();
  return { ok: true, message: nextStatus === 'hidden' ? 'ミツケテを非表示にしました。' : 'ミツケテを再表示しました。' };
}
