import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { isAdmin } from '@/lib/requireAdmin';

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const res = await pool.query(`
      SELECT d.id, d.topic, d.description, d.slug, d.is_active, 
             COALESCE(json_agg(json_build_object('id', o.id, 'side_label', o.side_label, 'photo_url', o.photo_url) ORDER BY o.position) FILTER (WHERE o.id IS NOT NULL), '[]') as sides
      FROM debates d
      LEFT JOIN debate_options o ON d.id = o.debate_id
      GROUP BY d.id
      ORDER BY d.created_at DESC
    `);
    return NextResponse.json(res.rows);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const { topic, description, slug, sides } = await req.json();

    const res = await pool.query(
      'INSERT INTO debates (slug, topic, description, is_active) VALUES ($1, $2, $3, true) RETURNING id',
      [slug, topic, description]
    );
    const debateId = res.rows[0].id;

    for (let i = 0; i < sides.length; i++) {
      await pool.query(
        'INSERT INTO debate_options (debate_id, side_label, photo_url, position) VALUES ($1, $2, $3, $4)',
        [debateId, sides[i].side_label, sides[i].photo_url, i]
      );
    }
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// FUNGSI PUT UNTUK EDIT DEBAT
export async function PUT(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const { id, topic, description, slug, sides } = await req.json();

    // 1. Update topik & deskripsi
    await pool.query(
      'UPDATE debates SET topic = $1, description = $2, slug = $3 WHERE id = $4',
      [topic, description, slug, id]
    );

    // 2. Ambil ID sisi yang saat ini ada di database
    const existingSidesRes = await pool.query('SELECT id FROM debate_options WHERE debate_id = $1', [id]);
    const existingIds = existingSidesRes.rows.map(r => String(r.id));
    const incomingIds = sides.filter((s: any) => s.id).map((s: any) => String(s.id));

    // 3. Hapus sisi yang dibuang oleh admin
    const toDelete = existingIds.filter(dbId => !incomingIds.includes(dbId));
    if (toDelete.length > 0) {
      await pool.query('DELETE FROM debate_options WHERE id::text = ANY($1::text[])', [toDelete]);
    }

    // 4. Update sisi lama & masukkan sisi baru
    for (let i = 0; i < sides.length; i++) {
      if (sides[i].id) {
        await pool.query(
          'UPDATE debate_options SET side_label = $1, photo_url = $2, position = $3 WHERE id = $4',
          [sides[i].side_label, sides[i].photo_url, i, sides[i].id]
        );
      } else {
        await pool.query(
          'INSERT INTO debate_options (debate_id, side_label, photo_url, position) VALUES ($1, $2, $3, $4)',
          [id, sides[i].side_label, sides[i].photo_url, i]
        );
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error PUT Debat:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    await pool.query('DELETE FROM debates WHERE id = $1', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}