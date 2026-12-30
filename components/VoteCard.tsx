'use client';
import { useState } from 'react';
import { X, CheckCircle2, PartyPopper } from 'lucide-react';

type Option = { id: string | number; label: string; photo_url?: string };
type Poll = {
  id: string | number;
  question: string;
  options: Option[];
  votes?: Record<string, number>;
};

export default function VoteCard({ poll }: { poll: Poll }) {
  const [votes, setVotes] = useState<Record<string, number>>(poll.votes ?? {});
  const [picked, setPicked] = useState<string | number | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const total = Object.values(votes).reduce((a, b) => a + b, 0);

  async function submit() {
    if (!picked) {
      setErrorMsg('Silakan klik/pilih salah satu pemain terlebih dahulu!');
      return;
    }
    setErrorMsg('');
    setLoading(true);
    
    try {
      const res = await fetch('/api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pollId: String(poll.id), optionId: String(picked) })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setIsSubmitted(true);
        setVotes(prev => ({ ...prev, [String(picked)]: (prev[String(picked)] ?? 0) + 1 }));
        setShowSuccessModal(true);
      } else if (res.status === 409) {
        setIsSubmitted(true);
        setErrorMsg('Kamu sudah berpartisipasi di voting ini sebelumnya.');
        setShowSuccessModal(true);
      } else {
        setErrorMsg(data.error ?? 'Gagal mengirim suara');
      }
    } catch (err) {
      setErrorMsg('Terjadi kesalahan jaringan');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* ==================================================== */}
      {/* KARTU UTAMA (DENGAN EFEK HOVER TERANGKAT & GLOW) */}
      {/* ==================================================== */}
      <div className="card relative transition-all duration-300 ease-out hover:-translate-y-3 hover:shadow-[0_0_40px_rgba(234,179,8,0.5)] hover:border-gold-500/60 hover:z-10 group">
        
        <p className="mb-4 font-bold text-lg text-white group-hover:text-gold-400 transition-colors">{poll.question}</p>
        
        <div className="space-y-3">
          {poll.options.map(o => {
            const c = votes[String(o.id)] ?? 0;
            const pct = total > 0 ? Math.round((c / total) * 100) : 0;
            const isPicked = picked === o.id;
            
            return (
              <div
                key={String(o.id)}
                onClick={() => { 
                  if (!loading && !isSubmitted) {
                    setPicked(o.id); 
                    setErrorMsg(''); 
                  }
                }}
                className={`relative w-full overflow-hidden rounded-xl border p-3 transition-all duration-300 ${
                  isSubmitted ? 'cursor-default' : 'cursor-pointer'
                } ${
                  isPicked 
                    ? 'border-gold-500 bg-gold-500/10 shadow-[0_0_15px_rgba(234,179,8,0.2)] scale-[1.02]' 
                    : 'border-pitch-700 hover:border-gold-500/50 bg-pitch-900/50'
                } ${picked && !isPicked && !isSubmitted ? 'opacity-50 grayscale hover:opacity-100 hover:grayscale-0' : ''}`}
              >
                <span className="absolute inset-y-0 left-0 bg-gold-500/20 transition-all duration-500" style={{ width: `${pct}%` }} />
                
                <div className="relative flex items-center justify-between z-10">
                  <div className="flex items-center gap-3">
                    {o.photo_url ? (
                      <img 
                        src={o.photo_url} 
                        alt={o.label} 
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          setZoomedImage(o.photo_url!); 
                        }}
                        className="w-12 h-12 rounded-full object-cover border-2 border-white/20 hover:scale-110 transition-transform cursor-zoom-in shadow-lg" 
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-pitch-800 flex items-center justify-center text-xs text-gray-500 border border-white/10">Img</div>
                    )}
                    <span className={`font-bold ${isPicked ? 'text-gold-400' : 'text-white'}`}>{o.label}</span>
                  </div>

                  <div className="flex flex-col items-end justify-center min-w-[70px]">
                    <div className="flex items-center gap-1.5">
                      {isPicked && <CheckCircle2 size={16} className="text-gold-500 animate-in zoom-in" />}
                      <span className={`text-lg font-black ${isPicked ? 'text-gold-400' : 'text-white'}`}>
                        {pct}%
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-gray-400">
                      {c.toLocaleString('id-ID')} suara
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {errorMsg && <p className="mt-3 text-sm text-red-400 text-center font-bold bg-red-400/10 p-2 rounded-lg">{errorMsg}</p>}

        {!isSubmitted ? (
          <>
            {!picked ? (
              <button type="button" onClick={submit} className="btn mt-4 w-full bg-pitch-800 text-gray-400 cursor-not-allowed">
                Pilih Dulu
              </button>
            ) : (
              <div className="mt-4 flex flex-col gap-2">
                <button type="button" onClick={submit} disabled={loading} className="btn-primary w-full animate-in fade-in">
                  {loading ? 'Mengirim...' : 'Kirim Pilihan'}
                </button>
                <p className="text-xs text-center text-gray-400">Total suara keseluruhan: {total.toLocaleString('id-ID')}</p>
              </div>
            )}
          </>
        ) : (
          <div className="mt-4 rounded-xl border border-pitch-700 bg-pitch-900/80 p-4 text-center">
            <p className="text-sm font-bold text-gray-400">Voting Selesai.</p>
          </div>
        )}
      </div>

      {/* ==================================================== */}
      {/* POP-UP NOTIFIKASI TERIMA KASIH (DI LUAR KARTU) */}
      {/* ==================================================== */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-gold-500/40 bg-gradient-to-b from-pitch-800 to-pitch-950 p-8 text-center shadow-[0_0_50px_rgba(234,179,8,0.2)] animate-in zoom-in-95">
            <button 
              onClick={() => setShowSuccessModal(false)} 
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gold-500/20 text-gold-400">
              <PartyPopper size={40} className="animate-bounce" />
            </div>
            <h2 className="mb-2 text-2xl font-black text-white">Terima Kasih!</h2>
            <p className="mb-6 text-sm font-medium text-gray-300 leading-relaxed">
              Terima Kasih Sudah Berpartisipasi Dalam Voting Ini.
            </p>
            <button onClick={() => setShowSuccessModal(false)} className="btn-primary w-full py-3">
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL ZOOM FOTO (DI LUAR KARTU) */}
      {/* ==================================================== */}
      {zoomedImage && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-in fade-in"
          onClick={() => setZoomedImage(null)}
        >
          <button className="absolute top-6 right-6 text-white hover:text-gold-500 bg-white/10 p-2 rounded-full transition-colors">
            <X size={24} />
          </button>
          <img 
            src={zoomedImage} 
            alt="Zoomed" 
            className="max-w-full max-h-[90vh] object-contain rounded-2xl border border-white/20 shadow-2xl" 
            onClick={(e) => e.stopPropagation()} 
          />
        </div>
      )}
    </>
  );
}