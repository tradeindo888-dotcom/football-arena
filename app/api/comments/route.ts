import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

// 1. GET: Ambil komentar beserta foto profil
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const debateId = searchParams.get('debateId');

    if (!debateId) return NextResponse.json({ error: 'Debate ID required' }, { status: 400 });

    const res = await pool.query(`
      SELECT 
        c.id, 
        c.body, 
        c.user_id, 
        c.parent_id, 
        c.created_at, 
        COALESCE(u.username, c.user_name) as user_name,
        u.profile_pic
      FROM comments c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.debate_id = $1 AND c.is_hidden = false
      ORDER BY c.created_at DESC
    `, [debateId]);
    
    return NextResponse.json(res.rows);
  } catch (error: any) {
    console.error("🚨 ERROR GET COMMENTS:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// 2. POST: Simpan komentar (Termasuk user_name)
export async function POST(req: NextRequest) {
  try {
    const sessionId = cookies().get('fa_auth')?.value;
    if (!sessionId) return NextResponse.json({ error: 'Harus login untuk berkomentar' }, { status: 401 });

    const sessionRes = await pool.query(`
      SELECT u.id, u.username, u.profile_pic FROM sessions s 
      JOIN users u ON s.user_id = u.id 
      WHERE s.id = $1 AND s.expires_at > NOW()
    `, [sessionId]);

    if (sessionRes.rows.length === 0) {
      return NextResponse.json({ error: 'Sesi login kedaluwarsa, silakan login ulang' }, { status: 401 });
    }

    const user = sessionRes.rows[0];
    const { debateId, body } = await req.json();

    if (!debateId || !body?.trim()) {
      return NextResponse.json({ error: 'Komentar tidak boleh kosong' }, { status: 400 });
    }

    // PERBAIKAN: Tambahkan user_name ke dalam perintah INSERT
    const result = await pool.query(
      'INSERT INTO comments (debate_id, user_id, user_name, body) VALUES ($1, $2, $3, $4) RETURNING *',
      [debateId, user.id, user.username, body]
    );
    
    const newComment = result.rows[0];
    // Tambahkan foto secara manual ke response agar langsung muncul di UI
    newComment.profile_pic = user.profile_pic;

    return NextResponse.json(newComment);
  } catch (error: any) {
    console.error("🚨 ERROR POST COMMENT:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}