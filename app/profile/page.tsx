'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { UserCircle, Camera, Save, ShieldAlert, KeyRound, MessageSquare, Vote, Swords, Calendar } from 'lucide-react';
import { formatDateTime } from '@/lib/utils';
import SearchableSelect from '@/components/SearchableSelect'; // Import komponen pencarian klub

export default function ProfilePage() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Form State
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [favoriteClub, setFavoriteClub] = useState('');
  const [favoriteClubLogo, setFavoriteClubLogo] = useState('');
  const [profilePic, setProfilePic] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    fetch('/api/profile')
      .then(res => res.json())
      .then(d => {
        if (d.error) router.push('/login');
        else {
          setData(d);
          setUsername(d.user.username);
          setBio(d.user.bio || '');
          setFavoriteClub(d.user.favorite_club || '');
          setFavoriteClubLogo(d.user.favorite_club_logo || '');
          setProfilePic(d.user.profile_pic || '');
        }
        setLoading(false);
      });
  }, [router]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setProfilePic(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  async function saveProfile() {
    setSaving(true);
    setMsg({ type: '', text: '' });
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        username, 
        bio, 
        favorite_club: favoriteClub, 
        favorite_club_logo: favoriteClubLogo, 
        profile_pic: profilePic 
      })
    });
    const result = await res.json();
    setSaving(false);

    if (res.ok) {
      setMsg({ type: 'success', text: 'Profil berhasil diperbarui!' });
      router.refresh(); // Refresh data di header
    } else {
      setMsg({ type: 'error', text: result.error });
    }
  }

  async function logoutAll() {
    if (!confirm('Yakin ingin logout dari SEMUA perangkat? Anda harus login ulang.')) return;
    await fetch('/api/auth/logout-all', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  if (loading) return <div className="text-center py-20 text-gray-400 animate-pulse">Memuat profil...</div>;

  return (
    <div className="max-w-5xl mx-auto py-8">
      <div className="grid md:grid-cols-[300px_1fr] gap-8">
        
        {/* KOLOM KIRI: Kartu Profil & Statistik */}
        <div className="space-y-6">
          <div className="card text-center flex flex-col items-center p-8 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-r from-gold-500/20 to-pitch-800" />
            
            <label className="relative cursor-pointer group mt-4">
              <div className="w-28 h-28 rounded-full border-4 border-pitch-950 bg-pitch-800 flex items-center justify-center overflow-hidden shadow-2xl">
                {profilePic ? (
                  <img src={profilePic} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <UserCircle size={60} className="text-gray-500" />
                )}
              </div>
              <div className="absolute bottom-0 right-0 bg-gold-500 text-pitch-950 p-2 rounded-full shadow-lg group-hover:scale-110 transition-transform">
                <Camera size={16} />
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
            </label>

            <h1 className="text-2xl font-black text-white mt-4">{username}</h1>
            <p className="text-sm text-gray-400 flex items-center gap-1 mt-1">
              <Calendar size={14} /> Bergabung {new Date(data.user.created_at).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
            </p>
            
            {bio && (
              <p className="text-sm text-gray-300 mt-3 italic text-center px-2">"{bio}"</p>
            )}

            {/* LOGO KLUB DITAMPILKAN DI SINI */}
            {favoriteClub && (
              <div className="mt-4 flex items-center gap-2 px-4 py-1.5 bg-gold-500/10 border border-gold-500/30 rounded-full text-sm font-bold text-gold-400 shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                {favoriteClubLogo ? (
                  <img src={favoriteClubLogo} alt={favoriteClub} className="w-6 h-6 object-contain" />
                ) : (
                  <span>⚽</span>
                )}
                {favoriteClub}
              </div>
            )}
          </div>

          {/* Statistik */}
          <div className="card space-y-4">
            <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Statistik Aktivitas</h2>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-gray-300"><MessageSquare size={18} className="text-gold-500"/> Total Komentar</div>
              <span className="font-black text-white text-lg">{data.stats.comments}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-gray-300"><Vote size={18} className="text-gold-500"/> Total Voting</div>
              <span className="font-black text-white text-lg">{data.stats.polls}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-gray-300"><Swords size={18} className="text-gold-500"/> Sisi Debat</div>
              <span className="font-black text-white text-lg">{data.stats.debates}</span>
            </div>
          </div>

          {/* Keamanan */}
          <div className="card space-y-3">
            <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Keamanan</h2>
            <Link href="/change-password" className="flex items-center gap-3 text-sm text-gray-300 hover:text-gold-400 transition-colors">
              <KeyRound size={16} /> Ganti Password
            </Link>
            <button onClick={logoutAll} className="flex items-center gap-3 text-sm text-red-400 hover:text-red-300 transition-colors w-full text-left">
              <ShieldAlert size={16} /> Logout Semua Perangkat
            </button>
          </div>
        </div>

        {/* KOLOM KANAN: Edit Profil & Riwayat */}
        <div className="space-y-8">
          {/* Form Edit */}
          <div className="card border-gold-500/20">
            <h2 className="text-xl font-bold text-white mb-4">Edit Profil</h2>
            
            {msg.text && (
              <div className={`p-3 rounded-lg text-sm font-bold mb-4 ${msg.type === 'success' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                {msg.text}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Username</label>
                <input className="w-full rounded-xl border border-pitch-700 bg-pitch-950 p-3 text-sm text-white focus:border-gold-500 outline-none" value={username} onChange={e => setUsername(e.target.value)} />
              </div>
              
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Bio Singkat</label>
                <textarea className="w-full rounded-xl border border-pitch-700 bg-pitch-950 p-3 text-sm text-white focus:border-gold-500 outline-none" rows={3} placeholder="Ceritakan sedikit tentang dirimu..." value={bio} onChange={e => setBio(e.target.value)} maxLength={150} />
              </div>

              {/* PENCARIAN KLUB DUNIA */}
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Klub Favorit</label>
                <SearchableSelect
                  value={favoriteClub}
                  onChange={(team) => {
                    if (team) {
                      setFavoriteClub(team.strTeam);
                      setFavoriteClubLogo(team.strTeamBadge);
                    } else {
                      setFavoriteClub('');
                      setFavoriteClubLogo('');
                    }
                  }}
                  placeholder="Ketik nama klub (misal: Real Madrid)..."
                />
              </div>

              <button onClick={saveProfile} disabled={saving} className="btn-primary w-full mt-2 flex justify-center items-center gap-2">
                {saving ? 'Menyimpan...' : <><Save size={18} /> Simpan Perubahan</>}
              </button>
            </div>
          </div>

          {/* Riwayat Komentar */}
          <div>
            <h2 className="text-xl font-bold text-white mb-4">Riwayat Komentar Terakhir</h2>
            <div className="space-y-4">
              {data.commentHistory.map((c: any) => (
                <div key={c.id} className="card bg-pitch-900/40">
                  <div className="flex items-center justify-between mb-2">
                    <Link href={`/debate/${c.slug}`} className="text-xs font-bold text-gold-400 hover:underline">Debat: {c.topic}</Link>
                    <p className="text-xs text-gray-500">{formatDateTime(c.created_at)}</p>
                  </div>
                  <p className="text-sm text-gray-300 italic">"{c.body}"</p>
                </div>
              ))}
              {data.commentHistory.length === 0 && (
                <p className="text-gray-500 text-sm">Belum ada riwayat komentar.</p>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}