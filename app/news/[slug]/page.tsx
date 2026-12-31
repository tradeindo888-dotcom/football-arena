import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Calendar, Tag, User } from 'lucide-react';
import { pool } from '@/lib/db';
import type { Metadata } from 'next';
import ShareButtons from '@/components/ShareButtons';
import { shareMetadata, teaser } from '@/lib/share';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const res = await pool.query('SELECT title, excerpt, content FROM articles WHERE slug = $1', [params.slug]);
  const a = res.rows[0];
  if (!a) return {};

  return shareMetadata('news', params.slug, a.title, newsTeaser(a));
}

// Sebagian isi berita untuk pratinjau dan pesan yang dibagikan
function newsTeaser(a: { excerpt?: string; content: string }) {
  let text = a.excerpt;
  if (!text) {
    try {
      const first = JSON.parse(a.content)[0];
      text = first.lead || first.paragraph;
    } catch {
      text = a.content;
    }
  }
  return teaser(text, 200);
}

export default async function ArticleDetailPage({ params }: { params: { slug: string } }) {
  const res = await pool.query('SELECT * FROM articles WHERE slug = $1', [params.slug]);
  const article = res.rows[0];

  if (!article) return notFound();

  // Parse JSON content (Sections)
  let sections: any[] = [];
  try {
    sections = JSON.parse(article.content);
    // Validasi format array of sections
    if (!Array.isArray(sections) || sections.length === 0 || !sections[0].hasOwnProperty('paragraph')) {
      throw new Error();
    }
  } catch (e) {
    // Fallback jika data lama bukan JSON Section (hanya string biasa)
    sections = [{ paragraph: article.content }]; 
  }

  return (
    <article className="mx-auto max-w-3xl py-8">
      <Link href="/news" className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-gold-400 hover:text-white transition-colors">
        <ArrowLeft size={16} /> Kembali ke Berita
      </Link>

      {/* HEADER BERITA */}
      <header className="mb-8">
        <div className="mb-4 flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-wider text-gray-400">
          <span className="flex items-center gap-1 text-gold-500 bg-gold-500/10 px-2 py-1 rounded border border-gold-500/20">
            <Tag size={12} /> {article.category}
          </span>
          <span className="flex items-center gap-1"><Calendar size={12} /> {new Date(article.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          <span className="flex items-center gap-1"><User size={12} /> {article.author_name || 'Redaksi'}</span>
        </div>
        
        <h1 className="text-3xl font-black leading-tight text-white md:text-5xl text-balance">
          {article.title}
        </h1>
        <ShareButtons path={`/news/${article.slug}`} title={article.title} text={newsTeaser(article)} />
      </header>

      {/* FOTO UTAMA & CAPTION COVER */}
      {article.cover_image && (
        <figure className="mb-10">
          <div className="overflow-hidden rounded-2xl border border-white/10 shadow-2xl relative">
            <img src={article.cover_image} alt={article.title} className="w-full object-cover max-h-[500px]" />
          </div>
          {article.image_caption && (
            <figcaption className="mt-3 text-xs md:text-sm text-gray-400 italic text-left px-4 leading-relaxed">
              {article.image_caption}
            </figcaption>
          )}
        </figure>
      )}

      {/* ISI BERITA (RENDER PER BAGIAN) */}
      <div className="space-y-12">
        {sections.map((sec, i) => (
          <section key={i}>
            {/* FOTO BAGIAN & CAPTION */}
            {sec.image && (
              <figure className="mb-6">
                <div className="overflow-hidden rounded-xl border border-white/10 shadow-lg relative">
                  <img src={sec.image} alt={`Gambar Bagian ${i + 1}`} className="w-full object-cover max-h-[400px]" />
                </div>
                {sec.caption && (
                  <figcaption className="mt-2 text-xs md:text-sm text-gray-400 italic text-left px-4">
                    {sec.caption}
                  </figcaption>
                )}
              </figure>
            )}

            {/* LEAD PARAGRAPH (TEBAL & GARIS EMAS) */}
            {sec.lead && (
              <p className="text-lg md:text-xl font-bold text-gray-200 leading-relaxed mb-6 border-l-4 border-gold-500 pl-4">
                {sec.lead}
              </p>
            )}

            {/* PARAGRAF BIASA */}
            {sec.paragraph && (
              <p className="text-gray-300 leading-relaxed text-lg whitespace-pre-line">
                {sec.paragraph}
              </p>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}