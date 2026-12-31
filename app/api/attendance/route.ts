import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { isAdmin } from '@/lib/requireAdmin';

// Mencatat satu kunjungan setiap kali tombol SELAMAT DATANG diklik
export async function POST(req: NextRequest) {
  if (await isAdmin()) return NextResponse.json({ ok: true, skipped: 'admin' });
  const token = req.cookies.get('fa_session')?.value;
  if (!token || token.length > 100) return NextResponse.json({ ok: false }, { status: 400 });

  try {
    // Klik berulang dari browser yang sama dalam 1 menit dihitung sekali
    await pool.query(
      `INSERT INTO attendance_clicks (session_token)
       SELECT $1::text WHERE NOT EXISTS (
         SELECT 1 FROM attendance_clicks
         WHERE session_token = $1::text AND clicked_at > NOW() - INTERVAL '1 minute'
       )`,
      [token]
    );
    return NextResponse.json({ ok: true });
  } catch (error: any) {
    console.error('Gagal catat kunjungan:', error.message);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
