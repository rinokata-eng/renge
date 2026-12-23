import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

function isAuthorized(request: Request) {
  const key = process.env.MUSE_ADMIN_API_KEY;
  if (!key) return false;
  return request.headers.get('authorization') === `Bearer ${key}`;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const supabase = createAdminClient();
  const [{ count: members }, { count: themes }, { count: shops }, { count: reports }, { count: requests }] =
    await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('themes').select('id', { count: 'exact', head: true }),
      supabase.from('shops').select('id', { count: 'exact', head: true }),
      supabase.from('reports').select('id', { count: 'exact', head: true }),
      supabase.from('requests').select('id', { count: 'exact', head: true }),
    ]);
  return NextResponse.json({ ok: true, counts: { members, themes, shops, reports, requests } });
}
