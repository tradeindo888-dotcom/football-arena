import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  const token = req.cookies.get('fa_session')?.value;
  if (!token) return NextResponse.json({ error: 'Sesi tidak valid' }, { status: 400 });

  const { debateId, optionId } = await req.json();
  if (!debateId || !optionId) return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 });

  try {
    const sessionId = cookies().get('fa_auth')?.value;
    let userId = null;
    if (sessionId) {
      const sessionRes = await pool.query('SELECT user_id FROM sessions WHERE id = $1 AND expires_at > NOW()', [sessionId]);
      if (sessionRes.rows.length > 0) userId = sessionRes.rows[0].user_id;
    }

    const check = await pool.query('SELECT id FROM debate_votes WHERE debate_id = $1 AND session_token = $2', [debateId, token]);
    if (check.rows.length > 0) return NextResponse.json({ error: 'Kamu sudah memilih di debat ini!' }, { status: 409 });

    await pool.query(
      'INSERT INTO debate_votes (debate_id, option_id, session_token, user_id) VALUES ($1, $2, $3, $4)',
      [debateId, optionId, token, userId]
    );

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}