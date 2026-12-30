import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const sessionId = cookies().get('fa_auth')?.value;
    if (!sessionId) {
      return NextResponse.json({ error: 'Anda harus login terlebih dahulu' }, { status: 401 });
    }

    const { oldPassword, newPassword } = await req.json();
    if (!oldPassword || !newPassword) {
      return NextResponse.json({ error: 'Semua kolom wajib diisi' }, { status: 400 });
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'Password baru minimal 6 karakter' }, { status: 400 });
    }

    // 1. Dapatkan data user berdasarkan sesi
    const sessionRes = await pool.query(`
      SELECT u.id, u.password_hash 
      FROM sessions s 
      JOIN users u ON s.user_id = u.id 
      WHERE s.id = $1 AND s.expires_at > NOW()
    `, [sessionId]);

    if (sessionRes.rows.length === 0) {
      return NextResponse.json({ error: 'Sesi tidak valid atau sudah berakhir' }, { status: 401 });
    }

    const user = sessionRes.rows[0];

    // 2. Cek apakah password lama cocok
    const isMatch = await bcrypt.compare(oldPassword, user.password_hash);
    if (!isMatch) {
      return NextResponse.json({ error: 'Password lama salah' }, { status: 400 });
    }

    // 3. Hash password baru
    const salt = await bcrypt.genSalt(10);
    const newHash = await bcrypt.hash(newPassword, salt);

    // 4. Simpan password baru ke database
    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, user.id]);

    return NextResponse.json({ success: true, message: 'Password berhasil diubah' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}