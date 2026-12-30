'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { UserPlus, Camera } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profilePic, setProfilePic] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setProfilePic(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password, profilePic })
      });

      const data = await res.json();

      if (res.ok) {
        alert('Pendaftaran berhasil! Silakan login.');
        router.push('/login');
      } else {
        setErr(data.error);
      }
    } catch (error) {
      setErr('Terjadi kesalahan jaringan');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-5 mt-12 card p-8">
      <div className="text-center mb-6">
        <h1 className="text-3xl font-black text-white mb-2">Join Arena</h1>
        <p className="text-sm text-gray-400">Buat akun untuk bisa berkomentar dan berpartisipasi dalam debat.</p>
      </div>

      {err && <p className="text-sm text-red-400 bg-red-400/10 p-3 rounded-lg border border-red-400/20 text-center">{err}</p>}
      
      <form onSubmit={submit} className="space-y-4 flex flex-col items-center">
        
        {/* Upload Foto Profil */}
        <label className="cursor-pointer relative group">
          <div className="w-24 h-24 rounded-full border-2 border-dashed border-pitch-600 bg-pitch-800 flex items-center justify-center overflow-hidden group-hover:border-gold-500 transition-colors">
            {profilePic ? (
              <img src={profilePic} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <Camera size={32} className="text-gray-400 group-hover:text-gold-400 transition-colors" />
            )}
          </div>
          <div className="absolute -bottom-2 -right-2 bg-gold-500 text-pitch-950 p-1.5 rounded-full shadow-lg">
            <UserPlus size={14} />
          </div>
          <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
        </label>
        <p className="text-xs text-gray-500 mb-2">Upload Foto Profil (Opsional)</p>

        <div className="w-full space-y-4">
          <input
            required
            className="w-full rounded-xl border border-pitch-700 bg-pitch-950 p-4 text-sm text-white focus:border-gold-500 focus:outline-none transition-all"
            placeholder="Username" value={username} onChange={e => setUsername(e.target.value)}
          />
          <input
            required
            className="w-full rounded-xl border border-pitch-700 bg-pitch-950 p-4 text-sm text-white focus:border-gold-500 focus:outline-none transition-all"
            placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} type="email"
          />
          <input
            required
            className="w-full rounded-xl border border-pitch-700 bg-pitch-950 p-4 text-sm text-white focus:border-gold-500 focus:outline-none transition-all"
            placeholder="Password (min 6 karakter)" value={password} onChange={e => setPassword(e.target.value)} type="password" minLength={6}
          />
        </div>
        
        <button type="submit" disabled={busy} className="btn-primary w-full py-4 text-lg mt-2 flex items-center justify-center gap-2">
          {busy ? 'Memproses...' : <><UserPlus size={20} /> Daftar Sekarang</>}
        </button>
      </form>
      
      <p className="text-sm text-gray-400 text-center pt-4 border-t border-white/5">
        Sudah punya akun? <Link href="/login" className="text-gold-400 font-bold hover:underline">Login</Link>
      </p>
    </div>
  );
}