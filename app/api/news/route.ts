import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { isAdmin } from '@/lib/requireAdmin';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const res = await pool.query('SELECT * FROM articles ORDER BY created_at DESC');
    return NextResponse.json(res.rows);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const { title, slug, excerpt, content, cover_image, image_caption, category } = await req.json();
    const contentString = JSON.stringify(content || []);

    const res = await pool.query(
      `INSERT INTO articles (title, slug, excerpt, content, cover_image, image_caption, category) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [title, slug, excerpt || null, contentString, cover_image || null, image_caption || null, category]
    );
    return NextResponse.json(res.rows[0]);
  } catch (error: any) {
    if (error.code === '23505') { // Kode error PostgreSQL untuk duplikat
      return NextResponse.json({ error: 'Judul berita sudah ada, silakan ubah judulnya.' }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const body = await req.json();
    const { id, title, slug, excerpt, content, cover_image, image_caption, category } = body;
    
    if (!id) return NextResponse.json({ error: 'ID tidak ditemukan' }, { status: 400 });

    const contentString = JSON.stringify(content || []);

    // Cek apakah slug sudah dipakai oleh berita LAIN (selain ID yang sedang diedit)
    const checkSlug = await pool.query('SELECT id FROM articles WHERE slug = $1 AND id != $2', [slug, id]);
    if (checkSlug.rows.length > 0) {
      return NextResponse.json({ error: 'Judul ini sudah dipakai oleh berita lain. Gunakan judul yang berbeda.' }, { status: 400 });
    }

    const res = await pool.query(
      `UPDATE articles 
       SET title = $1, slug = $2, excerpt = $3, content = $4, cover_image = $5, image_caption = $6, category = $7
       WHERE id = $8 RETURNING *`,
      [title, slug, excerpt || null, contentString, cover_image || null, image_caption || null, category, id]
    );

    return NextResponse.json(res.rows[0]);
  } catch (error: any) {
    console.error("🚨 ERROR PUT NEWS:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID tidak ditemukan' }, { status: 400 });

    await pool.query('DELETE FROM articles WHERE id = $1', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}