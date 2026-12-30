import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export async function GET(req: Request, { params }: { params: { slug: string } }) {
  try {
    const res = await pool.query(`
      SELECT d.id, d.topic, d.description, d.slug, 
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', o.id, 
                   'side_label', o.side_label, 
                   'photo_url', o.photo_url,
                   'vote_count', (SELECT COUNT(*) FROM debate_votes v WHERE v.option_id = o.id)
                 ) ORDER BY o.position
               ) FILTER (WHERE o.id IS NOT NULL), 
               '[]'
             ) as sides
      FROM debates d
      LEFT JOIN debate_options o ON d.id = o.debate_id
      WHERE d.slug = $1
      GROUP BY d.id
    `, [params.slug]);

    if (res.rows.length === 0) {
      return NextResponse.json({ error: 'Debat tidak ditemukan' }, { status: 404 });
    }

    return NextResponse.json(res.rows[0]);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}