import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export async function GET() {
  try {
    // Ambil 3 terbaru yang sudah approved
    const res = await pool.query(
      "SELECT id, display_name, message, created_at FROM supporter_messages WHERE status = 'approved' ORDER BY created_at DESC LIMIT 3"
    );
    return NextResponse.json(res.rows);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}