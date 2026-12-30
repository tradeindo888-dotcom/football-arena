'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';

export default function ChangePasswordPage() {
  const router = useRouter();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [success, setSuccess] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    
    if (newPassword !== confirmPassword) {
      return setErr('Konfirmasi password baru tidak cocok!');
    }

    setBusy(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPassword, newPassword })
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => router.push('/'), 2000); // Kembali ke home setelah 2 detik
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
    <div className="mx-auto max-w-md mt-12">
      <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-gold-400 hover:text-white transition-colors">
        <ArrowLeft size={16} /> Kembali ke Home
      </Link>

      <div className="card p-8 space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gold-500/20 text-gold-400">
            <KeyRound size={32} />
          </div>
          <h1 className="text-2xl font-black text-white">Ganti Password</h1>
          <p className="text-sm text-gray-400 mt-2">Pastikan password baru Anda mudah diingat namun sulit ditebak.</p>
        </div>

        {err && <p className="text-sm text-red-400 bg-red-400/10 p-3 rounded-lg border border-red-400/20 text-center">{err}</p>}
        
        {success ? (
          <div className="text-center p-6 border border-green-500/30 bg-green-500/10 rounded-xl animate-in zoom-in">
            <CheckCircle2 size={48} className="text-green-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white mb-1">Password Berhasil Diubah!</h3>
            <p className="text-sm text-gray-400">Mengalihkan ke halaman utama...</p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Password Lama</label>
              <input
                required
                type="password"
                className="w-full rounded-xl border border-pitch-700 bg-pitch-950 p-4 text-sm text-white focus:border-gold-500 focus:outline-none transition-all"
                placeholder="Masukkan password saat ini"
                value={oldPassword} onChange={e => setOldPassword(e.target.value)}
              />
            </div>
            
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Password Baru</label>
              <input
                required
                type="password"
                minLength={6}
                className="w-full rounded-xl border border-pitch-700 bg-pitch-950 p-4 text-sm text-white focus:border-gold-500 focus:outline-none transition-all"
                placeholder="Minimal 6 karakter"
                value={newPassword} onChange={e => setNewPassword(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs text-gray-400 mb-1 block">Konfirmasi Password Baru</label>
              <input
                required
                type="password"
                minLength={6}
                className="w-full rounded-xl border border-pitch-700 bg-pitch-950 p-4 text-sm text-white focus:border-gold-500 focus:outline-none transition-all"
                placeholder="Ketik ulang password baru"
                value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
              />
            </div>

            <button type="submit" disabled={busy} className="btn-primary w-full py-4 mt-2">
              {busy ? 'Menyimpan...' : 'Simpan Password Baru'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}