'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Swords, MessageSquare, CheckCircle2, PartyPopper, X, Send, UserCircle2 } from 'lucide-react';
import { formatDateTime } from '@/lib/utils';

export default function DebateDetailPage() {
  const params = useParams();
  const [debate, setDebate] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [pickedSide, setPickedSide] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [user, setUser] = useState<any>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [comments, setComments] = useState<any[]>([]);
  const [commentBody, setCommentBody] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        setUser(data.user);
        setCheckingAuth(false);
      })
      .catch(() => setCheckingAuth(false));

    fetch(`/api/debate/${params.slug}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) setDebate(null);
        else {
          setDebate(data);
          fetchComments(data.id);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [params.slug]);

  const fetchComments = async (debateId: string) => {
    try {
      const res = await fetch(`/api/comments?debateId=${debateId}`);
      const data = await res.json();
      if (Array.isArray(data)) setComments(data);
    } catch (error) {
      console.error("Gagal ambil komentar");
    }
  };

  async function handlePick(optionId: string) {
    if (pickedSide) return;
    setErrorMsg('');

    try {
      const res = await fetch('/api/debate-side', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ debateId: debate.id, optionId })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setPickedSide(optionId);
        setShowModal(true);
        setDebate((prevDebate: any) => {
          if (!prevDebate) return prevDebate;
          return {
            ...prevDebate,
            sides: prevDebate.sides.map((side: any) => {
              if (side.id === optionId) {
                return { ...side, vote_count: parseInt(side.vote_count || 0, 10) + 1 };
              }
              return side;
            })
          };
        });
      } else if (res.status === 409) {
        setErrorMsg(data.error);
        setPickedSide(optionId); 
        setShowModal(true);
      } else {
        setErrorMsg(data.error ?? 'Gagal memilih');
      }
    } catch (err) {
      setErrorMsg('Terjadi kesalahan jaringan');
    }
  }

  async function submitComment() {
    if (!commentBody.trim()) {
      return alert('Tulis argumenmu terlebih dahulu!');
    }

    setSubmittingComment(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ debateId: debate.id, body: commentBody })
      });

      const data = await res.json();

      if (res.ok) {
        setCommentBody(''); 
        // Tampilkan komentar baru secara instan (termasuk foto profilnya)
        setComments((prevComments) => [data, ...prevComments]);
      } else {
        alert(data.error || 'Gagal mengirim komentar');
      }
    } catch (err) {
      alert('Terjadi kesalahan jaringan');
    } finally {
      setSubmittingComment(false);
    }
  }

  if (loading || checkingAuth) return <div className="text-center py-20 text-gray-400 animate-pulse">Memuat debat...</div>;
  
  if (!debate) return (
    <div className="text-center py-20">
      <h1 className="text-2xl font-bold text-white mb-4">Debat Tidak Ditemukan</h1>
      <Link href="/debate" className="btn-primary">Kembali ke Debate Arena</Link>
    </div>
  );

  const totalVotes = debate.sides.reduce((sum: number, s: any) => sum + parseInt(s.vote_count || 0, 10), 0);

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/debate" className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-gold-400 hover:text-white transition-colors">
        <ArrowLeft size={16} /> Kembali ke Debate Arena
      </Link>

      <header className="mb-10 text-center md:text-left">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold-500/30 bg-gold-500/10 px-4 py-1.5">
          <Swords size={14} className="text-gold-400" />
          <span className="text-xs font-bold uppercase tracking-widest text-gold-400">Live Debate</span>
        </div>
        <h1 className="text-3xl font-black leading-tight text-white md:text-5xl text-balance">
          {debate.topic}
        </h1>
        <p className="mt-4 text-lg text-gray-400">{debate.description}</p>
      </header>

      <section className="mb-12">
        <h2 className="mb-4 text-xl font-bold text-white">Pilih Sisi Argumenmu</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {debate.sides.map((side: any) => {
            const isPicked = pickedSide === side.id;
            const votes = parseInt(side.vote_count || 0, 10);
            const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;

            return (
              <button
                key={side.id}
                onClick={() => handlePick(side.id)}
                disabled={!!pickedSide}
                className={`group relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border p-8 transition-all duration-300 ease-out ${
                  isPicked 
                    ? 'border-gold-500 bg-gold-500/10 shadow-[0_0_30px_rgba(234,179,8,0.3)]' 
                    : pickedSide 
                      ? 'border-pitch-700 bg-pitch-900/30 opacity-50' 
                      : 'border-pitch-700 bg-pitch-900/60 hover:-translate-y-2 hover:border-gold-500 hover:shadow-[0_0_40px_rgba(234,179,8,0.6)]'
                }`}
              >
                {side.photo_url ? (
                  <img 
                    src={side.photo_url} 
                    alt={side.side_label} 
                    className="w-24 h-24 rounded-full object-cover mb-4 border-2 border-white/20 shadow-lg transition-all duration-300 group-hover:border-gold-500 group-hover:shadow-[0_0_20px_rgba(234,179,8,0.8)]" 
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full flex items-center justify-center mb-4 border-2 border-white/20 shadow-lg bg-gradient-to-br from-pitch-800 to-pitch-950 transition-all duration-300 group-hover:border-gold-500 group-hover:shadow-[0_0_20px_rgba(234,179,8,0.8)]">
                    <span className="text-4xl font-black text-gold-500/70 group-hover:text-gold-400 transition-colors">
                      {side.side_label.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
                
                <h3 className={`text-2xl font-black transition-colors ${isPicked ? 'text-gold-400' : 'text-white group-hover:text-gold-400'}`}>
                  {side.side_label}
                </h3>
                <div className="mt-4 flex flex-col items-center">
                  <span className="text-xl font-black text-gold-400">{pct}%</span>
                  <span className="text-xs text-gray-500 font-bold">{votes} suara</span>
                </div>
                {isPicked && <CheckCircle2 size={24} className="absolute top-4 right-4 text-gold-500" />}
              </button>
            );
          })}
        </div>
        {errorMsg && <p className="mt-4 text-center text-sm font-bold text-red-400 bg-red-400/10 p-3 rounded-lg">{errorMsg}</p>}
      </section>

      {/* === BAGIAN DISKUSI === */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <MessageSquare size={20} className="text-gold-400" />
            Diskusi ({comments.length})
          </h2>
        </div>
        
        {/* FORM KOMENTAR: Cek Login */}
        {user ? (
          <div className="card mb-6 border-gold-500/20 shadow-[0_0_20px_rgba(234,179,8,0.05)]">
            <div className="mb-3 flex items-center gap-2 text-sm text-gold-400 font-bold bg-gold-500/10 p-2 rounded-lg w-max">
              <UserCircle2 size={16} />
              Login sebagai: {user.username}
            </div>
            <textarea
              className="w-full rounded-xl border border-pitch-700 bg-pitch-950 p-4 text-sm text-white focus:border-gold-500 focus:outline-none"
              rows={3}
              placeholder="Tulis argumenmu di sini..."
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
            />
            <div className="mt-3 flex justify-end">
              <button 
                onClick={submitComment} 
                disabled={submittingComment}
                className="btn-primary flex items-center gap-2"
              >
                {submittingComment ? 'Mengirim...' : <><Send size={16} /> Kirim Komentar</>}
              </button>
            </div>
          </div>
        ) : (
          <div className="card mb-6 flex flex-col items-center justify-center p-8 text-center border-dashed border-white/10">
            <p className="text-gray-400 mb-4">Kamu harus login terlebih dahulu untuk menulis argumen di debat ini.</p>
            <Link href="/login" className="btn-primary px-8">Login Sekarang</Link>
          </div>
        )}

        {/* DAFTAR KOMENTAR */}
        <div className="space-y-4">
          {comments.map((c) => (
            <div 
              key={c.id} 
              className="card group transition-all duration-300 ease-out hover:-translate-y-2 hover:border-gold-500 hover:shadow-[0_0_40px_rgba(250,204,21,0.6)] hover:z-10"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  {/* FOTO PROFIL / INISIAL DI KOMENTAR */}
                  <div className="w-8 h-8 rounded-full bg-gold-500/20 flex items-center justify-center text-gold-400 font-bold uppercase transition-all duration-300 group-hover:bg-gold-500 group-hover:text-pitch-950 group-hover:shadow-[0_0_15px_rgba(234,179,8,0.8)] overflow-hidden border border-transparent">
                    {c.profile_pic ? (
                      <img src={c.profile_pic} alt={c.user_name} className="w-full h-full object-cover" />
                    ) : (
                      c.user_name.charAt(0)
                    )}
                  </div>
                  <p className="text-sm font-bold text-white transition-colors group-hover:text-gold-400">
                    {c.user_name}
                  </p>
                </div>
                <p className="text-xs text-gray-500">{formatDateTime(c.created_at)}</p>
              </div>
              <p className="text-gray-300 text-sm mt-2 pl-11">{c.body}</p>
            </div>
          ))}
          {comments.length === 0 && (
            <p className="text-center text-sm text-gray-500 py-4">Belum ada komentar. Jadilah yang pertama berargumen!</p>
          )}
        </div>
      </section>

      {showModal && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-gold-500/40 bg-gradient-to-b from-pitch-800 to-pitch-950 p-8 text-center shadow-[0_0_50px_rgba(234,179,8,0.2)] animate-in zoom-in-95">
            <button onClick={() => setShowModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white">
              <X size={20} />
            </button>
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gold-500/20 text-gold-400">
              <PartyPopper size={40} className="animate-bounce" />
            </div>
            <h2 className="mb-2 text-2xl font-black text-white">Terima Kasih!</h2>
            <p className="mb-6 text-sm font-medium text-gray-300 leading-relaxed">
              Terima Kasih Sudah Berpartisipasi Dalam Debat Ini
            </p>
            <button onClick={() => setShowModal(false)} className="btn-primary w-full py-3">
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}