'use client';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
export default function SignOutButton() {
  const router = useRouter();
  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace('/'); router.refresh();
  }
  return <button type="button" onClick={handleSignOut} className="tap-scale rounded-2xl border border-[var(--renge-border)] bg-white px-4 py-2 text-sm font-semibold">ログアウト</button>;
}
