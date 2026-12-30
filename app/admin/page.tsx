import { createAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

async function count(table: string) {
  const admin = createAdminClient();
  const { count } = await admin.from(table).select('*', { count: 'exact', head: true });
  return count ?? 0;
}

export default async function AdminDashboard() {
  const [articles, votes, debates, supporters, users] = await Promise.all([
    count('articles'),
    count('poll_votes'),
    count('debates'),
    count('supporter_messages'),
    count('user_profiles')
  ]);

  const stats = [
    { label: 'Artikel', value: articles },
    { label: 'Total Suara Voting', value: votes },
    { label: 'Topik Debat', value: debates },
    { label: 'Pesan Supporter', value: supporters },
    { label: 'Pengguna Terdaftar', value: users }
  ];

  return (
    <div>
      <h1 className="section-title">Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-3">
        {stats.map(s => (
          <div key={s.label} className="card">
            <p className="text-sm text-gray-400">{s.label}</p>
            <p className="text-3xl font-black text-gold-400">{s.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}