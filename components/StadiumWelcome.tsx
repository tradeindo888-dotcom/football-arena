'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function StadiumWelcome() {
  const [show, setShow] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      const seen = sessionStorage.getItem('fa_welcome_seen');
      if (!seen) setShow(true);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  async function handleWelcome() {
    setShow(false);
    sessionStorage.setItem('fa_welcome_seen', '1');
    try {
      await fetch('/api/attendance', { method: 'POST' });
    } catch {}
    router.push('/');
    router.refresh();
  }

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-700">
      
      {/* 1. BACKGROUND STADION */}
      <div 
        className="absolute inset-0 bg-cover bg-center"
        style={{ 
          backgroundImage: "url('https://images.unsplash.com/photo-1522778119026-d647f0596c20?q=80&w=2070&auto=format&fit=crop')",
        }}
      />
      
      {/* 2. OVERLAY GELAP TANPA BLUR */}
      <div className="absolute inset-0 bg-black/60" />
      
      {/* 3. KOTAK POP-UP DENGAN EFEK HOVER TERANGKAT & GLOW */}
      <div 
        className="group relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border-2 border-gold-500/50 bg-transparent p-10 md:p-14 text-center shadow-[0_0_40px_rgba(234,179,8,0.3)] animate-in zoom-in-95 duration-700 transition-all duration-300 ease-out hover:-translate-y-6 hover:border-gold-300 hover:shadow-[0_0_80px_rgba(250,204,21,0.8)] cursor-default"
      >
        
        {/* Efek Kilauan Emas di Tengah (Intensitas bertambah saat di-hover) */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,_var(--tw-gradient-stops))] from-gold-500/10 via-transparent to-transparent opacity-50 transition-opacity duration-300 group-hover:opacity-100 pointer-events-none" />

        {/* 4. JUDUL EFEK KACA 4D */}
        <h2 className="relative mb-6 text-4xl font-black tracking-tighter md:text-5xl mt-2">
          <span 
            className="block"
            style={{
              background: 'linear-gradient(180deg, #ffffff 0%, #a1a1aa 50%, #52525b 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              WebkitTextStroke: '1px rgba(255,255,255,0.2)',
              filter: 'drop-shadow(0px 15px 15px rgba(0,0,0,0.8))'
            }}
          >
            Welcome To
          </span>
          <span 
            className="block mt-2"
            style={{
              background: 'linear-gradient(180deg, #fef08a 0%, #eab308 50%, #854d0e 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              WebkitTextStroke: '1px rgba(234,179,8,0.4)',
              filter: 'drop-shadow(0px 15px 15px rgba(0,0,0,0.9))'
            }}
          >
            Football Arena
          </span>
        </h2>
        
        {/* 5. DESKRIPSI EFEK KACA 4D */}
        <p 
          className="relative mb-10 text-lg font-bold leading-relaxed px-4"
          style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #cbd5e1 60%, #64748b 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            WebkitTextStroke: '0.5px rgba(255,255,255,0.3)',
            filter: 'drop-shadow(0px 8px 8px rgba(0,0,0,0.9))'
          }}
        >
          Tunjukkan kehadiranmu sebagai bagian dari komunitas sepak bola terbesar di Indonesia.
        </p>
        
        {/* 6. TOMBOL MASUK DENGAN EFEK KILAUAN */}
        <button 
          onClick={handleWelcome} 
          className="relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-gold-500 to-gold-400 py-4 text-lg font-black tracking-wider text-pitch-950 uppercase shadow-[0_0_30px_rgba(234,179,8,0.6)] transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_50px_rgba(234,179,8,0.9)]"
        >
          <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/50 to-transparent hover:animate-[shimmer_1.5s_infinite]" />
          <span className="relative z-10">SELAMAT DATANG</span>
        </button>
      </div>
    </div>
  );
}