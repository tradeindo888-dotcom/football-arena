import type { Metadata } from 'next';
import { pool } from '@/lib/db';
import ShareButtons from '@/components/ShareButtons';
import { shareMetadata, teaser } from '@/lib/share';

async function getDebate(slug: string) {
  const res = await pool.query('SELECT topic, description FROM debates WHERE slug = $1', [slug]);
  return res.rows[0];
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const d = await getDebate(params.slug);
  if (!d) return {};
  return shareMetadata('debate', params.slug, d.topic, teaser(d.description, 200) || 'Ikut debat di Football Arena.');
}

export default async function DebateLayout({ children, params }: { children: React.ReactNode; params: { slug: string } }) {
  const d = await getDebate(params.slug);
  return (
    <>
      {children}
      {d && (
        <div className="mx-auto max-w-4xl">
          <ShareButtons path={`/debate/${params.slug}`} title={d.topic} text={teaser(d.description, 200)} />
        </div>
      )}
    </>
  );
}
