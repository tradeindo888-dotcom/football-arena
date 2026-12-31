import VoteCard from '@/components/VoteCard';
import ShareButtons from '@/components/ShareButtons';
import { pollTeaser } from '@/lib/share';

export const dynamic = 'force-dynamic';

async function getPolls() {
  try {
    // Memanggil API lokal yang baru kita buat
    const res = await fetch(`http://localhost:${process.env.PORT || 3000}/api/voting`, { cache: 'no-store' });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export default async function VotingPage() {
  const polls = await getPolls();

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-10 text-center md:text-left">
        <h1 className="text-4xl font-black text-white tracking-tight mb-3">Voting Arena</h1>
        <p className="text-gray-400 text-lg">Ayo Ikutan Dalam Voting Dan Suarakan pendapatmu secara terbuka.</p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {(polls ?? []).map((p: any) => (
          <div key={p.id}>
          <VoteCard
            poll={{
              id: p.id,
              question: p.question,
              options: p.options,
              // Memetakan jumlah suara: { "id_pilihan": jumlah_suara }
              votes: p.options.reduce((acc: any, opt: any) => {
                acc[opt.id] = opt.vote_count;
                return acc;
              }, {})
            }}
          />
          <ShareButtons path={`/voting/${p.slug}`} title={p.question} text={pollTeaser(p.options.map((o: any) => o.label))} />
          </div>
        ))}
        {(!polls || polls.length === 0) && (
          <div className="col-span-2 card text-center py-12">
            <p className="text-gray-400">Belum ada topik voting saat ini.</p>
          </div>
        )}
      </div>
    </div>
  );
}