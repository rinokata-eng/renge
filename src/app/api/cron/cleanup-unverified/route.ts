import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const supabase = createAdminClient();
  const cutoff = Date.now() - 60 * 60 * 1000;
  const deletedIds: string[] = [];
  let page = 1; const perPage = 1000; let hasMore = true;
  while (hasMore) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) return NextResponse.json({ error: 'Failed to list users', detail: error.message }, { status: 500 });
    const users = data.users; hasMore = users.length === perPage;
    for (const user of users) {
      const createdAt = new Date(user.created_at).getTime();
      const isUnverified = !user.email_confirmed_at && !user.confirmed_at;
      if (isUnverified && createdAt <= cutoff) {
        const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
        if (!deleteError) deletedIds.push(user.id);
      }
    }
    page += 1;
  }
  return NextResponse.json({ ok: true, deletedCount: deletedIds.length });
}
