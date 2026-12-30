'use client';

import { useMemo } from 'react';
import { Trophy } from 'lucide-react';

type Props = {
  standings: any;
  homeTeamName: string;
  awayTeamName: string;
};

type Row = {
  position: number;
  team: string;
  team_logo?: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  form?: string;
};

function num(v: any, def = 0): number {
  if (v == null) return def;
  const n = typeof v === 'number' ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : def;
}

function normalize(input: any): Row[] {
  if (!input) return [];
  const list =
    input.standings ||
    input.table ||
    input.rows ||
    input.data ||
    (Array.isArray(input) ? input : []);

  if (!Array.isArray(list)) return [];

  return list
    .map((r: any, idx: number) => {
      const team = r.team?.name || r.team_name || r.name || r.team || '—';
      return {
        position: num(r.position ?? r.rank ?? idx + 1, idx + 1),
        team,
        team_logo:
          r.team?.logo ||
          r.team?.logo_url ||
          r.team_logo ||
          r.logo ||
          r.logo_url,
        played: num(r.played ?? r.mp ?? r.matches ?? r.games),
        won: num(r.won ?? r.w ?? r.wins),
        drawn: num(r.drawn ?? r.d ?? r.draws),
        lost: num(r.lost ?? r.l ?? r.losses),
        gf: num(r.goals_for ?? r.gf ?? r.scored ?? r.for),
        ga: num(r.goals_against ?? r.ga ?? r.conceded ?? r.against),
        gd: num(r.goal_diff ?? r.gd ?? r.diff),
        points: num(r.points ?? r.pts ?? r.p),
        form: r.form || r.last_5 || r.last5,
      };
    })
    .sort((a, b) => a.position - b.position);
}

function zoneBy(pos: number, total: number): 'ucl' | 'uel' | 'uecl' | 'releg' | 'mid' {
  if (pos <= 4) return 'ucl';
  if (pos === 5) return 'uel';
  if (pos === 6) return 'uecl';
  if (pos >= total - 2) return 'releg';
  return 'mid';
}

const ZONE_BORDER: Record<string, string> = {
  ucl: 'before:bg-emerald-500',
  uel: 'before:bg-blue-500',
  uecl: 'before:bg-cyan-500',
  releg: 'before:bg-red-500',
  mid: 'before:bg-transparent',
};

function posBadge(pos: number) {
  if (pos === 1)
    return 'bg-gradient-to-br from-yellow-300 via-yellow-400 to-yellow-600 text-black shadow-[0_0_14px_rgba(250,204,21,0.8)] ring-2 ring-yellow-200/50';
  if (pos === 2)
    return 'bg-gradient-to-br from-slate-200 to-slate-400 text-black ring-1 ring-slate-100/30';
  if (pos === 3)
    return 'bg-gradient-to-br from-amber-600 to-amber-800 text-white ring-1 ring-amber-300/30';
  if (pos <= 4)
    return 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
  if (pos === 5)
    return 'bg-blue-500/20 text-blue-300 border border-blue-500/40';
  if (pos === 6)
    return 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40';
  return 'bg-white/5 text-gray-300 border border-white/10';
}

function formClass(ch: string) {
  const c = ch.toUpperCase();
  if (c === 'W')
    return 'bg-emerald-500 text-black shadow-[0_0_8px_rgba(16,185,129,0.7)]';
  if (c === 'D')
    return 'bg-yellow-500 text-black shadow-[0_0_8px_rgba(234,179,8,0.6)]';
  if (c === 'L')
    return 'bg-red-500 text-white shadow-[0_0_8px_rgba(239,68,68,0.6)]';
  return 'bg-gray-700 text-gray-300';
}

