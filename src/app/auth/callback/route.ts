import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const errorCode = searchParams.get('error_code');
  const error = searchParams.get('error');
  const next = searchParams.get('next') ?? '/mypage';
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/mypage';

  if (code) {
    const supabase = await createClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (!exchangeError) {
      return NextResponse.redirect(`${origin}${safeNext}?welcome=1`);
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
    return NextResponse.redirect(
      `${origin}/login?notice=maybe_confirmed&next=${encodeURIComponent(safeNext)}`
    );
  }

  if (errorCode === 'otp_expired' || error === 'access_denied') {
    return NextResponse.redirect(
      `${origin}/login?notice=maybe_confirmed&next=${encodeURIComponent(safeNext)}`
    );
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
