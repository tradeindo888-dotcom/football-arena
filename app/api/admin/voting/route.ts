import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { isAdmin } from '@/lib/requireAdmin';

// 1. GET: Mengambil semua voting
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const res = await pool.query(`
      SELECT p.id, p.question, p.slug, p.is_active, 
             COALESCE(json_agg(json_build_object('id', o.id, 'label', o.label, 'photo_url', o.photo_url) ORDER BY o.position) FILTER (WHERE o.id IS NOT NULL), '[]') as options
      FROM polls p
      LEFT JOIN poll_options o ON p.id = o.poll_id
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `);
    return NextResponse.json(res.rows);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// 2. POST: Membuat voting baru
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const { question, slug, options } = await req.json();

    const pollRes = await pool.query(
      'INSERT INTO polls (slug, question, is_active) VALUES ($1, $2, true) RETURNING id',
      [slug, question]
    );
    const pollId = pollRes.rows[0].id;

    for (let i = 0; i < options.length; i++) {
      await pool.query(
        'INSERT INTO poll_options (poll_id, label, photo_url, position) VALUES ($1, $2, $3, $4)',
        [pollId, options[i].label, options[i].photo_url, i]
      );
    }

    return NextResponse.json({ success: true, pollId });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// 3. PUT: Mengedit voting yang sudah ada
export async function PUT(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const { id, question, slug, options } = await req.json();

    // Update pertanyaan
    await pool.query('UPDATE polls SET question = $1, slug = $2 WHERE id = $3', [question, slug, id]);

    // Ambil ID pilihan yang ada di database saat ini
    const existingOptsRes = await pool.query('SELECT id FROM poll_options WHERE poll_id = $1', [id]);
    const existingIds = existingOptsRes.rows.map(r => String(r.id));

    const incomingIds = options.filter((o: any) => o.id).map((o: any) => String(o.id));
    
    // Hapus pilihan yang dibuang oleh Admin
    const toDelete = existingIds.filter(dbId => !incomingIds.includes(dbId));
    if (toDelete.length > 0) {
      await pool.query('DELETE FROM poll_options WHERE id::text = ANY($1::text[])', [toDelete]);
    }

    // Update pilihan lama & masukkan pilihan baru
    for (let i = 0; i < options.length; i++) {
      if (options[i].id) {
        await pool.query(
          'UPDATE poll_options SET label = $1, photo_url = $2, position = $3 WHERE id = $4',
          [options[i].label, options[i].photo_url, i, options[i].id]
        );
      } else {
        await pool.query(
          'INSERT INTO poll_options (poll_id, label, photo_url, position) VALUES ($1, $2, $3, $4)',
          [id, options[i].label, options[i].photo_url, i]
        );
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error PUT:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// 4. DELETE: Menghapus voting
export async function DELETE(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID tidak ditemukan' }, { status: 400 });

    await pool.query('DELETE FROM polls WHERE id = $1', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}