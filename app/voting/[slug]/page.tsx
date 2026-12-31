import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { pool } from '@/lib/db';
import VoteCard from '@/components/VoteCard';
import ShareButtons from '@/components/ShareButtons';
import { pollTeaser, shareMetadata } from '@/lib/share';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const res = await pool.query(
    `SELECT p.question, ARRAY(SELECT o.label FROM poll_options o WHERE o.poll_id = p.id ORDER BY o.position) AS labels
     FROM polls p WHERE p.slug = $1 AND p.is_active = true`,
    [params.slug]
  );
  if (!res.rows[0]) return {};
  return shareMetadata('voting', params.slug, res.rows[0].question, pollTeaser(res.rows[0].labels));
}

export default async function PollPage({ params }: { params: { slug: string } }) {
  const poll = (await pool.query('SELECT id, question FROM polls WHERE slug = $1 AND is_active = true', [params.slug])).rows[0];
  if (!poll) return notFound();

  const options = (await pool.query(
    `SELECT o.id, o.label, o.photo_url,
            (SELECT COUNT(*) FROM poll_votes v WHERE v.option_id = o.id)::int AS vote_count
     FROM poll_options o WHERE o.poll_id = $1 ORDER BY o.position`,
    [poll.id]
  )).rows;

  return (
    <div className="mx-auto max-w-xl">
      <Link href="/voting" className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-gold-400 hover:text-white">
        <ArrowLeft size={16} /> Lihat Semua Voting
      </Link>
      <VoteCard
        poll={{
          id: poll.id,
          question: poll.question,
          options,
          votes: Object.fromEntries(options.map((o: any) => [o.id, o.vote_count])),
        }}
      />
      <ShareButtons path={`/voting/${params.slug}`} title={poll.question} text={pollTeaser(options.map((o: any) => o.label))} />
    </div>
  );
}
