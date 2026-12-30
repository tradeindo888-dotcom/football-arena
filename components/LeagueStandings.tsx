'use client';

import { Trophy } from 'lucide-react';

type StandingsRow = {
  position: number;
  team: string;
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

type StandingsTable = {
  title?: string;
  rows: StandingsRow[];
};

function pickNumber(...vals: any[]): number {
  for (const v of vals) {
    if (v === null || v === undefined || v === '') continue;
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

function getTeamName(entry: any): string {
  if (!entry) return '';
  if (typeof entry === 'string') return entry;
  const team = entry.team || entry.club || entry.participant || entry;
  return (
    team.name ||
    team.team_name ||
    team.teamName ||
    team.title ||
    team.short_name ||
    team.shortName ||
    entry.team_name ||
    entry.teamName ||
    entry.name ||
    ''
  );
}

function normalizeRows(rawRows: any[]): StandingsRow[] {
  if (!Array.isArray(rawRows)) return [];

  const rows = rawRows
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return null;
      const team = getTeamName(entry);
      if (!team) return null;

      const all = entry.all || entry.overall || entry.total || {};
      const home = entry.home || {};
      const away = entry.away || {};

      const won =
        pickNumber(entry.won, entry.w, entry.wins, entry.win, all.won, all.wins) ||
        pickNumber(home.won, home.wins) + pickNumber(away.won, away.wins);

      const drawn =
        pickNumber(
          entry.drawn,
          entry.draw,
          entry.d,
          entry.draws,
          entry.ties,
          all.drawn,
          all.draws,
          all.ties
        ) ||
        pickNumber(home.drawn, home.draws) + pickNumber(away.drawn, away.draws);

      const lost =
        pickNumber(
          entry.lost,
          entry.l,
          entry.losses,
          entry.defeats,
          all.lost,
          all.losses
        ) ||
        pickNumber(home.lost, home.losses) + pickNumber(away.lost, away.losses);

      let played = pickNumber(
        entry.played,
        entry.matches_played,
        entry.games_played,
        entry.mp,
        entry.p,
        entry.played_games,
        entry.matches,
        all.played,
        all.matches_played,
        all.games_played
      );
      if (!played && (won || drawn || lost)) {
        played = won + drawn + lost;
      }

      const gf =
        pickNumber(
          entry.goals_for,
          entry.goalsFor,
          entry.gf,
          entry.scored,
          entry.goals_scored,
          all.goals_for,
          all.goals?.for,
          all.goalsFor,
          all.gf
        ) ||
        pickNumber(home.goals_for, home.goals?.for, home.gf) +
          pickNumber(away.goals_for, away.goals?.for, away.gf);

      const ga =
        pickNumber(
          entry.goals_against,
          entry.goalsAgainst,
          entry.ga,
          entry.conceded,
          entry.goals_conceded,
          all.goals_against,
          all.goals?.against,
          all.goalsAgainst,
          all.ga
        ) ||
        pickNumber(home.goals_against, home.goals?.against, home.ga) +
          pickNumber(away.goals_against, away.goals?.against, away.ga);

      let gd = pickNumber(
        entry.goal_diff,
        entry.goalDiff,
        entry.gd,
        entry.goal_difference,
        entry.goalDifference,
        all.goal_diff,
        all.goalDiff,
        all.gd,
        all.goal_difference
      );
      if (!gd && (gf || ga)) {
        gd = gf - ga;
      }

      let points = pickNumber(
        entry.points,
        entry.pts,
        entry.point,
        entry.points_total,
        all.points,
        all.pts,
        all.points_total,
        entry.total?.points
      );
      if (!points && (won || drawn)) {
        points = won * 3 + drawn;
      }

      const position = pickNumber(
        entry.position,
        entry.rank,
        entry.pos,
        entry.place,
        entry.overall_rank,
        entry.order
      );

      const form =
        entry.form ||
        entry.last_5 ||
        entry.last5 ||
        entry.streak ||
        all.form ||
        '';

      return {
        position,
        team,
        played,
        won,
        drawn,
        lost,
        gf,
        ga,
        gd,
        points,
        form: typeof form === 'string' ? form : '',
      };
    })
    .filter(Boolean) as StandingsRow[];

  rows.sort((a, b) => {
    if (a.position && b.position) return a.position - b.position;
    if (b.points !== a.points) return b.points - a.points;
    if (b.gd !== a.gd) return b.gd - a.gd;
    return b.gf - a.gf;
  });

  return rows.map((r, idx) => ({
    ...r,
    position: r.position || idx + 1,
  }));
}

function looksLikeRowArray(arr: any): boolean {
  if (!Array.isArray(arr) || arr.length === 0) return false;
  const first = arr[0];
  if (!first || typeof first !== 'object') return false;
  return !!(
    first.team ||
    first.team_name ||
    first.teamName ||
    first.club ||
    first.participant ||
    first.name
  );
}

function findTablesDeep(
  data: any,
  depth = 0,
  visited = new Set<any>()
): StandingsTable[] {
  if (!data || depth > 8) return [];
  if (typeof data !== 'object') return [];
  if (visited.has(data)) return [];
  visited.add(data);

  if (Array.isArray(data)) {
    // Kalau array of rows langsung
    if (looksLikeRowArray(data)) {
      const rows = normalizeRows(data);
      if (rows.length > 0) return [{ rows }];
    }

    // Array of groups / tables
    const tables: StandingsTable[] = [];
    for (const item of data) {
      if (!item || typeof item !== 'object') continue;
      const subRows =
        item.standings ||
        item.table ||
        item.rows ||
        item.entries ||
        item.results ||
        item.ranking ||
        null;

      if (subRows && looksLikeRowArray(subRows)) {
        const rows = normalizeRows(subRows);
        if (rows.length > 0) {
          tables.push({
            title: item.name || item.group || item.title || item.stage || '',
            rows,
          });
          continue;
        }
      }

      const deep = findTablesDeep(item, depth + 1, visited);
      if (deep.length > 0) {
        // Beri prefix title kalau item punya nama grup
        const groupName = item.name || item.group || item.title || item.stage;
        if (groupName && deep.length === 1 && !deep[0].title) {
          tables.push({ ...deep[0], title: groupName });
        } else {
          tables.push(...deep);
        }
      }
    }
    return tables;
  }

  // Object
  const directRowKeys = [
    'standings',
    'table',
    'league_table',
    'leagueTable',
    'classification',
    'rows',
    'entries',
    'ranking',
    'rankings',
    'results',
    'data',
  ];

  for (const k of directRowKeys) {
    const val = data[k];
    if (!val) continue;

    if (Array.isArray(val)) {
      if (looksLikeRowArray(val)) {
        const rows = normalizeRows(val);
        if (rows.length > 0) {
          return [
            {
              title:
                data.name || data.title || data.group || data.stage || '',
              rows,
            },
          ];
        }
      }
      const nested = findTablesDeep(val, depth + 1, visited);
      if (nested.length > 0) return nested;
    } else if (typeof val === 'object') {
      const nested = findTablesDeep(val, depth + 1, visited);
      if (nested.length > 0) return nested;
    }
  }

  // Cek groups/tables/tournament/league/competition/stage
  const containerKeys = [
    'groups',
    'tables',
    'league',
    'competition',
    'tournament',
    'stage',
    'stages',
    'response',
    'overall',
  ];

  for (const k of containerKeys) {
    const val = data[k];
    if (!val || typeof val !== 'object') continue;
    const nested = findTablesDeep(val, depth + 1, visited);
    if (nested.length > 0) {
      // Beri title dari parent jika belum ada
      const parentTitle = data.name || data.title || '';
      if (parentTitle && nested.length === 1 && !nested[0].title) {
        return [{ ...nested[0], title: parentTitle }];
      }
      return nested;
    }
  }

  // Fallback scan semua key object
  for (const k of Object.keys(data)) {
    const val = data[k];
    if (!val || typeof val !== 'object') continue;
    if (directRowKeys.includes(k) || containerKeys.includes(k)) continue;
    const nested = findTablesDeep(val, depth + 1, visited);
    if (nested.length > 0) return nested;
  }

  return [];
}

function sameTeam(a: string, b: string): boolean {
  const na = String(a || '').trim().toLowerCase();
  const nb = String(b || '').trim().toLowerCase();
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

export default function LeagueStandings({
  standings,
  leagueName,
  homeTeamName,
  awayTeamName,
}: {
  standings: any;
  leagueName?: string;
  homeTeamName: string;
  awayTeamName: string;
}) {
  const tables = findTablesDeep(standings);

  return (
    <div className="card">
      <h2 className="flex items-center gap-2 text-lg font-bold text-white mb-4">
        <Trophy size={18} className="text-gold-500" />
        Klasemen
        {leagueName ? (
          <span className="text-gold-400">• {leagueName}</span>
        ) : null}
      </h2>

      {tables.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 bg-pitch-950/60 p-6 text-center">
          <p className="text-sm font-bold text-gray-300">
            Data klasemen belum tersedia untuk pertandingan/liga ini.
          </p>
          <p className="text-xs text-gray-500 mt-1">
            API tidak mengembalikan tabel klasemen pada endpoint liga maupun event.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {tables.map((table, tIdx) => (
            <div key={tIdx}>
              {table.title && tables.length > 1 && (
                <h3 className="text-sm font-black text-gold-400 uppercase tracking-wide mb-2">
                  {table.title}
                </h3>
              )}

              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full text-xs md:text-sm">
                  <thead>
                    <tr className="bg-pitch-950/80 text-gray-400 uppercase text-[10px] md:text-xs">
                      <th className="px-3 py-2 text-center w-10">#</th>
                      <th className="px-3 py-2 text-left">Tim</th>
                      <th className="px-2 py-2 text-center">M</th>
                      <th className="px-2 py-2 text-center">W</th>
                      <th className="px-2 py-2 text-center">D</th>
                      <th className="px-2 py-2 text-center">L</th>
                      <th className="px-2 py-2 text-center hidden md:table-cell">GF</th>
                      <th className="px-2 py-2 text-center hidden md:table-cell">GA</th>
                      <th className="px-2 py-2 text-center">GD</th>
                      <th className="px-3 py-2 text-center text-gold-400">Poin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((row, idx) => {
                      const isHome = sameTeam(row.team, homeTeamName);
                      const isAway = sameTeam(row.team, awayTeamName);
                      const highlighted = isHome || isAway;

                      return (
                        <tr
                          key={`${row.team}-${row.position}-${idx}`}
                          className={`border-t border-white/5 transition-colors ${
                            highlighted
                              ? isHome
                                ? 'bg-red-500/10 hover:bg-red-500/15'
                                : 'bg-blue-500/10 hover:bg-blue-500/15'
                              : 'hover:bg-white/5'
                          }`}
                        >
                          <td className="px-3 py-2 text-center font-bold text-gray-400">
                            {row.position}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`font-bold truncate ${
                                  highlighted ? 'text-white' : 'text-gray-200'
                                }`}
                              >
                                {row.team || '-'}
                              </span>
                              {isHome && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30 font-bold shrink-0">
                                  HOME
                                </span>
                              )}
                              {isAway && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30 font-bold shrink-0">
                                  AWAY
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-2 py-2 text-center text-gray-300 tabular-nums">
                            {row.played}
                          </td>
                          <td className="px-2 py-2 text-center text-gray-300 tabular-nums">
                            {row.won}
                          </td>
                          <td className="px-2 py-2 text-center text-gray-300 tabular-nums">
                            {row.drawn}
                          </td>
                          <td className="px-2 py-2 text-center text-gray-300 tabular-nums">
                            {row.lost}
                          </td>
                          <td className="px-2 py-2 text-center text-gray-300 tabular-nums hidden md:table-cell">
                            {row.gf}
                          </td>
                          <td className="px-2 py-2 text-center text-gray-300 tabular-nums hidden md:table-cell">
                            {row.ga}
                          </td>
                          <td className="px-2 py-2 text-center text-gray-300 tabular-nums">
                            {row.gd > 0 ? `+${row.gd}` : row.gd}
                          </td>
                          <td className="px-3 py-2 text-center font-black text-gold-400 tabular-nums">
                            {row.points}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}