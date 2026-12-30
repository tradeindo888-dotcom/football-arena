'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LogIn } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (res.ok) {
        // Redirect ke homepage dan refresh agar status login terupdate
        router.push('/');
        router.refresh();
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
        <h1 className="text-3xl font-black text-white mb-2">Welcome Back</h1>
        <p className="text-sm text-gray-400">Login untuk melanjutkan diskusi di Football Arena.</p>
      </div>

      {err && <p className="text-sm text-red-400 bg-red-400/10 p-3 rounded-lg border border-red-400/20 text-center">{err}</p>}
      
      <form onSubmit={submit} className="space-y-4">
        <input
          required
          className="w-full rounded-xl border border-pitch-700 bg-pitch-950 p-4 text-sm text-white focus:border-gold-500 focus:outline-none transition-all"
          placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} type="email"
        />
        <input
          required
          className="w-full rounded-xl border border-pitch-700 bg-pitch-950 p-4 text-sm text-white focus:border-gold-500 focus:outline-none transition-all"
          placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} type="password"
        />
        
        <button type="submit" disabled={busy} className="btn-primary w-full py-4 text-lg mt-2 flex items-center justify-center gap-2">
          {busy ? 'Memproses...' : <><LogIn size={20} /> Login</>}
        </button>
      </form>
      
      <p className="text-sm text-gray-400 text-center pt-4 border-t border-white/5">
        Belum punya akun? <Link href="/register" className="text-gold-400 font-bold hover:underline">Daftar</Link>
      </p>
    </div>
  );
}