'use client';
import { useState, useMemo } from 'react';
import { 
  BsdMatchStats, BsdTeamStats, BsdShot, BsdMomentum, BsdXgPerMinute,
  BsdPlayerStatsResponse, BsdPlayerStat, BsdLineup 
} from '@/lib/bzzoiro';
import { 
  BarChart3, Target, Activity, Clock, TrendingUp, 
  Flag, Zap, AlertCircle, Shield, CornerDownRight, User, Users,
  ArrowUpDown, ArrowUp, ArrowDown, Star
} from 'lucide-react';

type TabId = 'summary' | 'shots' | 'momentum' | 'halves' | 'xg' | 'players';

export default function MatchStats({ 
  stats, 
  playerStats,
  lineups,
  homeTeamName, 
  awayTeamName 
}: { 
  stats: BsdMatchStats | null; 
  playerStats: BsdPlayerStatsResponse | null;
  lineups: BsdLineup | null;
  homeTeamName: string; 
  awayTeamName: string;
}) {
  const [tab, setTab] = useState<TabId>('summary');
  
  if (!stats?.stats?.home || !stats?.stats?.away) return null;
  
  const home = stats.stats.home;
  const away = stats.stats.away;
  
  const tabs = [
    { id: 'summary' as TabId, label: 'Ringkasan', icon: BarChart3 },
    { id: 'shots' as TabId, label: 'Tembakan', icon: Target },
    { id: 'momentum' as TabId, label: 'Momentum', icon: Activity },
    { id: 'halves' as TabId, label: 'Per Babak', icon: Clock },
    { id: 'xg' as TabId, label: 'Timeline xG', icon: TrendingUp },
    { id: 'players' as TabId, label: 'Pemain', icon: Users },
  ];
  
  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#0a1811] to-[#060e0a] p-6 md:p-8 shadow-2xl">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-gold-500 to-transparent opacity-60" />
      
      <h2 className="flex items-center gap-3 text-xl md:text-2xl font-black text-white mb-6">
        <div className="p-2.5 bg-gold-500/10 rounded-xl border border-gold-500/30 shadow-[0_0_15px_rgba(234,179,8,0.2)]">
          <BarChart3 className="text-gold-400" size={22} />
        </div>
        Statistik Pertandingan
      </h2>
      
      <div className="flex flex-wrap gap-2 mb-8 bg-black/40 p-1.5 rounded-2xl border border-white/5 backdrop-blur-sm">
        {tabs.map(t => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all duration-300 flex-1 min-w-[90px] ${
                active 
                  ? 'bg-gradient-to-b from-gold-400 to-gold-600 text-pitch-950 shadow-[0_0_20px_rgba(234,179,8,0.4)] scale-[1.02]' 
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon size={16} className={active ? 'text-pitch-950' : ''} />
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          );
        })}
      </div>
      
      <div className="min-h-[450px]">
        {tab === 'summary' && <SummaryTab home={home} away={away} playerStats={playerStats} lineups={lineups} homeTeam={homeTeamName} awayTeam={awayTeamName} />}
        {tab === 'shots' && <ShotMapTab shotmap={stats.shotmap || []} homeTeam={homeTeamName} awayTeam={awayTeamName} />}
        {tab === 'momentum' && <MomentumTab momentum={stats.momentum || []} homeTeam={homeTeamName} awayTeam={awayTeamName} />}
        {tab === 'halves' && <HalvesTab stats={stats.stats} homeTeam={homeTeamName} awayTeam={awayTeamName} />}
        {tab === 'xg' && <XgTab xgPerMinute={stats.xg_per_minute || []} homeTeam={homeTeamName} awayTeam={awayTeamName} />}
        {tab === 'players' && <PlayersTab playerStats={playerStats} lineups={lineups} homeTeam={homeTeamName} awayTeam={awayTeamName} />}
      </div>
    </div>
  );
}

