import Link from 'next/link';
import { pool } from '@/lib/db';
import NewsCarousel from '@/components/NewsCarousel';
import VoteCard from '@/components/VoteCard';
import DebateCard from '@/components/DebateCard';
import SupporterHomeCard from '@/components/SupporterHomeCard';
import HeroTicker from '@/components/HeroTicker'; // Import komponen Ticker
import { getTransfers } from '@/lib/transfers';

export const dynamic = 'force-dynamic';

// 1. Ambil Berita Terbaru dari PostgreSQL
async function getLatestNews() {
  try {
    const res = await pool.query('SELECT * FROM articles ORDER BY created_at DESC LIMIT 10');
    return res.rows;
  } catch (error) {
    console.error("Gagal ambil berita:", error);
    return [];
  }
}

// 2. Ambil Voting dari PostgreSQL (Beserta Hitungan Suara)
async function getPolls() {
  try {
    const res = await pool.query(`
      SELECT p.id, p.question, p.slug, p.is_active, 
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', o.id, 
                   'label', o.label, 
                   'photo_url', o.photo_url,
                   'vote_count', (SELECT COUNT(*) FROM poll_votes v WHERE v.option_id = o.id)
                 ) ORDER BY o.position
               ) FILTER (WHERE o.id IS NOT NULL), 
               '[]'
             ) as options
      FROM polls p
      LEFT JOIN poll_options o ON p.id = o.poll_id
      WHERE p.is_active = true
      GROUP BY p.id
      ORDER BY p.created_at DESC
      LIMIT 2
    `);

    return res.rows.map((poll: any) => ({
      id: poll.id,
      question: poll.question,
      options: poll.options,
      votes: poll.options.reduce((acc: any, opt: any) => {
        acc[opt.id] = parseInt(opt.vote_count, 10);
        return acc;
      }, {})
    }));
  } catch (error) {
    console.error("Gagal ambil voting:", error);
    return [];
  }
}

