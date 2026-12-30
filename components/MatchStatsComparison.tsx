'use client';

import { useMemo, useState } from 'react';
import { Clock, Timer, Flag } from 'lucide-react';

type Props = {
  stats: any;
  homeTeamName: string;
  awayTeamName: string;
};

type Period = 'total' | '1H' | '2H';

const STAT_LABELS: Record<string, string> = {
  ball_possession: 'Possession (%)',
  possession: 'Possession (%)',
  shots: 'Shots',
  shots_total: 'Shots',
  shots_on_target: 'Shots on Target',
  shots_on_goal: 'Shots on Target',
  shots_off_target: 'Shots off Target',
  shots_blocked: 'Shots Blocked',
  corners: 'Corners',
  fouls: 'Fouls',
  yellow_cards: 'Yellow Cards',
  yellowcards: 'Yellow Cards',
  red_cards: 'Red Cards',
  redcards: 'Red Cards',
  offsides: 'Offsides',
  attacks: 'Attacks',
  dangerous_attacks: 'Dangerous Attacks',
  passes: 'Passes',
  total_passes: 'Total Passes',
  pass_accuracy: 'Pass Accuracy (%)',
  saves: 'Saves',
  throw_ins: 'Throw-ins',
  free_kicks: 'Free Kicks',
  goal_kicks: 'Goal Kicks',
  injuries: 'Injuries',
  substitutions: 'Substitutions',
  tackles: 'Tackles',
  interceptions: 'Interceptions',
};

function labelize(key: string): string {
  if (STAT_LABELS[key]) return STAT_LABELS[key];
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function numeric(v: any): number {
  if (v == null) return 0;
  if (typeof v === 'number') return v;
  const n = parseFloat(String(v).replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function pickPair(
  obj: any
): { home: Record<string, any>; away: Record<string, any> } | null {
  if (!obj) return null;
  if (Array.isArray(obj)) {
    const home: Record<string, any> = {};
    const away: Record<string, any> = {};
    for (const row of obj) {
      if (!row || !row.type) continue;
      if (row.team === 'home' || row.is_home === true) home[row.type] = row.value;
      else if (row.team === 'away' || row.is_home === false)
        away[row.type] = row.value;
    }
    if (Object.keys(home).length || Object.keys(away).length)
      return { home, away };
    return null;
  }
  if (obj.home || obj.away) {
    return { home: obj.home || {}, away: obj.away || {} };
  }
  return null;
}

function extractPeriod(stats: any, period: Period) {
  if (!stats) return null;
  if (period === 'total') {
    const direct = pickPair(stats);
    if (direct) return direct;
    const nested = pickPair(stats.total) || pickPair(stats.TOTAL);
    if (nested) return nested;
    return null;
  }
  const keys =
    period === '1H'
      ? ['1H', '1st_half', 'first_half', 'firstHalf', '1stHalf', 'h1']
      : ['2H', '2nd_half', 'second_half', 'secondHalf', '2ndHalf', 'h2'];
  for (const k of keys) {
    const p = pickPair(stats[k]);
    if (p) return p;
    if (stats.home?.[k] && stats.away?.[k])
      return { home: stats.home[k], away: stats.away[k] };
  }
  if (stats.periods) {
    const p =
      pickPair(stats.periods[period]) || pickPair(stats.periods[keys[0]]);
    if (p) return p;
  }
  return null;
}

const PERIOD_META: Record<
  Period,
  { label: string; icon: typeof Clock; hint: string }
> = {
  total: { label: 'Full Time', icon: Flag, hint: '90 menit' },
  '1H': { label: 'Babak 1', icon: Timer, hint: '1st Half' },
  '2H': { label: 'Babak 2', icon: Timer, hint: '2nd Half' },
};

export default function MatchStatsComparison({
  stats,
  homeTeamName,
  awayTeamName,
}: Props) {
  const total = useMemo(() => extractPeriod(stats, 'total'), [stats]);
  const firstHalf = useMemo(() => extractPeriod(stats, '1H'), [stats]);
  const secondHalf = useMemo(() => extractPeriod(stats, '2H'), [stats]);

  const has1H = !!(
    firstHalf &&
    (Object.keys(firstHalf.home).length || Object.keys(firstHalf.away).length)
  );
  const has2H = !!(
    secondHalf &&
    (Object.keys(secondHalf.home).length || Object.keys(secondHalf.away).length)
  );
  const hasPeriods = has1H || has2H;

  const [period, setPeriod] = useState<Period>('total');

  const active = useMemo(() => {
    if (period === '1H' && has1H) return firstHalf!;
    if (period === '2H' && has2H) return secondHalf!;
    return total;
  }, [period, total, firstHalf, secondHalf, has1H, has2H]);

  if (
    !active ||
    (!Object.keys(active.home).length && !Object.keys(active.away).length)
  ) {
    return (
      <p className="text-sm text-gray-400 italic">
        Statistik pertandingan belum tersedia.
      </p>
    );
  }

  const keys = Array.from(
    new Set([
      ...Object.keys(active.home || {}),
      ...Object.keys(active.away || {}),
    ])
  );

  return (
    <div>
      {hasPeriods && (
        <>
          {/* Segmented control 1H / 2H */}
          <div className="mb-5 flex justify-center">
            <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-pitch-950/70 border border-white/10 shadow-inner">
              {(['total', '1H', '2H'] as Period[]).map((p) => {
                const disabled =
                  (p === '1H' && !has1H) || (p === '2H' && !has2H);
                const isActive = period === p;
                const meta = PERIOD_META[p];
                const Icon = meta.icon;

                return (
                  <button
                    key={p}
                    disabled={disabled}
                    onClick={() => setPeriod(p)}
                    className={`relative flex flex-col items-center gap-0.5 px-4 md:px-5 py-2 rounded-xl text-[11px] font-bold transition-all duration-300 ${
                      isActive
                        ? 'bg-gradient-to-b from-gold-400 to-gold-600 text-black shadow-[0_0_18px_rgba(234,179,8,0.6)] scale-105'
                        : disabled
                        ? 'text-gray-600 cursor-not-allowed'
                        : 'text-gray-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Icon
                        size={12}
                        className={isActive ? 'text-black' : ''}
                      />
                      <span className="uppercase tracking-wider">
                        {meta.label}
                      </span>
                    </span>
                    <span
                      className={`text-[9px] font-normal ${
                        isActive ? 'text-black/70' : 'text-gray-500'
                      }`}
                    >
                      {disabled ? '—' : meta.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      <div className="flex justify-between items-center text-xs font-bold mb-3">
        <span className="text-red-400 truncate">{homeTeamName}</span>
        <span className="text-blue-400 truncate text-right">{awayTeamName}</span>
      </div>

      <div className="space-y-2.5">
        {keys.map((key) => {
          const hv = numeric(active.home?.[key]);
          const av = numeric(active.away?.[key]);
          const sum = hv + av || 1;
          const hPct = (hv / sum) * 100;
          return (
            <div key={key}>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-bold text-white tabular-nums">{hv}</span>
                <span className="text-gray-400 text-[10px] uppercase tracking-wide">
                  {labelize(key)}
                </span>
                <span className="font-bold text-white tabular-nums">{av}</span>
              </div>
              <div className="h-1.5 rounded-full bg-pitch-950 overflow-hidden flex">
                <div
                  className="h-full bg-gradient-to-r from-red-500 to-red-400"
                  style={{ width: `${hPct}%` }}
                />
                <div
                  className="h-full bg-gradient-to-r from-blue-400 to-blue-500"
                  style={{ width: `${100 - hPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}