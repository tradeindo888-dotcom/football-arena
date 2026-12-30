import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  try {
    const { username, email, password, profilePic } = await req.json();

    if (!username || !email || !password) {
      return NextResponse.json({ error: 'Semua kolom wajib diisi' }, { status: 400 });
    }

    const check = await pool.query('SELECT id FROM users WHERE email = $1 OR username = $2', [email, username]);
    if (check.rows.length > 0) {
      return NextResponse.json({ error: 'Email atau Username sudah digunakan' }, { status: 400 });
    }

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    // Simpan profilePic ke database
    const res = await pool.query(
      'INSERT INTO users (username, email, password_hash, profile_pic) VALUES ($1, $2, $3, $4) RETURNING id, username',
      [username, email, hash, profilePic || null]
    );

    return NextResponse.json({ success: true, user: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}