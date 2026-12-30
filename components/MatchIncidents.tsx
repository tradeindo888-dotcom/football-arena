import { BsdIncident } from '@/lib/bzzoiro';
import { ArrowRightLeft, Target } from 'lucide-react';

type Props = {
  incidents: BsdIncident[];
  homeTeamName?: string;
  awayTeamName?: string;
};

function toMinute(m: any): number {
  if (typeof m === 'number') return m;
  const s = String(m ?? '');
  const base = parseInt(s, 10);
  if (!Number.isFinite(base)) return 0;
  const plus = s.match(/\+(\d+)/);
  return base + (plus ? parseInt(plus[1], 10) : 0);
}

export default function MatchIncidents({
  incidents,
  homeTeamName,
  awayTeamName,
}: Props) {
  if (!incidents || incidents.length === 0) return null;

  const timeline = incidents
    .filter(
      (inc) =>
        inc.type === 'substitution' ||
        inc.type === 'card' ||
        inc.type === 'goal'
    )
    .sort((a, b) => toMinute(a.minute) - toMinute(b.minute));

  if (timeline.length === 0) {
    return (
      <div className="card text-center py-8 border-dashed border-white/10">
        <p className="text-sm text-gray-500">Belum ada data kejadian penting.</p>
      </div>
    );
  }

  return (
    <div className="card border-white/5">
      <h2 className="flex items-center gap-2 text-lg font-bold text-white mb-6">
        <ArrowRightLeft size={18} className="text-gold-500" /> Timeline Pertandingan
      </h2>

      {/* ml-16 memberi ruang cukup di kiri agar badge menit tidak terpotong */}
      <div className="relative ml-14 md:ml-16 border-l-2 border-pitch-700 space-y-6">
        {timeline.map((inc, idx) => {
          const isRedCard = inc.card_type === 'red';
          const isGoal = inc.type === 'goal';
          const isHome = Boolean(inc.is_home);

          const teamLabel = isHome
            ? homeTeamName || 'Home'
            : awayTeamName || 'Away';

          const borderColor = isGoal
            ? 'border-green-500'
            : inc.type === 'card'
            ? isRedCard
              ? 'border-red-500'
              : 'border-yellow-400'
            : 'border-gold-500';

          const glowShadow = isGoal
            ? 'shadow-[0_0_15px_rgba(34,197,94,0.8)]'
            : inc.type === 'card'
            ? isRedCard
              ? 'shadow-[0_0_10px_rgba(239,68,68,0.7)]'
              : 'shadow-[0_0_10px_rgba(250,204,21,0.7)]'
            : 'shadow-[0_0_10px_rgba(234,179,8,0.6)]';

          return (
            <div key={idx} className="relative pl-6">
              {/* BADGE MENIT — JELAS, KONTRAS TINGGI, TIDAK TERPOTONG */}
              <div className="absolute -left-[84px] top-0 flex h-8 w-14 items-center justify-center rounded-lg border-2 border-gold-300 bg-gold-500 text-sm font-black text-pitch-950 shadow-[0_0_14px_rgba(234,179,8,0.75)] tabular-nums">
                {inc.minute}'
              </div>

              {/* TITIK TIMELINE DI GARIS */}
              <div
                className={`absolute -left-[33px] top-2 h-4 w-4 rounded-full bg-pitch-950 border-2 ${borderColor} ${glowShadow}`}
              />

              {/* KONTEN GOL & ASSIST */}
              {isGoal && (
                <div className="bg-gradient-to-r from-green-900/40 to-pitch-900/50 p-3 rounded-lg border border-green-500/30 ml-2 shadow-lg">
                  <div className="flex items-center justify-between mb-1.5 gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Target size={16} className="text-green-400" />
                      <span className="text-sm font-black text-green-400 tracking-wider uppercase">
                        GOL!
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white/10 text-gray-200">
                        {teamLabel}
                      </span>
                      <span className="text-xs font-bold text-white bg-pitch-950 px-2 py-0.5 rounded border border-white/10">
                        {inc.home_score} - {inc.away_score}
                      </span>
                    </div>
                  </div>

                  <p className="text-base font-black text-white drop-shadow-md">
                    {inc.player}
                  </p>

                  {inc.assist && (
                    <div className="flex items-center gap-1.5 mt-1.5 text-xs text-gray-400 bg-black/30 w-max px-2 py-0.5 rounded">
                      <span className="text-gold-500 font-bold">Assist:</span>
                      <span className="italic">{inc.assist}</span>
                    </div>
                  )}
                </div>
              )}

              {/* KONTEN SUBSTITUSI */}
              {inc.type === 'substitution' && (
                <div className="bg-pitch-900/50 p-3 rounded-lg border border-white/5 ml-2">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        isHome
                          ? 'bg-red-500/20 text-red-400'
                          : 'bg-blue-500/20 text-blue-400'
                      }`}
                    >
                      {teamLabel}
                    </span>
                    <span className="text-[10px] text-gray-500">Substitusi</span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-sm text-green-400">
                      <span className="w-6 h-5 rounded-full bg-green-500/20 flex items-center justify-center text-[10px] font-bold">
                        IN
                      </span>
                      <span className="font-bold">{inc.player_in}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-red-400">
                      <span className="w-6 h-5 rounded-full bg-red-500/20 flex items-center justify-center text-[10px] font-bold">
                        OUT
                      </span>
                      <span className="line-through opacity-70">
                        {inc.player_out}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* KONTEN KARTU */}
              {inc.type === 'card' && (
                <div className="bg-pitch-900/50 p-3 rounded-lg border border-white/5 ml-2">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-4 h-5 rounded-sm shrink-0 ${
                        isRedCard ? 'bg-red-500' : 'bg-yellow-400'
                      }`}
                      style={{
                        boxShadow: isRedCard
                          ? '0 0 8px rgba(239,68,68,0.6)'
                          : '0 0 8px rgba(250,204,21,0.6)',
                      }}
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="font-bold text-white text-sm truncate">
                        {inc.player}
                      </span>
                      <span
                        className={`text-[10px] ${
                          isHome ? 'text-red-400' : 'text-blue-400'
                        }`}
                      >
                        {teamLabel} •{' '}
                        {isRedCard ? 'Kartu Merah' : 'Kartu Kuning'}
                        {inc.reason && ` • ${inc.reason}`}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}