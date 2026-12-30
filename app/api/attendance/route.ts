import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  const token = req.cookies.get('fa_session')?.value;
  if (!token) return NextResponse.json({ ok: false }, { status: 400 });

  const admin = createAdminClient();
  // unique per session
  const { error } = await admin
    .from('attendance_clicks')
    .insert({ session_token: token });

  if (error && !error.message.includes('duplicate')) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}