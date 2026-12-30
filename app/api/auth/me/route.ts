import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { cookies } from 'next/headers';
import { isAdminEmail } from '@/lib/requireAdmin';

export async function GET() {
  const sessionId = cookies().get('fa_auth')?.value;
  if (!sessionId) return NextResponse.json({ user: null });

  try {
    const res = await pool.query(`
      SELECT u.id, u.username, u.email, u.profile_pic 
      FROM sessions s 
      JOIN users u ON s.user_id = u.id 
      WHERE s.id = $1 AND s.expires_at > NOW()
    `, [sessionId]);

    if (res.rows.length === 0) return NextResponse.json({ user: null });
    
    return NextResponse.json({ user: { ...res.rows[0], isAdmin: isAdminEmail(res.rows[0].email) } });
  } catch {
    return NextResponse.json({ user: null });
  }
}