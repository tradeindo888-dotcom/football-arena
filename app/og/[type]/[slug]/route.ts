import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export const dynamic = 'force-dynamic';

// Gambar pratinjau tautan. Facebook tidak bisa membaca gambar base64 langsung.
const QUERIES: Record<string, string> = {
  news: 'SELECT cover_image AS image FROM articles WHERE slug = $1',
  voting: `SELECT o.photo_url AS image FROM polls p JOIN poll_options o ON o.poll_id = p.id
           WHERE p.slug = $1 AND o.photo_url <> '' ORDER BY o.position LIMIT 1`,
  debate: `SELECT o.photo_url AS image FROM debates d JOIN debate_options o ON o.debate_id = d.id
           WHERE d.slug = $1 AND o.photo_url <> '' ORDER BY o.position LIMIT 1`,
};

const FALLBACK = 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?q=80&w=1200&auto=format&fit=crop';

export async function GET(_req: Request, { params }: { params: { type: string; slug: string } }) {
  const sql = QUERIES[params.type];
  if (!sql) return new NextResponse('Not found', { status: 404 });

  const res = await pool.query(sql, [params.slug]);
  const image: string = res.rows[0]?.image ?? '';

  const data = image.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([\s\S]+)$/);
  if (data) {
    return new NextResponse(new Uint8Array(Buffer.from(data[2], 'base64')), {
      headers: { 'Content-Type': data[1], 'Cache-Control': 'public, max-age=3600' },
    });
  }
  return NextResponse.redirect(image.startsWith('https://') ? image : FALLBACK);
}