// ==========================================
// TAB 1: RINGKASAN
// ==========================================
function StatRow({ label, home, away, isPercent = false, format = (v: number) => String(v) }: {
  label: string;
  home: number | null | undefined;
  away: number | null | undefined;
  isPercent?: boolean;
  format?: (v: number) => string;
}) {
  const h = home ?? 0;
  const a = away ?? 0;
  const total = h + a;
  const homePct = total > 0 ? (h / total) * 100 : 50;
  const awayPct = total > 0 ? (a / total) * 100 : 50;
  
  const homeStr = isPercent ? `${h}%` : format(h);
  const awayStr = isPercent ? `${a}%` : format(a);

  return (
    <div className="group mb-3 px-2 py-1.5 -mx-2 rounded-lg hover:bg-white/[0.03] transition-colors">
      <div className="flex justify-between items-center mb-1.5">
        <span className={`text-sm md:text-base font-black tabular-nums transition-all ${h >= a ? 'text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.4)]' : 'text-gray-500'}`}>
          {homeStr}
        </span>
        <span className="text-[10px] md:text-[11px] font-bold text-gray-400 uppercase tracking-widest text-center">
          {label}
        </span>
        <span className={`text-sm md:text-base font-black tabular-nums transition-all ${a >= h ? 'text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.4)]' : 'text-gray-500'}`}>
          {awayStr}
        </span>
      </div>
      <div className="relative flex h-1.5 w-full rounded-full overflow-hidden bg-black border border-white/5 shadow-inner">
        <div 
          className={`h-full transition-all duration-1000 ease-out ${h >= a ? 'bg-gradient-to-r from-red-600 to-red-400 shadow-[0_0_10px_rgba(239,68,68,0.6)]' : 'bg-red-800/40'}`} 
          style={{ width: `${homePct}%` }} 
        />
        <div 
          className={`h-full transition-all duration-1000 ease-out ${a >= h ? 'bg-gradient-to-l from-blue-600 to-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.6)]' : 'bg-blue-800/40'}`} 
          style={{ width: `${awayPct}%` }} 
        />
      </div>
    </div>
  );
}

