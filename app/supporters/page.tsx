'use client';
import { useState, useEffect } from 'react';
import SupporterCarousel from '@/components/SupporterCarousel';
import { PartyPopper, CheckCircle2, MessageSquare, ShieldCheck, AlertCircle, UserCircle2 } from 'lucide-react';

export default function SupportersPage() {
  const [supporters, setSupporters] = useState<any[]>([]);
  const [form, setForm] = useState({ displayName: '', message: '', isAnonymous: false });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showGuidelines, setShowGuidelines] = useState(false);
  
  // State untuk Cek Login
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const seenGuidelines = sessionStorage.getItem('fa_guidelines_seen');
    if (!seenGuidelines) setShowGuidelines(true);
    
    // Ambil data user
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => setUser(data.user))
      .catch(() => setUser(null));

    fetchSupporters();
  }, []);

  async function fetchSupporters() {
    try {
      const res = await fetch('/api/supporters');
      const data = await res.json();
      if (Array.isArray(data)) setSupporters(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.message.trim()) return alert('Pesan wajib diisi');

    const res = await fetch('/api/supporters', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });

    if (res.ok) {
      setSubmitted(true);
      setForm({ displayName: '', message: '', isAnonymous: false });
    } else {
      const data = await res.json();
      alert(data.error || 'Gagal mengirim');
    }
  }

  const handleAcceptGuidelines = () => {
    sessionStorage.setItem('fa_guidelines_seen', 'true');
    setShowGuidelines(false);
  };

  const topSupporters = supporters.slice(0, 10);
  const gridSupporters = supporters.slice(10);

  return (
    <>
      {/* POP-UP COMMUNITY GUIDELINES */}
      {showGuidelines && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-pitch-700 bg-pitch-950 p-6 md:p-8 shadow-2xl animate-in zoom-in-95">
            <div className="text-center mb-6">
              <div className="mx-auto w-12 h-12 bg-gold-500/10 rounded-full flex items-center justify-center mb-3 border border-gold-500/30">
                <ShieldCheck className="text-gold-500" size={24} />
              </div>
              <h2 className="text-gold-500 font-bold text-sm tracking-widest uppercase mb-1">Community Guidelines</h2>
              <h3 className="text-2xl font-black text-white">JAGA SPORTIVITAS!</h3>
              <p className="text-sm text-gray-400 mt-2">
                Football Arena adalah tempat berkumpulnya para pecinta sepak bola. Mari berdiskusi dengan sehat.
              </p>
            </div>
            <div className="mb-6">
              <p className="text-white font-bold text-sm mb-3">DILARANG KERAS:</p>
              <ul className="space-y-2 text-sm text-gray-300">
                <li className="flex items-center gap-2"><AlertCircle size={14} className="text-red-400 shrink-0" /> Komentar mengandung SARA.</li>
                <li className="flex items-center gap-2"><AlertCircle size={14} className="text-red-400 shrink-0" /> Ujaran kebencian & diskriminasi.</li>
                <li className="flex items-center gap-2"><AlertCircle size={14} className="text-red-400 shrink-0" /> Penghinaan & serangan pribadi.</li>
                <li className="flex items-center gap-2"><AlertCircle size={14} className="text-red-400 shrink-0" /> Ancaman, provokasi, & perundungan.</li>
                <li className="flex items-center gap-2"><AlertCircle size={14} className="text-red-400 shrink-0" /> Spam dan promosi tidak relevan.</li>
              </ul>
            </div>
            <div className="bg-green-900/30 border border-green-500/20 rounded-xl p-4 text-center mb-6">
              <p className="text-green-400 font-bold text-sm mb-1">INGAT!</p>
              <p className="text-xs text-gray-300">Beda klub, beda pendapat, tetap satu kecintaan terhadap sepak bola.</p>
            </div>
            <button onClick={handleAcceptGuidelines} className="w-full bg-gold-500 text-pitch-950 font-black py-3 rounded-xl hover:bg-gold-400 transition-colors">
              SAYA MENGERTI
            </button>
          </div>
        </div>
      )}

      <div className="w-screen relative left-1/2 -translate-x-1/2 -mt-8 md:-mt-12 pb-12 px-4 md:px-8 bg-pitch-950">
        <div className="max-w-[1600px] mx-auto">
          <header className="text-center mb-6 pt-4">
            <h1 className="text-3xl font-black text-white tracking-tight mb-2">Hall of Supporters</h1>
            <p className="text-gray-400 text-sm max-w-2xl mx-auto">
              Every Support Makes a Difference. Terima kasih kepada para pendukung yang ikut membangun Football Arena.
            </p>
          </header>

          {/* LAYOUT UTAMA */}
          <div className="grid lg:grid-cols-[400px_1fr] gap-4 items-stretch w-full">
            
            {/* KIRI: FORM DUKUNGAN */}
            <div className="card p-5 border-gold-500/30 w-full flex flex-col justify-between">
              <div>
                <div className="text-center mb-4">
                  <h2 className="text-xl font-bold text-white mb-1">Kirim Pesan Ke Spotlight</h2>
		  <br />
		  <p className="text-xs text-gray-400">Ayo Scan QRIS, Berikan Dukungan Terbaik Anda Untuk Pengembangan Football Arena</p>
                </div>

                <a href="/qris.jpg" target="_blank" rel="noreferrer" title="Klik untuk memperbesar" className="mx-auto block w-48 h-48 bg-white rounded-xl p-2 shadow-[0_0_20px_rgba(255,255,255,0.1)] mb-4">
                  <img src="/qris.jpg" alt="QRIS dukungan Football Arena" className="w-full h-full object-contain [image-rendering:pixelated]" />
                </a>

                {submitted ? (
                  <div className="rounded-xl border border-gold-500/50 bg-gold-500/10 p-6 text-center text-gold-300">
                    <PartyPopper size={36} className="mx-auto mb-3 animate-bounce" />
                    <p className="text-lg font-bold mb-1">Terima Kasih!</p>
                    <p className="text-xs">Pesanmu akan ditinjau oleh admin.</p>
                  </div>
                ) : (
                  <form onSubmit={submit} className="space-y-3">
                    
                    {/* LOGIKA: JIKA LOGIN, SEMBUNYIKAN INPUT NAMA */}
                    {user ? (
                      <div className="flex items-center gap-2 text-xs text-gold-400 font-bold bg-gold-500/10 p-2.5 rounded-lg border border-gold-500/20 mb-2">
                        <UserCircle2 size={16} />
                        {user.username}
                      </div>
                    ) : (
                      <input
                        className="w-full rounded-lg border border-pitch-700 bg-pitch-950 p-2.5 text-xs text-white focus:border-gold-500 outline-none"
                        placeholder="Nama Kamu (Opsional)"
                        value={form.displayName}
                        onChange={e => setForm({ ...form, displayName: e.target.value })}
                      />
                    )}

                    <textarea
                      className="w-full rounded-lg border border-pitch-700 bg-pitch-950 p-2.5 text-xs text-white focus:border-gold-500 outline-none"
                      rows={3}
                      placeholder="Tulis pesan dukungan..."
                      value={form.message}
                      onChange={e => setForm({ ...form, message: e.target.value })}
                      maxLength={200}
                    />
                    <label className="flex items-center gap-2 text-[10px] text-gray-400 cursor-pointer bg-white/5 p-2 rounded-lg border border-white/5">
                      <input
                        type="checkbox"
                        className="w-3 h-3 accent-gold-500"
                        checked={form.isAnonymous}
                        onChange={e => setForm({ ...form, isAnonymous: e.target.checked })}
                      />
                      Sembunyikan identitas (Anonymous)
                    </label>
                    <button type="submit" className="btn-primary w-full py-3 text-sm mt-2">
                      Kirim Pesan
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* KANAN: CAROUSEL 3D */}
            <div className="w-full h-full min-h-[450px] rounded-3xl border border-gold-500/30 relative overflow-hidden flex flex-col items-center justify-center shadow-[0_0_30px_rgba(234,179,8,0.15)] group">
              <div className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 group-hover:scale-105" style={{ backgroundImage: "url('https://populous.com/uploads/2024/05/Wembley_1.jpg')" }} />
              <div className="absolute inset-0 bg-pitch-950/80 backdrop-blur-[2px]" />
              <div className="absolute inset-0 bg-gradient-to-t from-pitch-950 via-transparent to-pitch-950/50" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-gold-500/15 via-transparent to-transparent pointer-events-none" />
              
              <div className="absolute top-6 z-20">
                <span className="inline-flex items-center gap-2 bg-gold-500/10 text-gold-400 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase border border-gold-500/30 shadow-[0_0_20px_rgba(234,179,8,0.3)] backdrop-blur-md">
                  <CheckCircle2 size={14} /> Arena Spotlight
                </span>
              </div>

              {loading ? (
                <div className="text-gray-400 animate-pulse text-sm z-10">Memuat Cincin Suporter...</div>
              ) : (
                <div className="relative z-10 w-full mt-6">
                  <SupporterCarousel supporters={topSupporters} />
                </div>
              )}
            </div>

          </div>

          {/* DINDING PENONTON (GRID) */}
          <div className="mt-10 max-w-7xl mx-auto">
            <div className="flex items-center gap-2 mb-4 border-b border-white/10 pb-3">
              <MessageSquare className="text-gold-500" size={20} />
              <h2 className="text-xl font-bold text-white">Tribun Kehormatan Supporter</h2>
              <span className="bg-pitch-800 text-gray-400 text-[10px] font-bold px-2 py-0.5 rounded-md ml-2">
                {gridSupporters.length} Orang
              </span>
            </div>

            {gridSupporters.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {gridSupporters.map((s) => (
                  <div key={s.id} className="card bg-pitch-900/40 p-3 text-center transition-all duration-300 ease-out hover:-translate-y-4 hover:border-gold-500 hover:shadow-[0_0_40px_rgba(250,204,21,0.6)] hover:z-10 group cursor-pointer">
                    {/* Kode Setelah Ditambahkan Efek Hover */}
                    <div className="w-8 h-8 mx-auto rounded-full bg-gold-500/10 flex items-center justify-center text-gold-400 font-bold mb-2 text-xs overflow-hidden border border-gold-500/30 transition-all duration-300 group-hover:border-gold-500 group-hover:shadow-[0_0_15px_rgba(234,179,8,0.8)]">
                      {s.profile_pic ? (
                      <img src={s.profile_pic} alt={s.display_name || 'User'} className="w-full h-full object-cover" />
                      ) : (
                        s.display_name ? s.display_name.charAt(0).toUpperCase() : 'A'
                       )}
                    </div>
                    <p className="text-xs font-bold text-white truncate">{s.display_name || 'Anonymous'}</p>
                    <p className="text-[9px] text-gray-400 mt-1 line-clamp-2 italic">"{s.message}"</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm text-center py-4">Belum ada pendukung lain di dinding ini.</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}