import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  const token = req.cookies.get('fa_session')?.value;
  if (!token) return NextResponse.json({ error: 'No session' }, { status: 400 });

  const { pollId, optionId } = await req.json();
  if (!pollId || !optionId) return NextResponse.json({ error: 'Invalid' }, { status: 400 });

  try {
    // Cek apakah user login
    const sessionId = cookies().get('fa_auth')?.value;
    let userId = null;
    if (sessionId) {
      const sessionRes = await pool.query('SELECT user_id FROM sessions WHERE id = $1 AND expires_at > NOW()', [sessionId]);
      if (sessionRes.rows.length > 0) userId = sessionRes.rows[0].user_id;
    }

    // Cek double vote
    const check = await pool.query('SELECT id FROM poll_votes WHERE poll_id = $1 AND session_token = $2', [pollId, token]);
    if (check.rows.length > 0) return NextResponse.json({ error: 'Kamu sudah memilih di polling ini' }, { status: 409 });

    // Simpan vote beserta user_id (jika ada)
    await pool.query(
      'INSERT INTO poll_votes (poll_id, option_id, session_token, user_id) VALUES ($1, $2, $3, $4)',
      [pollId, optionId, token, userId]
    );

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}