function SummaryTab({ home, away, playerStats, lineups, homeTeam, awayTeam }: { 
  home: BsdTeamStats; 
  away: BsdTeamStats; 
  playerStats: BsdPlayerStatsResponse | null;
  lineups: BsdLineup | null;
  homeTeam: string; 
  awayTeam: string;
}) {
  const allPlayers = lineups?.lineups 
    ? [...lineups.lineups.home.players, ...lineups.lineups.away.players]
    : [];
  const playerMap = new Map(allPlayers.map(p => [p.id, p]));

  const topPlayers = (playerStats?.player_stats || [])
    .filter(p => p.minutes_played > 0)
    .sort((a, b) => b.touches - a.touches)
    .slice(0, 5);

  return (
    <div className="space-y-2 max-h-[550px] overflow-y-auto pr-3 custom-scrollbar">
      <Section title="Serangan" icon={<Target size={14} />}>
        <StatRow label="Total Tembakan" home={home.total_shots} away={away.total_shots} />
        <StatRow label="Tepat Sasaran" home={home.shots_on_target} away={away.shots_on_target} />
        <StatRow label="Melenceng" home={home.shots_off_target} away={away.shots_off_target} />
        <StatRow label="Terblok" home={home.blocked_shots} away={away.blocked_shots} />
        <StatRow label="Mentok Mistar" home={home.hit_woodwork} away={away.hit_woodwork} />
        <StatRow label="Peluang Besar" home={home.big_chances} away={away.big_chances} />
        <StatRow label="Peluang Gagal" home={home.big_chances_missed} away={away.big_chances_missed} />
        <StatRow label="xG (Expected Goals)" home={home.expected_goals} away={away.expected_goals} format={(v) => v.toFixed(2)} />
        <StatRow label="xG Tepat Sasaran" home={home.expected_goals_on_target} away={away.expected_goals_on_target} format={(v) => v.toFixed(2)} />
        <StatRow label="Tembakan Dalam Kotak" home={home.shots_inside_box} away={away.shots_inside_box} />
        <StatRow label="Tembakan Luar Kotak" home={home.shots_outside_box} away={away.shots_outside_box} />
        <StatRow label="Sentuhan di Kotak" home={home.touches_in_penalty_area} away={away.touches_in_penalty_area} />
      </Section>
      
      <Section title="Penguasaan Bola" icon={<Flag size={14} />}>
        <StatRow label="Penguasaan" home={home.ball_possession} away={away.ball_possession} isPercent />
        <StatRow label="Total Umpan" home={home.passes} away={away.passes} />
        <StatRow label="Umpan Akurat" home={home.accurate_passes} away={away.accurate_passes} />
        <StatRow label="Akurasi Umpan" home={home.pass_accuracy_pct} away={away.pass_accuracy_pct} format={(v) => `${v}%`} />
        <StatRow label="Crossing" home={home.crosses?.value} away={away.crosses?.value} />
        <StatRow label="Long Balls" home={home.long_balls?.value} away={away.long_balls?.value} />
        <StatRow label="Final Third Entries" home={home.final_third_entries} away={away.final_third_entries} />
        <StatRow label="Through Balls" home={home.through_balls} away={away.through_balls} />

        {topPlayers.length > 0 && (
          <div className="mt-6 pt-4 border-t border-white/10">
            <h5 className="text-[10px] font-black text-gold-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
              <User size={12} /> Pemain Paling Dominan (Sentuhan Terbanyak)
            </h5>
            <div className="space-y-2">
              {topPlayers.map((p, idx) => {
                const playerInfo = playerMap.get(p.player_id);
                const name = playerInfo?.short_name || `Player #${p.player_id}`;
                const isHome = lineups?.lineups?.home.players.some(hp => hp.id === p.player_id);
                
                return (
                  <div key={p.player_id} className="flex items-center gap-3 bg-pitch-950 p-2.5 rounded-lg border border-white/5">
                    <span className="text-xs font-black text-gold-400 w-4">{idx + 1}</span>
                    <div className="flex-1">
                      <p className="text-xs font-bold text-white">{name}</p>
                      <p className={`text-[9px] ${isHome ? 'text-red-400' : 'text-blue-400'}`}>
                        {isHome ? homeTeam : awayTeam}
                      </p>
                    </div>
                    <div className="flex gap-3 text-right">
                      <div>
                        <p className="text-[9px] text-gray-500">Sentuhan</p>
                        <p className="text-xs font-bold text-white">{p.touches}</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-gray-500">Umpan</p>
                        <p className="text-xs font-bold text-white">{p.accurate_pass}/{p.total_pass}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Section>

      <Section title="Free Kick" icon={<CornerDownRight size={14} />}>
        <StatRow label="Tendangan Sudut (Corner)" home={home.corner_kicks} away={away.corner_kicks} />
        <StatRow label="Free Kicks" home={home.free_kicks} away={away.free_kicks} />
        <StatRow label="Lemparan ke Dalam" home={home.throw_ins} away={away.throw_ins} />
        <StatRow label="Tendangan Gawang" home={home.goal_kicks} away={away.goal_kicks} />
      </Section>
      
      <Section title="Pertahanan" icon={<Shield size={14} />}>
        <StatRow label="Tackles" home={home.tackles} away={away.tackles} />
        <StatRow label="Tackles Won" home={home.tackles_won} away={away.tackles_won} />
        <StatRow label="Interceptions" home={home.interceptions} away={away.interceptions} />
        <StatRow label="Clearances" home={home.clearances} away={away.clearances} />
        <StatRow label="Recoveries" home={home.recoveries} away={away.recoveries} />
        <StatRow label="Duels" home={home.duels} away={away.duels} />
        <StatRow label="Ground Duels" home={home.ground_duels?.value} away={away.ground_duels?.value} />
        <StatRow label="Aerial Duels" home={home.aerial_duels?.value} away={away.aerial_duels?.value} />
        <StatRow label="Penyelamatan Kiper" home={home.goalkeeper_saves} away={away.goalkeeper_saves} />
        <StatRow label="Penyelamatan Penting" home={home.big_saves} away={away.big_saves} />
        <StatRow label="Goals Prevented" home={home.goals_prevented} away={away.goals_prevented} format={(v) => v.toFixed(2)} />
      </Section>
      
      <Section title="Disiplin" icon={<AlertCircle size={14} />}>
        <StatRow label="Fouls" home={home.fouls} away={away.fouls} />
        <StatRow label="Kartu Kuning" home={home.yellow_cards} away={away.yellow_cards} />
        <StatRow label="Kartu Merah" home={home.red_cards} away={away.red_cards} />
        <StatRow label="Offsides" home={home.offsides} away={away.offsides} />
      </Section>
      
      <Section title="Rating Pemain" icon={<Zap size={14} />}>
        <StatRow label="Rata-rata Rating" home={home.average_rating} away={away.average_rating} format={(v) => v.toFixed(2)} />
      </Section>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mb-6 last:mb-0 bg-white/[0.02] border border-white/5 rounded-2xl p-4 shadow-sm">
      <div className="flex items-center gap-2 mb-4 border-b border-white/5 pb-2">
        <div className="text-gold-500">{icon}</div>
        <h4 className="text-[11px] font-black text-white uppercase tracking-widest">{title}</h4>
      </div>
      {children}
    </div>
  );
}

// ==========================================
// TAB 2: PETA TEMBAKAN
// ==========================================
function ShotMapTab({ shotmap, homeTeam, awayTeam }: { shotmap: BsdShot[]; homeTeam: string; awayTeam: string }) {
  if (shotmap.length === 0) {
    return <div className="text-center text-gray-500 py-12 text-sm">Data peta tembakan belum tersedia.</div>;
  }

  const colorMap: Record<string, string> = {
    goal: '#10b981', save: '#3b82f6', miss: '#ef4444', block: '#eab308', post: '#a855f7',
  };

  const sizeForXg = (xg: number) => Math.max(6, Math.min(20, 6 + xg * 40));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 justify-center text-[10px]">
        {[
          { type: 'goal', label: 'Gol' }, { type: 'save', label: 'Diselamatkan' },
          { type: 'miss', label: 'Melenceng' }, { type: 'block', label: 'Terblok' }, { type: 'post', label: 'Mistar' },
        ].map(item => (
          <span key={item.type} className="flex items-center gap-1.5 bg-pitch-950 px-2.5 py-1 rounded-full border border-white/5">
            <span className="w-2 h-2 rounded-full shadow-lg" style={{ backgroundColor: colorMap[item.type] }} />
            <span className="text-gray-400 font-bold">{item.label}</span>
          </span>
        ))}
      </div>

      <div className="flex justify-between text-[11px] font-black uppercase tracking-wider px-2">
        <span className="text-red-400 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]">{homeTeam} →</span>
        <span className="text-blue-400 drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]">← {awayTeam}</span>
      </div>

      <div className="relative w-full aspect-[16/9] bg-gradient-to-br from-[#0a3d24] via-[#0d4d2e] to-[#082d1a] rounded-2xl border-2 border-emerald-500/30 overflow-hidden shadow-[0_0_30px_rgba(16,185,129,0.15)]">
        <div className="absolute inset-2 border border-emerald-400/40 rounded-sm" />
        <div className="absolute top-2 bottom-2 left-1/2 w-0.5 bg-emerald-400/40 -translate-x-1/2" />
        <div className="absolute top-1/2 left-1/2 w-16 h-16 md:w-24 md:h-24 border border-emerald-400/40 rounded-full -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute top-1/2 left-2 w-8 md:w-12 h-20 md:h-32 border border-emerald-400/40 border-l-0 -translate-y-1/2" />
        <div className="absolute top-1/2 right-2 w-8 md:w-12 h-20 md:h-32 border border-emerald-400/40 border-r-0 -translate-y-1/2" />

        {shotmap.map((shot, idx) => {
          const displayX = shot.home ? 100 - shot.pos.x : shot.pos.x;
          const displayY = shot.pos.y;
          const size = sizeForXg(shot.xg);
          return (
            <div
              key={idx}
              className="absolute rounded-full cursor-pointer transition-transform hover:scale-150 hover:z-20"
              style={{
                left: `${displayX}%`, top: `${displayY}%`, width: `${size}px`, height: `${size}px`,
                transform: 'translate(-50%, -50%)', backgroundColor: colorMap[shot.type] || '#6b7280',
                boxShadow: `0 0 10px ${colorMap[shot.type] || '#6b7280'}`,
                border: '1.5px solid rgba(255,255,255,0.6)',
              }}
              title={`Menit ${shot.min}' • ${shot.type.toUpperCase()} • xG: ${shot.xg.toFixed(2)}`}
            />
          );
        })}
      </div>

      <div className="space-y-1.5 mt-4 max-h-[150px] overflow-y-auto custom-scrollbar pr-2">
        {shotmap.filter(s => s.type === 'goal').map((shot, idx) => (
          <div key={idx} className="flex items-center gap-2 text-xs bg-green-500/10 p-2.5 rounded-lg border border-green-500/30">
            <span className="text-green-400 font-black w-10 text-center">{shot.min}'</span>
            <span className="text-white font-bold">⚽ GOL</span>
            <span className="ml-auto text-gold-400 font-bold bg-black/30 px-2 py-0.5 rounded">xG {shot.xg.toFixed(2)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// TAB 3: MOMENTUM
// ==========================================
function MomentumTab({ momentum, homeTeam, awayTeam }: { momentum: BsdMomentum[]; homeTeam: string; awayTeam: string }) {
  if (!momentum || momentum.length === 0) {
    return <div className="text-center text-gray-500 py-12 text-sm">Data momentum belum tersedia.</div>;
  }

  const maxAbs = Math.max(...momentum.map(m => Math.abs(m.v)), 10);

  return (
    <div className="space-y-4">
      <div className="flex justify-between text-[11px] font-black uppercase tracking-wider px-2">
        <span className="text-red-400 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]">{homeTeam}</span>
        <span className="text-blue-400 drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]">{awayTeam}</span>
      </div>

      <div className="relative h-64 bg-pitch-950 rounded-2xl border border-white/5 overflow-hidden shadow-inner flex">
        <div className="absolute top-1/2 left-0 right-0 h-px bg-white/10 z-10" />
        
        <div className="absolute inset-0 flex">
          {momentum.map((m, idx) => {
            const heightPct = (Math.abs(m.v) / maxAbs) * 50;
            const isHome = m.v >= 0;
            
            return (
              <div key={idx} className="flex-1 relative h-full group">
                <div
                  className={`absolute w-full transition-all duration-300 group-hover:opacity-80 ${
                    isHome 
                      ? 'bottom-1/2 bg-gradient-to-t from-red-600 to-red-400 shadow-[0_0_10px_rgba(239,68,68,0.8)]' 
                      : 'top-1/2 bg-gradient-to-b from-blue-600 to-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.8)]'
                  }`}
                  style={{ height: `${heightPct}%` }}
                >
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black/90 text-white text-[10px] font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                    {m.m}' • {isHome ? homeTeam : awayTeam}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-between text-[10px] text-gray-500 px-2 font-bold">
        <span>0'</span><span>15'</span><span>30'</span><span>HT</span><span>60'</span><span>75'</span><span>90'</span>
      </div>
    </div>
  );
}

// ==========================================
// TAB 4: PER BABAK
// ==========================================
function HalvesTab({ stats, homeTeam, awayTeam }: { stats: BsdMatchStats['stats']; homeTeam: string; awayTeam: string }) {
  const first = stats?.first_half;
  const second = stats?.second_half;

  if (!first?.home || !second?.home) return <div className="text-center text-gray-500 py-12 text-sm">Data per babak belum tersedia.</div>;

  const renderHalf = (title: string, home: BsdTeamStats, away: BsdTeamStats) => (
    <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-5">
      <h4 className="text-[11px] font-black text-gold-500 uppercase tracking-widest mb-4 text-center bg-gold-500/10 py-1.5 rounded-lg border border-gold-500/20">
        {title}
      </h4>
      <StatRow label="Penguasaan" home={home.ball_possession} away={away.ball_possession} isPercent />
      <StatRow label="Tembakan" home={home.total_shots} away={away.total_shots} />
      <StatRow label="Tepat Sasaran" home={home.shots_on_target} away={away.shots_on_target} />
      <StatRow label="xG" home={home.expected_goals} away={away.expected_goals} format={(v) => v.toFixed(2)} />
      <StatRow label="Peluang Besar" home={home.big_chances} away={away.big_chances} />
      <StatRow label="Sudut" home={home.corner_kicks} away={away.corner_kicks} />
      <StatRow label="Pelanggaran" home={home.fouls} away={away.fouls} />
      <StatRow label="Kartu Kuning" home={home.yellow_cards} away={away.yellow_cards} />
    </div>
  );

  return (
    <div className="grid md:grid-cols-2 gap-6 max-h-[550px] overflow-y-auto pr-2 custom-scrollbar">
      {renderHalf("Babak Pertama (0-45')", first.home, first.away!)}
      {renderHalf("Babak Kedua (46-90')", second.home, second.away!)}
    </div>
  );
}

// ==========================================
// TAB 5: TIMELINE xG
// ==========================================
function XgTab({ xgPerMinute, homeTeam, awayTeam }: { xgPerMinute: BsdXgPerMinute[]; homeTeam: string; awayTeam: string }) {
  if (xgPerMinute.length === 0) return <div className="text-center text-gray-500 py-12 text-sm">Data xG timeline belum tersedia.</div>;

  const maxXg = Math.max(...xgPerMinute.map(x => Math.max(x.cum_home, x.cum_away)), 1);
  const finalHome = xgPerMinute[xgPerMinute.length - 1].cum_home;
  const finalAway = xgPerMinute[xgPerMinute.length - 1].cum_away;

  return (
    <div className="space-y-4">
      <div className="flex justify-between text-[11px] font-black uppercase tracking-wider px-2">
        <span className="text-red-400 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]">{homeTeam}</span>
        <span className="text-blue-400 drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]">{awayTeam}</span>
      </div>

      <div className="relative h-64 bg-pitch-950 rounded-2xl border border-white/5 p-4 shadow-inner">
        <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
          {[20, 40, 60, 80].map(y => (
            <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" />
          ))}
          <polyline points={xgPerMinute.map(x => `${(x.m / 90) * 100},${100 - (x.cum_home / maxXg) * 95}`).join(' ')}
            fill="none" stroke="#ef4444" strokeWidth="2" vectorEffect="non-scaling-stroke"
            style={{ filter: 'drop-shadow(0 0 4px rgba(239,68,68,0.6))' }} />
          <polyline points={xgPerMinute.map(x => `${(x.m / 90) * 100},${100 - (x.cum_away / maxXg) * 95}`).join(' ')}
            fill="none" stroke="#3b82f6" strokeWidth="2" vectorEffect="non-scaling-stroke"
            style={{ filter: 'drop-shadow(0 0 4px rgba(59,130,246,0.6))' }} />
        </svg>
      </div>

      <div className="flex justify-between text-[10px] text-gray-500 px-2 font-bold">
        <span>0'</span><span>15'</span><span>30'</span><span>HT</span><span>60'</span><span>75'</span><span>90'</span>
      </div>

      <div className="grid grid-cols-3 gap-4 items-center bg-gradient-to-r from-red-900/20 via-pitch-900 to-blue-900/20 p-5 rounded-2xl border border-white/10 shadow-xl">
        <div className="text-center">
          <div className="text-[10px] text-gray-400 uppercase font-black tracking-wider mb-1">xG {homeTeam}</div>
          <div className="text-3xl font-black text-red-400 drop-shadow-[0_0_12px_rgba(239,68,68,0.6)]">{finalHome.toFixed(2)}</div>
        </div>
        <div className="text-center text-[12px] text-gold-500 font-black">VS</div>
        <div className="text-center">
          <div className="text-[10px] text-gray-400 uppercase font-black tracking-wider mb-1">xG {awayTeam}</div>
          <div className="text-3xl font-black text-blue-400 drop-shadow-[0_0_12px_rgba(59,130,246,0.6)]">{finalAway.toFixed(2)}</div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// TAB 6: PEMAIN
// ==========================================
type SortKey = 
  | 'rating' | 'minutes_played' | 'touches' | 'goals' | 'goal_assist'
  | 'expected_goals' | 'expected_assists' | 'accurate_pass' | 'key_pass'
  | 'ball_carries_count' | 'total_tackle' | 'interception';

type SortDir = 'asc' | 'desc';
type TeamFilter = 'all' | 'home' | 'away';

function PlayersTab({ 
  playerStats, 
  lineups, 
  homeTeam, 
  awayTeam 
}: { 
  playerStats: BsdPlayerStatsResponse | null;
  lineups: BsdLineup | null;
  homeTeam: string;
  awayTeam: string;
}) {
  const [teamFilter, setTeamFilter] = useState<TeamFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('rating');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const allPlayers = lineups?.lineups 
    ? [...lineups.lineups.home.players, ...lineups.lineups.away.players]
    : [];
  const homePlayerIds = new Set(lineups?.lineups?.home.players.map(p => p.id) || []);
  const playerMap = new Map(allPlayers.map(p => [p.id, p]));

  const filtered = useMemo(() => {
    let list = (playerStats?.player_stats || []).filter(p => p.minutes_played > 0);
    if (teamFilter === 'home') list = list.filter(p => homePlayerIds.has(p.player_id));
    if (teamFilter === 'away') list = list.filter(p => !homePlayerIds.has(p.player_id));

    return [...list].sort((a, b) => {
      const aVal = (a as any)[sortKey] ?? -1;
      const bVal = (b as any)[sortKey] ?? -1;
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDir === 'desc' ? bVal - aVal : aVal - bVal;
      }
      return 0;
    });
  }, [playerStats, teamFilter, sortKey, sortDir]);

  if (!playerStats || playerStats.player_stats.length === 0) {
    return <div className="text-center text-gray-500 py-12 text-sm">Data statistik pemain belum tersedia.</div>;
  }

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(sortDir === 'desc' ? 'asc' : 'desc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const SortIcon = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) return <ArrowUpDown size={10} className="opacity-30" />;
    return sortDir === 'desc' ? <ArrowDown size={10} className="text-gold-500" /> : <ArrowUp size={10} className="text-gold-500" />;
  };

  const Th = ({ label, k, minWidth = 40 }: { label: string; k?: SortKey; minWidth?: number }) => (
    <th 
      className={`px-2 py-2 text-center text-[10px] font-black uppercase tracking-wider text-gray-400 whitespace-nowrap ${k ? 'cursor-pointer hover:text-white transition-colors' : ''}`}
      style={{ minWidth: `${minWidth}px` }}
      onClick={() => k && handleSort(k)}
    >
      <div className="flex items-center justify-center gap-1">
        {label}
        {k && <SortIcon k={k} />}
      </div>
    </th>
  );

  return (
    <div className="space-y-4">
      <div className="flex gap-2 bg-pitch-950 p-1 rounded-xl border border-white/5">
        {[
          { id: 'all' as TeamFilter, label: 'Semua', color: 'from-gold-400 to-gold-600' },
          { id: 'home' as TeamFilter, label: homeTeam, color: 'from-red-500 to-red-700' },
          { id: 'away' as TeamFilter, label: awayTeam, color: 'from-blue-500 to-blue-700' },
        ].map(f => (
          <button
            key={f.id}
            onClick={() => setTeamFilter(f.id)}
            className={`flex-1 px-3 py-2 rounded-lg text-[10px] md:text-xs font-bold transition-all truncate ${
              teamFilter === f.id
                ? `bg-gradient-to-r ${f.color} text-white shadow-lg`
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="bg-pitch-950 p-2.5 rounded-lg border border-white/5 text-center">
          <p className="text-[9px] text-gray-500 uppercase">Total Pemain</p>
          <p className="text-sm font-black text-white">{filtered.length}</p>
        </div>
        <div className="bg-pitch-950 p-2.5 rounded-lg border border-white/5 text-center">
          <p className="text-[9px] text-gray-500 uppercase">Rating Tertinggi</p>
          <p className="text-sm font-black text-gold-400">
            {Math.max(...filtered.map(p => p.rating || 0)).toFixed(1)}
          </p>
        </div>
        <div className="bg-pitch-950 p-2.5 rounded-lg border border-white/5 text-center">
          <p className="text-[9px] text-gray-500 uppercase">Total Gol</p>
          <p className="text-sm font-black text-green-400">
            {filtered.reduce((sum, p) => sum + p.goals, 0)}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-white/5 bg-pitch-950 custom-scrollbar">
        <table className="w-full text-xs">
          <thead className="bg-black/60 border-b border-white/10 sticky top-0 z-10">
            <tr>
              <Th label="#" minWidth={30} />
              <Th label="Pemain" minWidth={140} />
              <Th label="Rating" k="rating" minWidth={55} />
              <Th label="Menit" k="minutes_played" minWidth={50} />
              <Th label="Sentuhan" k="touches" minWidth={65} />
              <Th label="Gol" k="goals" minWidth={40} />
              <Th label="Assist" k="goal_assist" minWidth={50} />
              <Th label="xG" k="expected_goals" minWidth={45} />
              <Th label="xA" k="expected_assists" minWidth={45} />
              <Th label="Umpan" k="accurate_pass" minWidth={65} />
              <Th label="Key P" k="key_pass" minWidth={45} />
              <Th label="Carries" k="ball_carries_count" minWidth={55} />
              <Th label="Tackle" k="total_tackle" minWidth={50} />
              <Th label="Intercept" k="interception" minWidth={65} />
            </tr>
          </thead>
          <tbody>
            {filtered.map((p, idx) => {
              const playerInfo = playerMap.get(p.player_id);
              const name = playerInfo?.short_name || `#${p.player_id}`;
              const position = playerInfo?.position || '?';
              const jersey = playerInfo?.jersey_number;
              const isHome = homePlayerIds.has(p.player_id);
              const isTopPerformer = (p.rating ?? 0) >= 8;

              return (
                <tr 
                  key={p.player_id} 
                  className={`border-b border-white/5 hover:bg-white/[0.03] transition-colors ${
                    isTopPerformer ? 'bg-gold-500/5' : ''
                  }`}
                >
                  <td className="px-2 py-2 text-center text-[10px] text-gray-500 font-bold">{idx + 1}</td>
                  <td className="px-2 py-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-1 h-8 rounded ${isHome ? 'bg-red-500' : 'bg-blue-500'}`} />
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">
                          {isTopPerformer && <Star size={10} className="inline text-gold-500 mr-1" />}
                          {jersey && <span className="text-gold-400 text-[10px] mr-1">#{jersey}</span>}
                          {name}
                        </p>
                        <p className={`text-[9px] ${isHome ? 'text-red-400' : 'text-blue-400'}`}>
                          {position} • {isHome ? homeTeam : awayTeam}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-2 text-center">
                    <span className={`inline-flex items-center justify-center w-8 h-6 rounded font-black text-xs ${
                      (p.rating ?? 0) >= 8 ? 'bg-green-500/20 text-green-400' :
                      (p.rating ?? 0) >= 7 ? 'bg-gold-500/20 text-gold-400' :
                      (p.rating ?? 0) >= 6 ? 'bg-gray-500/20 text-gray-300' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      {p.rating?.toFixed(1) ?? '-'}
                    </span>
                  </td>
                  <td className="px-2 py-2 text-center text-gray-300 font-bold text-[11px]">{p.minutes_played}'</td>
                  <td className="px-2 py-2 text-center text-white font-bold">{p.touches}</td>
                  <td className="px-2 py-2 text-center">
                    {p.goals > 0 ? <span className="text-green-400 font-black">{p.goals}</span> : <span className="text-gray-600">-</span>}
                  </td>
                  <td className="px-2 py-2 text-center">
                    {p.goal_assist > 0 ? <span className="text-gold-400 font-black">{p.goal_assist}</span> : <span className="text-gray-600">-</span>}
                  </td>
                  <td className="px-2 py-2 text-center text-blue-300 text-[11px]">
                    {p.expected_goals !== null ? p.expected_goals.toFixed(2) : '-'}
                  </td>
                  <td className="px-2 py-2 text-center text-blue-300 text-[11px]">
                    {p.expected_assists !== null ? p.expected_assists.toFixed(2) : '-'}
                  </td>
                  <td className="px-2 py-2 text-center text-[11px]">
                    <span className="text-white font-bold">{p.accurate_pass}</span>
                    <span className="text-gray-600">/{p.total_pass}</span>
                  </td>
                  <td className="px-2 py-2 text-center">
                    {p.key_pass > 0 ? <span className="text-gold-400 font-bold">{p.key_pass}</span> : <span className="text-gray-600">-</span>}
                  </td>
                  <td className="px-2 py-2 text-center text-[11px]">
                    <span className="text-purple-400 font-bold">{p.ball_carries_count}</span>
                    {p.progressive_ball_carries_count > 0 && (
                      <span className="text-green-400 text-[9px] ml-0.5">+{p.progressive_ball_carries_count}</span>
                    )}
                  </td>
                  <td className="px-2 py-2 text-center text-[11px]">
                    <span className="text-white font-bold">{p.won_tackle}</span>
                    <span className="text-gray-600">/{p.total_tackle}</span>
                  </td>
                  <td className="px-2 py-2 text-center">
                    {p.interception > 0 ? <span className="text-cyan-400 font-bold">{p.interception}</span> : <span className="text-gray-600">-</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-3 justify-center text-[10px] text-gray-500 pt-2">
        <span className="flex items-center gap-1"><Star size={10} className="text-gold-500" /> Rating ≥ 8.0 (Top Performer)</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> {homeTeam}</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" /> {awayTeam}</span>
        <span>Klik header kolom untuk sortir</span>
      </div>
    </div>
  );
}