'use client';

import { Fragment, useMemo, useState } from 'react';
import { Clock, Trophy, Target, Activity } from 'lucide-react';

type Props = {
  playerStats: any;
  homeTeamName: string;
  awayTeamName: string;
};

type Row = {
  id?: string | number;
  name: string;
  position?: string;
  shirt?: number | string;
  rating?: number;
  minutes?: number;
  goals?: number;
  assists?: number;
  shots?: number;
  passes?: number;
  pass_accuracy?: number;
  tackles?: number;
  duels_won?: number;
  yellow?: number;
  red?: number;
  is_sub?: boolean;
};

function num(v: any): number | undefined {
  if (v == null || v === '') return undefined;
  const n =
    typeof v === 'number' ? v : parseFloat(String(v).replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : undefined;
}

function normalizeList(input: any): Row[] {
  const arr = Array.isArray(input)
    ? input
    : input?.players || input?.data || input?.items || [];
  if (!Array.isArray(arr)) return [];
  return arr.map((p: any) => {
    const stats = p.statistics?.[0] || p.stats || p;
    const games = stats.games || {};
    const goals = stats.goals || {};
    const passes = stats.passes || {};
    const tackles = stats.tackles || {};
    const duels = stats.duels || {};
    const cards = stats.cards || {};
    return {
      id: p.player?.id ?? p.id ?? p.player_id,
      name: p.player?.name ?? p.name ?? p.short_name ?? p.player_name ?? '—',
      position: p.player?.position ?? p.position ?? p.pos,
      shirt: p.player?.number ?? p.shirt_number ?? p.jersey_number ?? p.number,
      rating: num(stats.rating ?? p.rating),
      minutes: num(games.minutes ?? stats.minutes),
      goals: num(goals.total ?? stats.goals),
      assists: num(goals.assists ?? stats.assists),
      shots: num(stats.shots?.total ?? stats.shots),
      passes: num(passes.total ?? stats.passes),
      pass_accuracy: num(
        passes.accuracy ?? stats.pass_accuracy ?? stats.passes_accuracy
      ),
      tackles: num(tackles.total ?? stats.tackles),
      duels_won: num(duels.won ?? stats.duels_won),
      yellow: num(cards.yellow ?? stats.yellow_cards),
      red: num(cards.red ?? stats.red_cards),
      is_sub: games.substitute ?? p.is_sub ?? false,
    };
  });
}

function splitByTeam(playerStats: any): { home: Row[]; away: Row[] } {
  if (!playerStats) return { home: [], away: [] };
  if (playerStats.home || playerStats.away) {
    return {
      home: normalizeList(playerStats.home),
      away: normalizeList(playerStats.away),
    };
  }
  if (Array.isArray(playerStats)) {
    const home: any[] = [];
    const away: any[] = [];
    for (const p of playerStats) {
      if (p.is_home === true || p.team === 'home' || p.side === 'home') home.push(p);
      else if (p.is_home === false || p.team === 'away' || p.side === 'away') away.push(p);
    }
    return { home: normalizeList(home), away: normalizeList(away) };
  }
  if (playerStats.home_players || playerStats.away_players) {
    return {
      home: normalizeList(playerStats.home_players),
      away: normalizeList(playerStats.away_players),
    };
  }
  return { home: [], away: [] };
}

function ratingColor(r?: number) {
  if (r == null) return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
  if (r >= 8) return 'text-emerald-300 bg-emerald-500/15 border-emerald-500/40';
  if (r >= 7) return 'text-green-300 bg-green-500/15 border-green-500/40';
  if (r >= 6) return 'text-yellow-300 bg-yellow-500/15 border-yellow-500/40';
  return 'text-red-300 bg-red-500/15 border-red-500/40';
}

/** Style badge menit bermain */
function minutesMeta(min?: number) {
  if (min == null)
    return {
      color: 'text-gray-400 bg-gray-500/10 border-gray-500/20',
      bar: 'from-gray-500 to-gray-600',
      label: '—',
    };
  if (min >= 90)
    return {
      color: 'text-emerald-300 bg-emerald-500/20 border-emerald-500/50',
      bar: 'from-emerald-400 to-emerald-600',
      label: 'Full',
    };
  if (min >= 60)
    return {
      color: 'text-yellow-300 bg-yellow-500/20 border-yellow-500/50',
      bar: 'from-yellow-400 to-yellow-600',
      label: '60+',
    };
  if (min >= 30)
    return {
      color: 'text-orange-300 bg-orange-500/20 border-orange-500/50',
      bar: 'from-orange-400 to-orange-600',
      label: '30+',
    };
  if (min > 0)
    return {
      color: 'text-red-300 bg-red-500/20 border-red-500/50',
      bar: 'from-red-400 to-red-600',
      label: 'Sub',
    };
  return {
    color: 'text-gray-400 bg-gray-500/10 border-gray-500/20',
    bar: 'from-gray-500 to-gray-600',
    label: '—',
  };
}

function SummaryHeader({
  rows,
  accent,
}: {
  rows: Row[];
  accent: 'home' | 'away';
}) {
  const totalMinutes = rows.reduce((a, r) => a + (r.minutes ?? 0), 0);
  const avgRating =
    rows.filter((r) => r.rating != null).length > 0
      ? rows
          .filter((r) => r.rating != null)
          .reduce((a, r) => a + (r.rating ?? 0), 0) /
        rows.filter((r) => r.rating != null).length
      : null;
  const totalGoals = rows.reduce((a, r) => a + (r.goals ?? 0), 0);
  const totalAssists = rows.reduce((a, r) => a + (r.assists ?? 0), 0);
  const color = accent === 'home' ? 'text-red-400' : 'text-blue-400';

  return (
    <div className="flex flex-wrap items-center gap-2 mb-3 text-[10px]">
      <StatChip
        icon={<Clock size={10} />}
        label="Total Menit"
        value={`${totalMinutes}'`}
        colorClass={color}
      />
      {avgRating != null && (
        <StatChip
          icon={<Trophy size={10} />}
          label="Avg Rating"
          value={avgRating.toFixed(2)}
          colorClass="text-gold-400"
        />
      )}
      <StatChip
        icon={<Target size={10} />}
        label="Gol"
        value={String(totalGoals)}
        colorClass="text-emerald-400"
      />
      <StatChip
        icon={<Activity size={10} />}
        label="Assist"
        value={String(totalAssists)}
        colorClass="text-cyan-400"
      />
    </div>
  );
}

function StatChip({
  icon,
  label,
  value,
  colorClass,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  colorClass: string;
}) {
  return (
    <div className="flex items-center gap-1.5 bg-white/5 rounded-lg px-2 py-1 border border-white/10">
      <span className={colorClass}>{icon}</span>
      <span className="text-gray-400 uppercase tracking-wider">{label}</span>
      <span className="font-black text-white tabular-nums">{value}</span>
    </div>
  );
}

function TeamTable({
  rows,
  accent,
}: {
  rows: Row[];
  accent: 'home' | 'away';
}) {
  const [expanded, setExpanded] = useState<string | number | null>(null);
  const color = accent === 'home' ? 'text-red-400' : 'text-blue-400';
  const maxMinutes = Math.max(...rows.map((r) => r.minutes ?? 0), 90);

  if (!rows.length) {
    return (
      <p className="text-xs text-gray-500 italic">
        Data pemain belum tersedia.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[11px]">
        <thead>
          <tr className={`text-left border-b border-white/10 ${color}`}>
            <th className="py-2 pr-2 font-bold">#</th>
            <th className="py-2 pr-2 font-bold">Pemain</th>
            <th className="py-2 pr-2 text-center font-bold">Menit</th>
            <th className="py-2 pr-2 text-center font-bold">G</th>
            <th className="py-2 pr-2 text-center font-bold">A</th>
            <th className="py-2 pr-2 text-center font-bold">Sh</th>
            <th className="py-2 pr-2 text-center font-bold">Pas%</th>
            <th className="py-2 pr-2 text-center font-bold">Rating</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const key = r.id ?? `${r.name}-${i}`;
            const open = expanded === key;
            const hasDetail =
              r.tackles != null ||
              r.duels_won != null ||
              r.passes != null ||
              r.shots != null;
            const mm = minutesMeta(r.minutes);
            const minutesPct = Math.min(
              100,
              ((r.minutes ?? 0) / maxMinutes) * 100
            );

            return (
              <Fragment key={key}>
                <tr
                  onClick={() => hasDetail && setExpanded(open ? null : key)}
                  className={`border-b border-white/5 ${
                    hasDetail ? 'cursor-pointer hover:bg-white/5' : ''
                  }`}
                >
                  <td className="py-2 pr-2 text-gray-500 tabular-nums">
                    {r.shirt ?? '-'}
                  </td>
                  <td className="py-2 pr-2">
                    <span className="font-semibold text-white truncate">
                      {r.name}
                    </span>
                    {r.position && (
                      <span className="text-gray-500 text-[10px] ml-1.5">
                        ({r.position})
                      </span>
                    )}
                  </td>

                  {/* MENIT BERMAIN — kolom utama */}
                  <td className="py-2 pr-2">
                    <div className="flex flex-col items-center gap-1 min-w-[72px]">
                      <div className="flex items-center gap-1.5">
                        <Clock size={11} className="text-gray-400" />
                        <span
                          className={`font-black tabular-nums text-sm ${mm.color
                            .replace('bg-', '')
                            .split(' ')[0]}`}
                        >
                          {r.minutes ?? '—'}
                        </span>
                        <span className="text-[9px] text-gray-500">'</span>
                      </div>
                      <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full bg-gradient-to-r ${mm.bar} transition-all duration-500`}
                          style={{ width: `${minutesPct}%` }}
                        />
                      </div>
                      <span
                        className={`text-[8px] font-black uppercase px-1.5 rounded border ${mm.color}`}
                      >
                        {mm.label}
                      </span>
                    </div>
                  </td>

                  <td className="py-2 pr-2 text-center text-white tabular-nums">
                    {r.goals ?? 0}
                  </td>
                  <td className="py-2 pr-2 text-center text-white tabular-nums">
                    {r.assists ?? 0}
                  </td>
                  <td className="py-2 pr-2 text-center text-gray-300 tabular-nums">
                    {r.shots ?? '-'}
                  </td>
                  <td className="py-2 pr-2 text-center text-gray-300 tabular-nums">
                    {r.pass_accuracy != null
                      ? `${Math.round(r.pass_accuracy)}%`
                      : '-'}
                  </td>
                  <td className="py-2 pr-2 text-center">
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold border ${ratingColor(
                        r.rating
                      )}`}
                    >
                      {r.rating != null ? r.rating.toFixed(1) : '-'}
                    </span>
                  </td>
                </tr>

                {open && (
                  <tr className="bg-pitch-950/40">
                    <td colSpan={8} className="py-2 px-3">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[10px]">
                        <StatMini label="Tackles" value={r.tackles} />
                        <StatMini label="Duels Won" value={r.duels_won} />
                        <StatMini label="Passes" value={r.passes} />
                        <StatMini label="Shots" value={r.shots} />
                        <StatMini label="Yellow" value={r.yellow} />
                        <StatMini label="Red" value={r.red} />
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function StatMini({ label, value }: { label: string; value: any }) {
  return (
    <div className="flex items-center justify-between bg-white/5 rounded px-2 py-1">
      <span className="text-gray-400">{label}</span>
      <span className="text-white font-bold tabular-nums">{value ?? '-'}</span>
    </div>
  );
}

export default function PlayerStatsSection({
  playerStats,
  homeTeamName,
  awayTeamName,
}: Props) {
  const { home, away } = useMemo(() => splitByTeam(playerStats), [playerStats]);

  if (!home.length && !away.length) {
    return (
      <p className="text-sm text-gray-400 italic">
        Statistik pemain belum tersedia.
      </p>
    );
  }

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div>
        <h3 className="text-sm font-bold text-red-400 mb-2 truncate">
          {homeTeamName}
        </h3>
        <SummaryHeader rows={home} accent="home" />
        <TeamTable rows={home} accent="home" />
      </div>
      <div>
        <h3 className="text-sm font-bold text-blue-400 mb-2 truncate">
          {awayTeamName}
        </h3>
        <SummaryHeader rows={away} accent="away" />
        <TeamTable rows={away} accent="away" />
      </div>
    </div>
  );
}