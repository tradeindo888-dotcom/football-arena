import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const res = await pool.query(`
      SELECT 
        p.id, 
        p.question, 
        p.slug, 
        p.is_active, 
        COALESCE(
          json_agg(
            json_build_object(
              'id', o.id, 
              'label', o.label, 
              'photo_url', o.photo_url,
              'vote_count', (
                SELECT COUNT(*) FROM poll_votes v WHERE v.option_id = o.id
              )
            )
          ) FILTER (WHERE o.id IS NOT NULL), 
          '[]'
        ) as options
      FROM polls p
      LEFT JOIN poll_options o ON p.id = o.poll_id
      WHERE p.is_active = true
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `);
    
    return NextResponse.json(res.rows);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}