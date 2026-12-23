'use client';

import { useActionState } from 'react';
import type { AdminActionResult } from '@/app/admin/actions';

const initialState: AdminActionResult = { ok: false, message: '' };

export function AdminActionButton({
  action,
  fields,
  label,
  tone = 'default',
}: {
  action: (prev: AdminActionResult, formData: FormData) => Promise<AdminActionResult>;
  fields: Record<string, string>;
  label: string;
  tone?: 'danger' | 'default';
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  return (
    <div className="shrink-0 text-right">
      <form action={formAction}>
        {Object.entries(fields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <button
          type="submit"
          disabled={isPending}
          className={`tap-scale rounded-lg border px-3 py-1.5 text-xs font-bold disabled:opacity-60 ${
            tone === 'danger'
              ? 'border-[var(--tashikani-red)] bg-[var(--tashikani-soft)] text-[var(--tashikani-red-dark)]'
              : 'border-[var(--renge-border)] bg-white text-[var(--renge-ink)]'
          }`}
        >
          {isPending ? '処理中...' : label}
        </button>
      </form>
      {state.message && (
        <p
          className={`mt-1 max-w-[180px] text-[11px] ${
            state.ok ? 'text-[var(--renge-muted)]' : 'font-bold text-[var(--tashikani-red-dark)]'
          }`}
        >
          {state.message}
        </p>
      )}
    </div>
  );
}