export default function StandingsTable({
  standings,
  homeTeamName,
  awayTeamName,
}: Props) {
  const rows = useMemo(() => normalize(standings), [standings]);

  if (!rows.length) {
    return (
      <p className="text-sm text-gray-400 italic">
        Klasemen belum tersedia.
      </p>
    );
  }

  const total = rows.length;
  const homeLc = homeTeamName.toLowerCase();
  const awayLc = awayTeamName.toLowerCase();
  const maxPoints = Math.max(...rows.map((r) => r.points), 1);

  return (
    <div>
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 mb-4 text-[10px]">
        <LegendDot color="bg-emerald-500" label="Liga Champions" />
        <LegendDot color="bg-blue-500" label="Europa League" />
        <LegendDot color="bg-cyan-500" label="Conference League" />
        <LegendDot color="bg-red-500" label="Degradasi" />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-gradient-to-b from-pitch-950/70 to-pitch-950/30 shadow-2xl">
        <table className="w-full text-xs">
          <thead className="bg-pitch-950/95 backdrop-blur-sm">
            <tr className="text-gray-400 uppercase text-[10px] tracking-widest">
              <th className="py-3 px-2 text-center w-14">#</th>
              <th className="py-3 px-3 text-left">Tim</th>
              <th className="py-3 px-2 text-center w-10">MP</th>
              <th className="py-3 px-2 text-center w-10">W</th>
              <th className="py-3 px-2 text-center w-10">D</th>
              <th className="py-3 px-2 text-center w-10">L</th>
              <th className="py-3 px-2 text-center w-14">GD</th>
              <th className="py-3 px-2 text-center w-24">Poin</th>
              <th className="py-3 px-2 text-center w-28 hidden md:table-cell">
                Form
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const isHome = r.team.toLowerCase() === homeLc;
              const isAway = r.team.toLowerCase() === awayLc;
              const highlight = isHome || isAway;
              const zone = zoneBy(r.position, total);
              const pointsPct = Math.round((r.points / maxPoints) * 100);

              return (
                <tr
                  key={r.team + r.position}
                  className={`relative border-t border-white/5 transition-all duration-200 group before:content-[''] before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1 before:transition-all ${
                    ZONE_BORDER[zone]
                  } ${
                    highlight
                      ? isHome
                        ? 'bg-red-500/15 hover:bg-red-500/25'
                        : 'bg-blue-500/15 hover:bg-blue-500/25'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <td className="py-2.5 px-2 text-center">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-md text-[11px] font-black ${posBadge(
                        r.position
                      )}`}
                    >
                      {r.position === 1 ? <Trophy size={12} /> : r.position}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2 min-w-0">
                      {r.team_logo ? (
                        <img
                          src={r.team_logo}
                          alt={r.team}
                          className="w-5 h-5 object-contain shrink-0"
                        />
                      ) : (
                        <div className="w-5 h-5 rounded-full bg-white/5 border border-white/10 shrink-0" />
                      )}
                      <span
                        className={`font-semibold truncate ${
                          isHome
                            ? 'text-red-300'
                            : isAway
                            ? 'text-blue-300'
                            : 'text-white group-hover:text-gold-300 transition-colors'
                        }`}
                      >
                        {r.team}
                      </span>
                      {isHome && (
                        <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-red-500/40 text-red-100 shrink-0 animate-pulse">
                          HOME
                        </span>
                      )}
                      {isAway && (
                        <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-blue-500/40 text-blue-100 shrink-0 animate-pulse">
                          AWAY
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-center text-gray-300 tabular-nums">
                    {r.played}
                  </td>
                  <td className="py-2.5 px-2 text-center text-emerald-300 tabular-nums font-bold">
                    {r.won}
                  </td>
                  <td className="py-2.5 px-2 text-center text-yellow-300 tabular-nums">
                    {r.drawn}
                  </td>
                  <td className="py-2.5 px-2 text-center text-red-300 tabular-nums">
                    {r.lost}
                  </td>
                  <td
                    className={`py-2.5 px-2 text-center tabular-nums font-bold ${
                      r.gd > 0
                        ? 'text-emerald-300'
                        : r.gd < 0
                        ? 'text-red-300'
                        : 'text-gray-400'
                    }`}
                  >
                    {r.gd > 0 ? `+${r.gd}` : r.gd}
                  </td>
                  <td className="py-2.5 px-2">
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden min-w-[28px]">
                        <div
                          className="absolute inset-y-0 left-0 bg-gradient-to-r from-gold-500 to-gold-300 rounded-full transition-all duration-500"
                          style={{ width: `${pointsPct}%` }}
                        />
                      </div>
                      <span className="text-sm font-black text-gold-300 tabular-nums min-w-[24px] text-right">
                        {r.points}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-2 hidden md:table-cell">
                    <div className="flex items-center justify-center gap-1">
                      {(r.form || '')
                        .split('')
                        .slice(-5)
                        .map((ch, i) => (
                          <span
                            key={i}
                            className={`w-5 h-5 rounded text-[9px] font-black flex items-center justify-center ${formClass(
                              ch
                            )}`}
                          >
                            {ch.toUpperCase()}
                          </span>
                        ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-gray-400">
      <span
        className={`w-2.5 h-2.5 rounded-full ${color} shadow-[0_0_6px_currentColor]`}
      />{' '}
      {label}
    </span>
  );
}