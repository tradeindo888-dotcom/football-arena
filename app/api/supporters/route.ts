import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Menggunakan LEFT JOIN dengan kondisi OR (ID cocok ATAU Nama cocok)
    const res = await pool.query(`
      SELECT 
        s.id, 
        COALESCE(u.username, s.display_name, 'Anonymous') as display_name, 
        s.message, 
        s.created_at, 
        u.profile_pic
      FROM supporter_messages s
      LEFT JOIN users u ON s.user_id = u.id OR (s.user_id IS NULL AND s.display_name = u.username)
      WHERE s.status = 'approved' 
      ORDER BY s.created_at DESC
    `);
    return NextResponse.json(res.rows);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { displayName, message, isAnonymous } = await req.json();
    if (!message?.trim()) return NextResponse.json({ error: 'Pesan kosong' }, { status: 400 });

    const sessionId = cookies().get('fa_auth')?.value;
    let userId = null;
    let finalName = displayName || null;

    if (sessionId) {
      const userRes = await pool.query(`
        SELECT u.id, u.username FROM sessions s
        JOIN users u ON s.user_id = u.id
        WHERE s.id = $1 AND s.expires_at > NOW()
      `, [sessionId]);

      if (userRes.rows.length > 0) {
        userId = userRes.rows[0].id;
        finalName = userRes.rows[0].username;
      }
    }

    await pool.query(
      "INSERT INTO supporter_messages (display_name, message, is_anonymous, status, user_id) VALUES ($1, $2, $3, 'pending', $4)",
      [isAnonymous ? null : finalName, message, isAnonymous || false, userId]
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}