// 3. Ambil Debat dari PostgreSQL (Beserta Hitungan Suara)
async function getDebates() {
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
      WHERE d.is_active = true
      GROUP BY d.id
      ORDER BY d.created_at DESC
      LIMIT 2
    `);
    return res.rows;
  } catch (error) {
    console.error("Gagal ambil debat:", error);
    return [];
  }
}

// 4. Ambil 3 Supporter Terbaru (Yang sudah approved) + Foto Profil
async function getSupporters() {
  try {
    const res = await pool.query(`
      SELECT 
        s.id, 
        COALESCE(u.username, s.display_name, 'Anonymous') as display_name, 
        s.message, 
        s.created_at, 
        u.profile_pic
      FROM supporter_messages s
      LEFT JOIN users u ON s.user_id = u.id OR (s.user_id IS NULL AND s.display_name = u.username)
      WHERE s.status = 'approved' 
      ORDER BY s.created_at DESC 
      LIMIT 3
    `);
    return res.rows;
  } catch (error) {
    console.error("Gagal ambil supporter:", error);
    return [];
  }
}

export default async function HomePage() {
  // Mengambil semua data secara bersamaan
  const [latestNews, polls, debates, supporters, transferData] = await Promise.all([
    getLatestNews(),
    getPolls(),
    getDebates(),
    getSupporters(),
    getTransfers(30, 'terbaru')
  ]);
  
  // 5 transfer terbaru
  const transfers = transferData.transfers.slice(0, 5);

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <div className="relative">
        <a
          href="/qris.jpg"
          target="_blank"
          rel="noreferrer"
          title="Scan QRIS untuk mendukung Football Arena"
          className="absolute left-1 -top-6 z-20 block h-24 w-24 rounded-xl bg-white p-2 shadow-2xl md:-top-12 md:h-40 md:w-40"
        >
          <img src="/qris.jpg" alt="QRIS dukungan Football Arena" className="h-full w-full object-contain [image-rendering:pixelated]" />
        </a>

      <section className="relative overflow-hidden rounded-3xl border border-white/10 shadow-2xl">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('https://upload.wikimedia.org/wikipedia/commons/d/dc/Allianz_Arena_%28Bayern_Munich%29.jpg?utm_source=id.wikipedia.org&utm_campaign=index&utm_content=original')" }} />
        <div className="absolute inset-0 bg-gradient-to-r from-pitch-950 via-pitch-950/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-pitch-950 via-transparent to-transparent" />
        
        <div className="relative z-10 px-8 py-20 md:px-16 md:py-32 max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold-500/30 bg-gold-500/10 px-4 py-1.5 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-gold-500 animate-pulse" />
            <p className="text-xs font-bold uppercase tracking-widest text-gold-400">The Home of Football Fans</p>
          </div>
          
          {/* Judul Elegan (Opsi 2) */}
                    <h1 className="text-4xl font-black leading-tight text-white md:text-6xl text-balance">
            <span className="drop-shadow-[0_0_20px_rgba(255,255,255,0.6)]">
              Informasi. Opini.
            </span>
            <br/>
            <span 
              className="bg-gradient-to-r from-gold-300 via-gold-500 to-gold-300 bg-clip-text text-transparent"
              style={{ filter: 'drop-shadow(0 0 15px rgba(234,179,8,0.8)) drop-shadow(0 0 30px rgba(234,179,8,0.4))' }}
            >
              Diskusi. Satu Arena.
            </span>
          </h1>
          
          {/* Komponen Live Ticker (Mengambil data berita/voting/debat paling baru) */}
          <div className="mt-6">
            <HeroTicker 
              latestNews={latestNews[0]} 
              latestPoll={polls[0]} 
              latestDebate={debates[0]} 
            />
          </div>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/news" className="btn-primary px-8 py-3 text-base">Baca Berita</Link>
            <Link href="/voting" className="btn-ghost px-8 py-3 text-base backdrop-blur-md">Ikut Voting</Link>
          </div>
        </div>
      </section>
      </div>

      {/* Berita Terbaru (CAROUSEL) */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="section-title mb-0">Berita Terbaru</h2>
          <Link href="/news" className="text-sm font-bold text-gold-400 hover:text-white transition-colors">Lihat semua →</Link>
        </div>
        <NewsCarousel articles={latestNews} />
      </section>

      {/* Voting Arena */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="section-title mb-0">Voting Arena</h2>
          <Link href="/voting" className="text-sm font-bold text-gold-400 hover:text-white transition-colors">Semua voting →</Link>
        </div>
        
        {polls.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2">
            {polls.map((p: any) => (
              <VoteCard key={p.id} poll={p} />
            ))}
          </div>
        ) : (
          <div className="card text-center py-12 border-dashed border-white/10">
            <p className="text-gray-400">Belum ada voting aktif saat ini.</p>
          </div>
        )}
      </section>

      {/* Debate Arena */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="section-title mb-0">Debate Arena</h2>
          <Link href="/debate" className="text-sm font-bold text-gold-400 hover:text-white transition-colors">Semua debat →</Link>
        </div>
        
        {debates.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2">
            {debates.map((d: any) => (
              <DebateCard 
                key={d.id} 
                slug={d.slug} 
                topic={d.topic} 
                description={d.description} 
                sides={d.sides} 
              />
            ))}
          </div>
        ) : (
          <div className="card text-center py-12 border-dashed border-white/10">
            <p className="text-gray-400">Belum ada topik debat aktif saat ini.</p>
          </div>
        )}
      </section>

      {/* Transfer */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="section-title mb-0">Transfer Terbaru</h2>
          <Link href="/Transfer" className="text-sm font-bold text-gold-400 hover:text-white transition-colors">Semua transfer →</Link>
        </div>

        {transfers.length > 0 ? (
          <ul className="space-y-3">
            {transfers.map((t) => (
              <li key={t.id} className="card flex flex-wrap items-center justify-between gap-3">
                <p className="font-bold text-white">{t.player}</p>
                <p className="text-sm text-gray-400">
                  {t.from} <span className="text-gold-500">→</span> <span className="text-white">{t.to}</span>
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="card text-center py-12 border-dashed border-white/10">
            <p className="text-gray-400">Belum ada data transfer.</p>
          </div>
        )}
      </section>

      {/* Hall of Supporters (VIP WALL) */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="section-title mb-0">Hall of Supporters</h2>
            <p className="text-sm text-gray-400 mt-1">Every Support Makes a Difference.</p>
          </div>
          <Link href="/supporters" className="text-sm font-bold text-gold-400 hover:text-white transition-colors flex items-center gap-1">
            Lihat Cincin 3D <span className="text-lg leading-none">→</span>
          </Link>
        </div>
        
        {supporters.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-3">
            {supporters.map((s: any) => (
              <SupporterHomeCard 
                key={s.id} 
                name={s.display_name || 'Anonymous'} 
                message={s.message} 
                profile_pic={s.profile_pic} 
              />
            ))}
          </div>
        ) : (
          <div className="card text-center py-8 border-dashed border-white/10">
            <p className="text-gray-400">
              Belum ada pendukung. Jadilah yang pertama di <Link href="/supporters" className="text-gold-400 font-bold underline">Hall of Supporters</Link>!
            </p>
          </div>
        )}
      </section>
    </div>
  );
}