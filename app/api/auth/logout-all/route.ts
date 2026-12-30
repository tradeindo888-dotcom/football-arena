import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { cookies } from 'next/headers';

export async function POST() {
  const sessionId = cookies().get('fa_auth')?.value;
  if (sessionId) {
    try {
      const sessionRes = await pool.query('SELECT user_id FROM sessions WHERE id = $1', [sessionId]);
      if (sessionRes.rows.length > 0) {
        // Hapus semua sesi milik user ini
        await pool.query('DELETE FROM sessions WHERE user_id = $1', [sessionRes.rows[0].user_id]);
      }
    } catch {}
  }
  cookies().delete('fa_auth');
  return NextResponse.json({ success: true });
}