import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Login diperlukan' }, { status: 401 });

  const { matchId, pick } = await req.json();
  if (!['home','draw','away'].includes(pick)) {
    return NextResponse.json({ error: 'Pilihan tidak valid' }, { status: 400 });
  }

  const { error } = await supabase
    .from('predictions')
    .insert({ user_id: user.id, match_id: matchId, pick });

  if (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'Sudah memprediksi' }, { status: 409 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}