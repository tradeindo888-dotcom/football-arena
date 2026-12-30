import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function CommunityPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from('user_profiles').select('*').eq('id', user.id).maybeSingle()
    : { data: null };

  return (
    <div className="space-y-6">
      <h1 className="section-title">Community</h1>

      {user ? (
        <div className="card">
          <p className="text-xs uppercase text-gold-400">Profil Suporter</p>
          <p className="mt-1 text-xl font-bold text-white">{profile?.username ?? user.email}</p>
          <p className="text-sm text-gray-400">
            Klub favorit: {profile?.favorite_club ?? '-'} · Bergabung:{' '}
            {new Date(user.created_at).toLocaleDateString('id-ID')}
          </p>
        </div>
      ) : (
        <div className="card">
          <p className="mb-2 text-sm text-gray-300">
            Buat akun untuk membuat profil suporter, menulis komentar, dan mengumpulkan poin prediksi.
          </p>
          <div className="flex gap-2">
            <Link href="/register" className="btn-primary">Daftar</Link>
            <Link href="/login" className="btn-ghost">Login</Link>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/news" className="card hover:border-gold-500">
          <p className="font-bold text-gold-400">Baca Berita</p>
          <p className="text-sm text-gray-400">Info terbaru dari dunia sepak bola.</p>
        </Link>
        <Link href="/voting" className="card hover:border-gold-500">
          <p className="font-bold text-gold-400">Ikut Voting</p>
          <p className="text-sm text-gray-400">Suarakan pendapatmu tanpa login.</p>
        </Link>
        <Link href="/debate" className="card hover:border-gold-500">
          <p className="font-bold text-gold-400">Masuk Debat</p>
          <p className="text-sm text-gray-400">Pilih sisi dan beradu argumen.</p>
        </Link>
      </div>
    </div>
  );
}