import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { cookies } from 'next/headers';

// GET: Ambil data user + statistik + riwayat komentar
export async function GET() {
  const sessionId = cookies().get('fa_auth')?.value;
  if (!sessionId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const userRes = await pool.query(`
      SELECT u.id, u.username, u.email, u.profile_pic, u.bio, u.favorite_club, u.created_at
      FROM sessions s JOIN users u ON s.user_id = u.id 
      WHERE s.id = $1 AND s.expires_at > NOW()
    `, [sessionId]);

    if (userRes.rows.length === 0) return NextResponse.json({ error: 'Sesi habis' }, { status: 401 });
    const user = userRes.rows[0];

    // Hitung statistik
    const commentsCount = await pool.query('SELECT COUNT(*) FROM comments WHERE user_id = $1', [user.id]);
    const pollsCount = await pool.query('SELECT COUNT(*) FROM poll_votes WHERE user_id = $1', [user.id]);
    const debatesCount = await pool.query('SELECT COUNT(*) FROM debate_votes WHERE user_id = $1', [user.id]);
    
    // Ambil riwayat komentar
    const commentsRes = await pool.query(`
      SELECT c.id, c.body, c.created_at, d.topic, d.slug 
      FROM comments c 
      JOIN debates d ON c.debate_id = d.id 
      WHERE c.user_id = $1 ORDER BY c.created_at DESC LIMIT 20
    `, [user.id]);

    return NextResponse.json({
      user,
      stats: {
        comments: parseInt(commentsCount.rows[0].count),
        polls: parseInt(pollsCount.rows[0].count),
        debates: parseInt(debatesCount.rows[0].count)
      },
      commentHistory: commentsRes.rows
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT: Update profil
export async function PUT(req: NextRequest) {
  const sessionId = cookies().get('fa_auth')?.value;
  if (!sessionId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { username, bio, favorite_club, profile_pic } = await req.json();

    const sessionRes = await pool.query('SELECT user_id FROM sessions WHERE id = $1', [sessionId]);
    if (sessionRes.rows.length === 0) return NextResponse.json({ error: 'Sesi habis' }, { status: 401 });
    const userId = sessionRes.rows[0].user_id;

    // Cek jika username sudah dipakai orang lain
    const checkUsername = await pool.query('SELECT id FROM users WHERE username = $1 AND id != $2', [username, userId]);
    if (checkUsername.rows.length > 0) return NextResponse.json({ error: 'Username sudah dipakai' }, { status: 400 });

    await pool.query(
      'UPDATE users SET username = $1, bio = $2, favorite_club = $3, profile_pic = $4 WHERE id = $5',
      [username, bio, favorite_club, profile_pic, userId]
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}