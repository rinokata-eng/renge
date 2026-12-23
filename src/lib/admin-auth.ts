import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export type StaffRole = 'staff' | 'admin';

export interface StaffContext {
  userId: string;
  role: StaffRole;
  displayName: string;
}

export async function getStaffContext(): Promise<StaffContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name, role')
    .eq('id', user.id)
    .single();
  if (!profile || (profile.role !== 'staff' && profile.role !== 'admin')) return null;
  return { userId: user.id, role: profile.role as StaffRole, displayName: profile.display_name };
}

export async function requireStaff(): Promise<StaffContext> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=/admin');
  const ctx = await getStaffContext();
  if (!ctx) redirect('/?notice=admin_forbidden');
  return ctx;
}
