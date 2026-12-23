import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

function isAuthorized(request: Request) {
  const key = process.env.MUSE_ADMIN_API_KEY;
  if (!key) return false;
  return request.headers.get('authorization') === `Bearer ${key}`;
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await request.json()) as {
    targetType?: 'shop' | 'report' | 'request';
    targetId?: string;
    status?: 'published' | 'open' | 'hidden';
    reason?: string;
  };
  if (!body.targetType || !body.targetId || !body.status) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }
  const supabase = createAdminClient();
  const table =
    body.targetType === 'shop' ? 'shops' : body.targetType === 'report' ? 'reports' : 'requests';
  const { error } = await supabase.from(table).update({ status: body.status }).eq('id', body.targetId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await supabase.from('admin_audit_logs').insert({
    actor_type: 'ai_muse',
    action: `set_status:${body.status}`,
    target_type: body.targetType,
    target_id: body.targetId,
    reason: body.reason ?? null,
  });
  return NextResponse.json({ ok: true });
}
