import { pool } from '@/lib/db';
import DebateCard from '@/components/DebateCard';

export const dynamic = 'force-dynamic';

// Fungsi mengambil semua debat aktif dari PostgreSQL beserta fotonya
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
    `);
    return res.rows;
  } catch (error) {
    console.error("Gagal ambil debat:", error);
    return [];
  }
}

export default async function DebatePage() {
  const debates = await getDebates();

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-10 text-center md:text-left">
        <h1 className="text-4xl font-black text-white tracking-tight mb-3">Debate Arena</h1>
        <p className="text-gray-400 text-lg">Pilih sisi tanpa login. Menulis komentar memerlukan akun.</p>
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
          <p className="text-gray-400">Belum ada topik debat saat ini.</p>
        </div>
      )}
    </div>
  );
}