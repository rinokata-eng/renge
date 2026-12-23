'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export function DeleteOwnButton({
  table,
  id,
  label,
}: {
  table: 'reports' | 'requests';
  id: string;
  label: string;
}) {
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!window.confirm(`この${label}を削除しますか？（獲得済みトークンはそのまま残ります）`)) return;
    setLoading(true);
    try {
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (error) {
        window.alert('削除に失敗しました。時間をおいて再度お試しください。');
        return;
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      disabled={loading}
      onClick={handleDelete}
      className="tap-scale inline-flex items-center gap-1 rounded-lg border border-[var(--renge-border)] bg-white px-2.5 py-1 text-[11px] font-bold text-[var(--renge-muted)] disabled:opacity-50"
    >
      <Trash2 className="h-3 w-3" />
      {loading ? '削除中' : '削除'}
    </button>
  );
}
