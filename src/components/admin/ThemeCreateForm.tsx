'use client';

import { useActionState } from 'react';
import { createThemeAction, type AdminActionResult } from '@/app/admin/actions';

const initialState: AdminActionResult = { ok: false, message: '' };

export function ThemeCreateForm() {
  const [state, formAction, isPending] = useActionState(createThemeAction, initialState);
  const inputClass =
    'w-full rounded-xl border border-[var(--renge-border)] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[var(--tashikani-red)]';
  const labelClass = 'mb-1 block text-xs font-bold text-[var(--renge-ink)]';
  return (
    <form action={formAction} className="space-y-3.5">
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="slug" className={labelClass}>
            slug <span className="text-[var(--tashikani-red)]">*</span>
          </label>
          <input id="slug" name="slug" required placeholder="例：curry-paper-apron" className={inputClass} />
          <p className="mt-1 text-[11px] text-[var(--renge-muted)]">
            URLになります（半角英小文字・ハイフン）。公開後の変更は不可前提。
          </p>
        </div>
        <div>
          <label htmlFor="sort_order" className={labelClass}>表示順（小さいほど上）</label>
          <input id="sort_order" name="sort_order" type="number" defaultValue={10} className={inputClass} />
        </div>
      </div>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="target_subject" className={labelClass}>
            対象 <span className="text-[var(--tashikani-red)]">*</span>
          </label>
          <input id="target_subject" name="target_subject" required maxLength={40} placeholder="例：カレー屋" className={inputClass} />
        </div>
        <div>
          <label htmlFor="target_item" className={labelClass}>
            必要なもの <span className="text-[var(--tashikani-red)]">*</span>
          </label>
          <input id="target_item" name="target_item" required maxLength={40} placeholder="例：紙エプロン" className={inputClass} />
        </div>
      </div>
      <div>
        <label htmlFor="title" className={labelClass}>
          タイトル <span className="text-[var(--tashikani-red)]">*</span>
        </label>
        <input id="title" name="title" required maxLength={80} placeholder="例：カレー屋 × 紙エプロン" className={inputClass} />
      </div>
      <div>
        <label htmlFor="description" className={labelClass}>説明</label>
        <textarea id="description" name="description" rows={2} maxLength={300} placeholder="このテーマで何を集めるか、ひとことで。" className={inputClass} />
      </div>
      {state.message && (
        <p
          className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
            state.ok
              ? 'bg-[var(--renge-lotus-soft)] text-[var(--renge-ink)]'
              : 'bg-[var(--tashikani-soft)] text-[var(--tashikani-red-dark)]'
          }`}
        >
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="tap-scale w-full rounded-2xl bg-[var(--tashikani-red)] py-3.5 text-sm font-bold text-white disabled:opacity-60"
      >
        {isPending ? '追加中...' : 'テーマを追加する'}
      </button>
    </form>
  );
}
