'use client';
import { useState } from 'react';
import { 
  MessageSquarePlus, CheckCircle2, ChevronDown, ChevronUp, 
  Activity, Target, Goal, Timer, Layers, BarChart3, Flag, User, Shield
} from 'lucide-react';

type Props = { h2h: any | null };

export default function PredictionSidebar({ h2h }: Props) {
  const [isFollowing, setIsFollowing] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [analysisText, setAnalysisText] = useState('');
  const [showH2H, setShowH2H] = useState(false);
  const [postedAnalyses, setPostedAnalyses] = useState<any[]>([]);

  const handleSubmitAnalysis = () => {
    if (!analysisText.trim()) return alert('Tulis analisismu!');
    setPostedAnalyses([{ text: analysisText, time: new Date().toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'}) }, ...postedAnalyses]);
    setAnalysisText('');
    setShowAnalysis(false);
  };

  // Jika data H2H dari API benar-benar kosong (null)
  const hasH2H = h2h && (h2h.home_wins !== undefined || h2h.total_matches !== undefined);

  return (
    <div className="space-y-6">
      
      {/* CARD ANALISIS */}
      <div className="card border-blue-500/20 shadow-lg">
        <h3 className="text-lg font-bold text-white mb-2">Bagaimana Prediksimu?</h3>
        <p className="text-sm text-gray-400 mb-4">Setuju dengan analisis BSD?</p>
        
        <div className="space-y-3">
          <button onClick={() => { setIsFollowing(true); setTimeout(() => setIsFollowing(false), 3000); }} 
            className={`w-full flex items-center justify-center gap-2 p-3 rounded-xl font-bold transition-all ${isFollowing ? 'bg-green-500/20 text-green-400' : 'bg-gold-500 text-pitch-950'}`}>
            {isFollowing ? <><CheckCircle2 size={18} /> Diikuti!</> : '🔥 Ikuti Prediksi Website'}
          </button>
          <button onClick={() => setShowAnalysis(!showAnalysis)} className="w-full flex items-center justify-center gap-2 bg-pitch-800 text-gray-300 p-3 rounded-xl font-bold hover:bg-pitch-700">
            <MessageSquarePlus size={18} /> Tulis Analisis
          </button>
        </div>

        {showAnalysis && (
          <div className="mt-4 animate-in fade-in">
            <textarea className="w-full bg-pitch-950 border border-pitch-700 rounded-xl p-3 text-sm text-white focus:border-gold-500 outline-none" rows={3} placeholder="Analisismu..." value={analysisText} onChange={(e) => setAnalysisText(e.target.value)} />
            <button onClick={handleSubmitAnalysis} className="mt-2 w-full btn-primary py-2 text-sm">Kirim</button>
          </div>
        )}

        {postedAnalyses.length > 0 && (
          <div className="mt-4 space-y-2">
            {postedAnalyses.map((item, idx) => (
              <div key={idx} className="bg-pitch-950 p-2 rounded-lg border border-white/5 text-xs">
                <div className="flex justify-between text-[10px] text-gray-500 mb-1">
                  <span className="font-bold text-white flex items-center gap-1"><User size={10}/> Pengunjung</span>
                  <span>{item.time}</span>
                </div>
                <p className="text-gray-300">{item.text}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CARD H2H */}
      <div className="card shadow-lg border-white/5">
        <button onClick={() => setShowH2H(!showH2H)} className="w-full flex items-center justify-between text-left">
          <h3 className="text-lg font-bold text-white flex items-center gap-2"><Activity size={18} className="text-gold-500" /> Statistik Head-to-Head</h3>
          {showH2H ? <ChevronUp className="text-gold-500" /> : <ChevronDown className="text-gray-500" />}
        </button>
        
        {showH2H && (
          <div className="mt-4 pt-4 border-t border-white/10 animate-in fade-in space-y-6 max-h-[600px] overflow-y-auto pr-1 custom-scrollbar">
            
            {!hasH2H ? (
              <p className="text-center text-sm text-gray-500 py-6">Data H2H tidak tersedia dari API untuk pertandingan ini.</p>
            ) : (
              <>
                {/* 1. Rekor (W/D/L) */}
                <div>
                  <div className="flex justify-between items-end mb-2">
                    <p className="text-xs font-bold text-gray-400 uppercase">Rekor Pertemuan</p>
                    <span className="text-xs text-gray-500">{h2h.total_matches || 0} Laga</span>
                  </div>
                  <div className="flex h-4 w-full rounded-md overflow-hidden mb-2">
                    <div className="bg-green-500 h-full" style={{ width: `${(h2h.home_wins / (h2h.total_matches || 1)) * 100}%` }} />
                    <div className="bg-gray-500 h-full" style={{ width: `${(h2h.draws / (h2h.total_matches || 1)) * 100}%` }} />
                    <div className="bg-red-500 h-full" style={{ width: `${(h2h.away_wins / (h2h.total_matches || 1)) * 100}%` }} />
                  </div>
                  <div className="flex justify-between text-[10px] text-gray-400">
                    <span>Home ({h2h.home_wins || 0})</span>
                    <span>Seri ({h2h.draws || 0})</span>
                    <span>Away ({h2h.away_wins || 0})</span>
                  </div>
                </div>

                {/* 2. Analisis Gol & Pasar */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-pitch-950 p-2 rounded-lg border border-white/5">
                    <p className="text-[10px] text-gray-500 mb-1">Total Gol</p>
                    <p className="text-sm font-black text-white">{((h2h.home_goals || 0) + (h2h.away_goals || 0)) || '-'}</p>
                  </div>
                  <div className="bg-pitch-950 p-2 rounded-lg border border-white/5">
                    <p className="text-[10px] text-gray-500 mb-1">Rata-rata Gol</p>
                    <p className="text-sm font-black text-white">{h2h.total_matches ? (((h2h.home_goals || 0) + (h2h.away_goals || 0)) / h2h.total_matches).toFixed(1) : '-'}</p>
                  </div>
                  <div className="bg-pitch-950 p-2 rounded-lg border border-white/5">
                    <p className="text-[10px] text-gray-500 mb-1">Clean Sheets</p>
                    <p className="text-sm font-black text-white">{h2h.clean_sheets_home ?? '-'} / {h2h.clean_sheets_away ?? '-'}</p>
                  </div>
                  <div className="bg-pitch-950 p-2 rounded-lg border border-white/5">
                    <p className="text-[10px] text-gray-500 mb-1">Over 2.5 / BTTS</p>
                    <p className="text-sm font-black text-white">{h2h.over_25_percentage ?? '-'}% / {h2h.btts_percentage ?? '-'}%</p>
                  </div>
                </div>

                {/* 3. Rata-rata Per Laga (Jika ada) */}
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase mb-2 flex items-center gap-1"><BarChart3 size={12}/> Rata-rata Per Laga</p>
                  <div className="space-y-1.5 text-[10px]">
                    <div className="flex justify-between bg-pitch-950 p-1.5 rounded border border-white/5">
                      <span className="text-gray-400">Possession</span>
                      <span className="font-bold text-white">{h2h.avg_possession?.home ?? '-'}% | {h2h.avg_possession?.away ?? '-'}%</span>
                    </div>
                    <div className="flex justify-between bg-pitch-950 p-1.5 rounded border border-white/5">
                      <span className="text-gray-400">Corners</span>
                      <span className="font-bold text-white">{h2h.avg_corners?.home ?? '-'} | {h2h.avg_corners?.away ?? '-'}</span>
                    </div>
                    <div className="flex justify-between bg-pitch-950 p-1.5 rounded border border-white/5">
                      <span className="text-gray-400">Kartu</span>
                      <span className="font-bold text-white">{h2h.avg_cards?.home ?? '-'} | {h2h.avg_cards?.away ?? '-'}</span>
                    </div>
                    <div className="flex justify-between bg-pitch-950 p-1.5 rounded border border-white/5">
                      <span className="text-gray-400">Tembakan (Tepat)</span>
                      <span className="font-bold text-white">{h2h.avg_shots_on_target?.home ?? '-'} | {h2h.avg_shots_on_target?.away ?? '-'}</span>
                    </div>
                  </div>
                </div>

                {/* 4. 5 Pertemuan Terakhir + Logo */}
                {h2h.recent_matches && h2h.recent_matches.length > 0 && (
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase mb-2">5 Pertemuan Terakhir</p>
                    <div className="space-y-1.5">
                      {h2h.recent_matches.slice(0, 5).map((m: any, idx: number) => (
                        <div key={idx} className="flex flex-col bg-pitch-950 p-2 rounded border border-white/5 text-[10px]">
                          <div className="flex justify-between text-[9px] text-gray-500 mb-1">
                            <span>{m.competition}</span>
                            <span>{new Date(m.date).toLocaleDateString('id-ID')}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-300 flex-1 text-right truncate flex items-center justify-end gap-1">
                              {m.home_team}
                              {m.home_team_logo ? <img src={m.home_team_logo} className="w-4 h-4 object-contain"/> : null}
                            </span>
                            <span className="font-black text-gold-400 bg-pitch-900 px-2 rounded mx-2">{m.home_score}-{m.away_score}</span>
                            <span className="text-gray-300 flex-1 text-left truncate flex items-center justify-start gap-1">
                              {m.away_team_logo ? <img src={m.away_team_logo} className="w-4 h-4 object-contain"/> : null}
                              {m.away_team}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}