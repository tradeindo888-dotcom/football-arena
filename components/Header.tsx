'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Menu, X, Trophy, LogOut, UserCircle } from 'lucide-react';

const nav = [
  { href: '/', label: 'Home' },
  { href: '/news', label: 'News' },
  { href: '/Transfer', label: 'Transfer' },
  { href: '/voting', label: 'Voting' },
  { href: '/debate', label: 'Debate' },
  { href: '/prediction', label: 'Matches' },
  { href: '/supporters', label: 'Supporters' }
];

export default function Header() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<any>(null);

  // Cek status login setiap kali halaman dimuat
  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => setUser(data.user))
      .catch(() => setUser(null));
  }, []);

  async function handleLogout() {
    if (!confirm('Yakin ingin logout?')) return;
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/');
    router.refresh();
  }
  
  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/5 bg-pitch-950/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-white transition-opacity hover:opacity-80">
          <Trophy className="text-gold-500" size={24} />
          <span className="text-xl font-black tracking-tighter">
            FOOTBALL<span className="text-gold-500">ARENA</span>
          </span>
        </Link>
        
        <nav className="hidden lg:flex items-center gap-1">
          {nav.map(n => (
            <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 text-sm font-bold text-gray-300 transition-all hover:bg-gold-500/10 hover:text-gold-400">
              {n.label}
            </Link>
          ))}
          {user?.isAdmin && (
            <Link href="/admin" className="ml-2 rounded-lg border border-gold-500/50 px-3 py-2 text-sm font-bold text-gold-400 hover:bg-gold-500 hover:text-black">
              Admin
            </Link>
          )}
        </nav>

        {/* Bagian Kanan: Login / Profil */}
        <div className="hidden lg:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-4 bg-pitch-900 border border-white/5 rounded-full pl-2 pr-4 py-1">
              <Link href="/profile" title="Profil Saya" className="flex items-center gap-3 group">
                {user.profile_pic ? (
                  <img src={user.profile_pic} alt="Profile" className="w-8 h-8 rounded-full object-cover border border-gold-500" />
                ) : (
                  <UserCircle className="w-8 h-8 text-gold-500" />
                )}
                <div className="flex flex-col">
                  <span className="text-xs text-gray-400 leading-none mb-1">Halo,</span>
                  <span className="text-sm font-bold text-white leading-none group-hover:text-gold-400 transition-colors">{user.username}</span>
                </div>
              </Link>
              <div className="w-px h-6 bg-white/10 mx-1"></div>
              <button onClick={handleLogout} className="text-gray-400 hover:text-red-400 transition-colors" title="Logout">
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <>
              <Link href="/login" className="btn-ghost text-sm">Login</Link>
              <Link href="/register" className="btn-primary text-sm">Join Arena</Link>
            </>
          )}
        </div>

        <button className="lg:hidden text-gray-300" onClick={() => setOpen(!open)}>
          {open ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      {/* Menu Mobile */}
      {open && (
        <div className="lg:hidden absolute top-full left-0 w-full border-b border-white/5 bg-pitch-950 px-4 py-4 shadow-2xl">
          
          {user && (
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-white/10">
              {user.profile_pic ? (
                <img src={user.profile_pic} alt="Profile" className="w-10 h-10 rounded-full object-cover border border-gold-500" />
              ) : (
                <UserCircle className="w-10 h-10 text-gold-500" />
              )}
              <div>
                <p className="text-sm font-bold text-white">{user.username}</p>
                <Link href="/change-password" className="text-xs text-gold-400">Ganti Password</Link>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            {nav.map(n => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-lg px-4 py-3 text-sm font-bold text-gray-200 hover:bg-gold-400 hover:text-black transition-all">
                {n.label}
              </Link>
            ))}
            {user?.isAdmin && (
              <Link href="/admin" onClick={() => setOpen(false)} className="rounded-lg border border-gold-500/50 px-4 py-3 text-sm font-bold text-gold-400">
                Dashboard Admin
              </Link>
            )}
            <hr className="border-white/5 my-2" />
            {user ? (
              <button onClick={handleLogout} className="btn border border-red-500/30 text-red-400 w-full py-3 hover:bg-red-500 hover:text-white transition-colors">
                Logout
              </button>
            ) : (
              <>
                <Link href="/login" className="btn-ghost w-full py-3">Login</Link>
                <Link href="/register" className="btn-primary w-full py-3">Join Arena</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}