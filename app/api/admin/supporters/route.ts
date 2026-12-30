import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';

// 1. GET: Ambil SEMUA pesan (pending, approved, rejected)
export async function GET() {
  try {
    const res = await pool.query(
      "SELECT * FROM supporter_messages ORDER BY created_at DESC"
    );
    return NextResponse.json(res.rows);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// 2. PUT: Update status (Approve/Reject)
export async function PUT(req: NextRequest) {
  try {
    const { id, status } = await req.json();
    if (!id || !status) return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 });

    await pool.query(
      'UPDATE supporter_messages SET status = $1 WHERE id = $2',
      [status, id]
    );
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// 3. DELETE: Hapus pesan permanen
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID tidak ditemukan' }, { status: 400 });

    await pool.query('DELETE FROM supporter_messages WHERE id = $1', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}