'use client';

import { Fragment, useMemo, useState } from 'react';
import {
  BarChart3,
  Users,
  Trophy,
  Activity,
  ArrowUpDown,
  ChevronRight,
  Target,
  Search,
  Footprints,
  Crosshair,
  Info,
  Clock,
} from 'lucide-react';

/* ================================ TYPES ================================ */

type StatCategory =
  | 'ringkasan'
  | 'serangan'
  | 'umpan'
  | 'pertahanan'
  | 'kiper'
  | 'disiplin'
  | 'lainnya';

type TeamStatItem = {
  type: string;
  label: string;
  category: StatCategory;
  description?: string;
  home: number;
  away: number;
  homeDisplay: string;
  awayDisplay: string;
  isPercentage: boolean;
  homePct: number;
  awayPct: number;
  estimated?: boolean;
  derived?: boolean;
};

type RawPair = {
  type: string;
  home: any;
  away: any;
  period: string;
  estimated?: boolean;
  derived?: boolean;
};

type StatEntry = {
  home: number | null;
  away: number | null;
  isPct: boolean;
  rawType: string;
  estimated?: boolean;
  derived?: boolean;
};

type PeriodMap = Map<string, StatEntry>;

type PlayerStatRow = {
  id: string;
  name: string;
  team: string;
  isHome: boolean;
  position: string;
  jerseyNumber?: string | number;
  isStarter: boolean;
  minutes: number;
  rating: number | null;
  goals: number;
  assists: number;
  xg: number | null;
  xa: number | null;
  shots: number;
  shotsOnTarget: number;
  bigChancesMissed: number;
  hitWoodwork: number;
  touches: number;
  touchesInBox: number;
  passes: number;
  accuratePasses: number;
  passAccuracy: number | null;
  keyPasses: number;
  crossesAccurate: number;
  longBallsAccurate: number;
  dribblesWon: number;
  dribblesAttempted: number;
  duelsWon: number;
  duelsTotal: number;
  groundDuelsWon: number;
  aerialDuelsWon: number;
  tackles: number;
  tacklesWon: number;
  interceptions: number;
  clearances: number;
  blocks: number;
  ballRecoveries: number;
  foulsCommitted: number;
  foulsDrawn: number;
  offsides: number;
  yellowCards: number;
  redCards: number;
  saves: number;
  goalsConceded: number;
  penaltiesSaved: number;
  raw: Record<string, any>;
};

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
  form: string;
  homePlayed: number;
  homeWon: number;
  homeDrawn: number;
  homeLost: number;
  homeGf: number;
  homeGa: number;
  awayPlayed: number;
  awayWon: number;
  awayDrawn: number;
  awayLost: number;
  awayGf: number;
  awayGa: number;
  cleanSheets?: number;
  failedToScore?: number;
  xg?: number | null;
  xga?: number | null;
  xpts?: number | null;
  raw: Record<string, any>;
};

type StandingsGroup = { title: string; rows: StandingsRow[] };

/* =========================== HELPERS =========================== */

function num(...vals: any[]): number {
  for (const v of vals) {
    if (v === null || v === undefined || v === '') continue;
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

function numNullable(...vals: any[]): number | null {
  for (const v of vals) {
    if (v === null || v === undefined || v === '') continue;
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function parseNumeric(val: any): { num: number | null; isPct: boolean } {
  if (val === null || val === undefined || val === '') return { num: null, isPct: false };
  if (typeof val === 'string') {
    const s = val.trim();
    const isPct = s.endsWith('%');
    const n = Number(s.replace('%', '').trim());
    return { num: Number.isFinite(n) ? n : null, isPct };
  }
  if (typeof val === 'number') return { num: val, isPct: false };
  if (typeof val === 'object' && val !== null) {
    if ('value' in val) return parseNumeric((val as any).value);
    if ('total' in val) return parseNumeric((val as any).total);
    if ('percentage' in val) return parseNumeric(`${(val as any).percentage}%`);
  }
  return { num: null, isPct: false };
}

function isScalarish(v: any): boolean {
  return parseNumeric(v).num !== null;
}

function formatStatValue(n: number, isPct: boolean): string {
  const s = Number.isInteger(n) ? String(n) : n.toFixed(1);
  return isPct ? `${s}%` : s;
}

function humanizeKey(key: string): string {
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function sameTeam(a: string, b: string): boolean {
  const na = String(a || '').trim().toLowerCase();
  const nb = String(b || '').trim().toLowerCase();
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

function sanitizeType(t: string): string {
  return String(t || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function pickPlayerNameOf(p: any): string {
  if (!p) return '';
  if (typeof p === 'string') return p;
  return (
    p.player?.name || p.player?.short_name || p.short_name || p.name ||
    p.player_name || p.display_name || ''
  );
}

/* =========================== CANONICAL STAT DEFS =========================== */

type StatDef = {
  canonical: string;
  label: string;
  category: StatCategory;
  desc?: string;
  isPct?: boolean;
  aliases: string[];
};

const STAT_DEFS: StatDef[] = [
  { canonical: 'possession', label: 'Penguasaan Bola', category: 'ringkasan', desc: 'Persentase penguasaan bola', isPct: true, aliases: ['possession', 'ball_possession', 'possession_percentage', 'possession_pct', 'possession_percent', 'ballpossession'] },
  { canonical: 'xg', label: 'Expected Goals (xG)', category: 'ringkasan', desc: 'Kualitas peluang', aliases: ['expected_goals', 'xg', 'expected_goals_xg', 'xg_total'] },
  { canonical: 'xgot', label: 'xG on Target (xGOT)', category: 'ringkasan', aliases: ['xg_on_target', 'xgot', 'expected_goals_on_target'] },
  { canonical: 'xa', label: 'Expected Assists (xA)', category: 'ringkasan', aliases: ['expected_assists', 'xa'] },
  { canonical: 'big_chances', label: 'Peluang Besar', category: 'ringkasan', aliases: ['big_chances', 'big_chances_total', 'bigchances'] },
  { canonical: 'big_chances_created', label: 'Peluang Besar Dibuat', category: 'ringkasan', aliases: ['big_chances_created', 'created_big_chances'] },
  { canonical: 'big_chances_missed', label: 'Peluang Besar Terbuang', category: 'ringkasan', aliases: ['big_chances_missed', 'missed_big_chances'] },

  { canonical: 'attacks', label: 'Total Serangan', category: 'serangan', aliases: ['attacks', 'total_attacks'] },
  { canonical: 'dangerous_attacks', label: 'Serangan Berbahaya', category: 'serangan', aliases: ['dangerous_attacks', 'dangerous_attack'] },
  { canonical: 'counter_attacks', label: 'Serangan Balik', category: 'serangan', aliases: ['counter_attacks'] },
  { canonical: 'fast_breaks', label: 'Serangan Cepat', category: 'serangan', aliases: ['fast_breaks'] },
  { canonical: 'goals', label: 'Gol', category: 'serangan', aliases: ['goals', 'goal', 'score'] },
  { canonical: 'own_goals', label: 'Gol Bunuh Diri', category: 'serangan', aliases: ['own_goals', 'owngoals'] },
  { canonical: 'penalty_goals', label: 'Gol Penalti', category: 'serangan', aliases: ['penalty_goals', 'penalties_scored'] },
  { canonical: 'penalties', label: 'Penalti', category: 'serangan', aliases: ['penalties', 'penalty'] },
  { canonical: 'penalty_missed', label: 'Penalti Gagal', category: 'serangan', aliases: ['penalty_missed', 'missed_penalties'] },
  { canonical: 'shots', label: 'Total Tendangan', category: 'serangan', aliases: ['shots', 'total_shots', 'shots_total', 'shoots', 'shoot'] },
  { canonical: 'shots_on_target', label: 'Shoot on Goal (Tendangan ke Gawang)', category: 'serangan', aliases: ['shots_on_target', 'shots_on', 'shots_on_goal', 'shoot_on_goal', 'shoots_on_goal', 'on_target', 'on_goal'] },
  { canonical: 'shots_off_target', label: 'Tendangan Melenceng', category: 'serangan', aliases: ['shots_off_target', 'shots_off', 'off_target', 'shoot_off_goal'] },
  { canonical: 'shots_blocked', label: 'Tendangan Terblok', category: 'serangan', aliases: ['shots_blocked', 'blocked_shots'] },
  { canonical: 'shots_inside_box', label: 'Tendangan Dalam Kotak', category: 'serangan', aliases: ['shots_inside_box', 'shots_insidebox', 'inside_box_shots'] },
  { canonical: 'shots_outside_box', label: 'Tendangan Luar Kotak', category: 'serangan', aliases: ['shots_outside_box', 'shots_outsidebox', 'outside_box_shots'] },
  { canonical: 'hit_woodwork', label: 'Mengenai Tiang/Gawang', category: 'serangan', aliases: ['hit_woodwork', 'woodwork'] },
  { canonical: 'corners', label: 'Corner (Tendangan Sudut)', category: 'serangan', aliases: ['corners', 'corner_kicks', 'corner', 'total_corners', 'corner_count'] },
  { canonical: 'offsides', label: 'Offside', category: 'serangan', aliases: ['offsides', 'offside'] },
  { canonical: 'touches_in_box', label: 'Sentuhan di Kotak Lawan', category: 'serangan', aliases: ['touches_in_box', 'touches_in_penalty_area'] },
  { canonical: 'shot_accuracy', label: 'Akurasi Tendangan', category: 'serangan', isPct: true, aliases: ['shot_accuracy'] },
  { canonical: 'conversion_rate', label: 'Konversi Gol', category: 'serangan', isPct: true, aliases: ['conversion_rate'] },

  { canonical: 'passes', label: 'Total Umpan', category: 'umpan', aliases: ['passes', 'total_passes', 'passes_total'] },
  { canonical: 'accurate_passes', label: 'Umpan Akurat', category: 'umpan', aliases: ['accurate_passes', 'passes_accurate', 'accurate_passes_total'] },
  { canonical: 'pass_accuracy', label: 'Akurasi Umpan', category: 'umpan', isPct: true, aliases: ['pass_accuracy', 'passing_accuracy', 'pass_accuracy_pct'] },
  { canonical: 'key_passes', label: 'Key Passes', category: 'umpan', aliases: ['key_passes', 'key_passes_total', 'chances_created'] },
  { canonical: 'crosses', label: 'Umpan Silang', category: 'umpan', aliases: ['crosses', 'total_crosses'] },
  { canonical: 'accurate_crosses', label: 'Umpan Silang Akurat', category: 'umpan', aliases: ['accurate_crosses', 'crosses_accurate'] },
  { canonical: 'long_balls', label: 'Umpan Panjang', category: 'umpan', aliases: ['long_balls', 'long_passes'] },
  { canonical: 'accurate_long_balls', label: 'Umpan Panjang Akurat', category: 'umpan', aliases: ['accurate_long_balls', 'accurate_long_passes'] },
  { canonical: 'through_balls', label: 'Umpan Terobosan', category: 'umpan', aliases: ['through_balls'] },
  { canonical: 'final_third_passes', label: 'Umpan ke Sepertiga Akhir', category: 'umpan', aliases: ['final_third_passes'] },
  { canonical: 'passes_into_box', label: 'Umpan ke Kotak Penalti', category: 'umpan', aliases: ['passes_into_box'] },
  { canonical: 'possession_lost', label: 'Kehilangan Bola', category: 'umpan', aliases: ['possession_lost'] },

  { canonical: 'tackles', label: 'Tackle', category: 'pertahanan', aliases: ['tackles', 'tackles_total'] },
  { canonical: 'tackles_won', label: 'Tackle Berhasil', category: 'pertahanan', aliases: ['tackles_won', 'successful_tackles'] },
  { canonical: 'tackle_success', label: 'Akurasi Tackle', category: 'pertahanan', isPct: true, aliases: ['tackle_success', 'tackles_success_rate'] },
  { canonical: 'interceptions', label: 'Intersepsi', category: 'pertahanan', aliases: ['interceptions'] },
  { canonical: 'clearances', label: 'Penyapuan', category: 'pertahanan', aliases: ['clearances', 'clearances_total'] },
  { canonical: 'blocks', label: 'Blok', category: 'pertahanan', aliases: ['blocks', 'blocked_passes'] },
  { canonical: 'ball_recoveries', label: 'Rebutan Bola', category: 'pertahanan', aliases: ['ball_recoveries', 'recoveries'] },
  { canonical: 'duels_won', label: 'Duel Dimenangkan', category: 'pertahanan', aliases: ['duels_won', 'duels_success', 'duels_won_total'] },
  { canonical: 'duels_total', label: 'Total Duel', category: 'pertahanan', aliases: ['duels_total', 'total_duels'] },
  { canonical: 'ground_duels_won', label: 'Duel Darat Dimenangkan', category: 'pertahanan', aliases: ['ground_duels_won'] },
  { canonical: 'aerial_duels_won', label: 'Duel Udara Dimenangkan', category: 'pertahanan', aliases: ['aerial_duels_won', 'aerials_won'] },
  { canonical: 'aerial_duels_total', label: 'Total Duel Udara', category: 'pertahanan', aliases: ['aerial_duels_total', 'total_aerials'] },
  { canonical: 'dribbles_won', label: 'Dribel Sukses', category: 'pertahanan', aliases: ['dribbles_won', 'dribbles_completed', 'successful_dribbles'] },
  { canonical: 'dribbles_attempted', label: 'Dribel Dicoba', category: 'pertahanan', aliases: ['dribbles_attempted', 'dribbles'] },
  { canonical: 'dribbled_past', label: 'Dilewati Lawan', category: 'pertahanan', aliases: ['dribbled_past'] },

  { canonical: 'saves', label: 'Penyelamatan', category: 'kiper', aliases: ['saves', 'goalkeeper_saves', 'saves_total'] },
  { canonical: 'saves_inside_box', label: 'Penyelamatan Dalam Kotak', category: 'kiper', aliases: ['saves_inside_box', 'saves_insidebox'] },
  { canonical: 'punches', label: 'Pukulan Bola (Punches)', category: 'kiper', aliases: ['punches', 'goalkeeper_punches'] },
  { canonical: 'high_claims', label: 'Tangkapan Udara', category: 'kiper', aliases: ['high_claims', 'catches'] },
  { canonical: 'goal_kicks', label: 'Goal Kick', category: 'kiper', aliases: ['goal_kicks', 'goalkicks'] },
  { canonical: 'penalties_saved', label: 'Penalti Diselamatkan', category: 'kiper', aliases: ['penalties_saved'] },
  { canonical: 'goals_conceded', label: 'Gol Kemasukan', category: 'kiper', aliases: ['goals_conceded', 'conceded'] },

  { canonical: 'fouls', label: 'Pelanggaran (Fouls)', category: 'disiplin', aliases: ['fouls', 'fouls_committed', 'team_fouls', 'total_fouls'] },
  { canonical: 'fouls_drawn', label: 'Dikelanggar', category: 'disiplin', aliases: ['fouls_drawn', 'was_fouled'] },
  { canonical: 'yellow_cards', label: 'Kartu Kuning', category: 'disiplin', aliases: ['yellow_cards', 'yellowcards', 'yellow_card', 'yellow'] },
  { canonical: 'red_cards', label: 'Kartu Merah', category: 'disiplin', aliases: ['red_cards', 'redcards', 'red_card', 'red'] },
  { canonical: 'second_yellow', label: 'Kartu Kuning Kedua', category: 'disiplin', aliases: ['second_yellow', 'second_yellow_cards'] },

  { canonical: 'throw_ins', label: 'Lemparan ke Dalam', category: 'lainnya', aliases: ['throw_ins', 'throwins'] },
  { canonical: 'free_kicks', label: 'Free Kick (Tendangan Bebas)', category: 'lainnya', aliases: ['free_kicks', 'free_kick', 'freekicks', 'free_kicks_total'] },
  { canonical: 'touches', label: 'Total Sentuhan', category: 'lainnya', aliases: ['touches', 'total_touches', 'touches_total'] },
];

const CANONICAL_DEF_MAP: Record<string, StatDef> = {};
const ALIAS_MAP: Record<string, string> = {};
for (const def of STAT_DEFS) {
  CANONICAL_DEF_MAP[def.canonical] = def;
  ALIAS_MAP[sanitizeType(def.canonical)] = def.canonical;
  for (const al of def.aliases) ALIAS_MAP[sanitizeType(al)] = def.canonical;
}

const CORE_METRICS: { type: string; label: string }[] = [
  { type: 'possession', label: 'Penguasaan Bola' },
  { type: 'shots', label: 'Total Tendangan' },
  { type: 'shots_on_target', label: 'Shoot on Goal' },
  { type: 'shots_off_target', label: 'Tendangan Melenceng' },
  { type: 'corners', label: 'Corner' },
  { type: 'fouls', label: 'Pelanggaran' },
  { type: 'free_kicks', label: 'Free Kick' },
  { type: 'offsides', label: 'Offside' },
  { type: 'yellow_cards', label: 'Kartu Kuning' },
  { type: 'red_cards', label: 'Kartu Merah' },
  { type: 'saves', label: 'Penyelamatan' },
  { type: 'passes', label: 'Total Umpan' },
  { type: 'accurate_passes', label: 'Umpan Akurat' },
  { type: 'pass_accuracy', label: 'Akurasi Umpan' },
  { type: 'xg', label: 'Expected Goals (xG)' },
  { type: 'big_chances', label: 'Peluang Besar' },
  { type: 'attacks', label: 'Total Serangan' },
  { type: 'dangerous_attacks', label: 'Serangan Berbahaya' },
];

const CORE_SET = new Set(CORE_METRICS.map((m) => m.type));

/* =========================== PERIOD DETECTION =========================== */

function detectPeriodFromKey(key: string): string | null {
  const k = sanitizeType(key);
  if (!k) return null;
  if (['1h', 'first_half', 'firsthalf', '1st_half', '1sthalf', 'ht', 'half_time', 'halftime', 'period_1', 'period1', 'p1', 'first'].includes(k)) return '1H';
  if (['2h', 'second_half', 'secondhalf', '2nd_half', '2ndhalf', 'period_2', 'period2', 'p2', 'second'].includes(k)) return '2H';
  if (k.includes('extra') || k === 'et' || k.includes('extra_time')) return 'ET';
  if (k.includes('penalt') || k === 'pen' || k === 'pens' || k === 'shootout') return 'PEN';
  if (['ft', 'full_time', 'fulltime', 'full', 'total', 'all', 'overall', 'match', 'full_match'].includes(k)) return 'FT';
  return null;
}

function detectPeriodFromString(s: string): string | null {
  if (!s) return null;
  const k = sanitizeType(s);
  if (!k) return null;
  if (k.includes('first') || k === '1h' || k.includes('1st') || k === 'ht' || k.includes('halftime') || k === 'half1') return '1H';
  if (k.includes('second') || k === '2h' || k.includes('2nd') || k === 'half2') return '2H';
  if (k.includes('extra') || k === 'et') return 'ET';
  if (k.includes('penalt') || k === 'pen' || k === 'pens') return 'PEN';
  return null;
}

const PERIOD_LABELS: Record<string, string> = {
  FT: 'Full Time',
  '1H': 'Babak 1',
  '2H': 'Babak 2',
  ET: 'Extra Time',
  PEN: 'Penalti',
};

const PERIOD_ORDER = ['FT', '1H', '2H', 'ET', 'PEN'];

/* =========================== COLLECT RAW PAIRS =========================== */

function extractFromStatItem(item: any): { type: string; home: any; away: any } | null {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  const type = item.type || item.key || item.name || item.stat || item.label || item.title || item.metric || '';
  if (!type) return null;
  const home = item.home ?? item.home_value ?? item.homeValue ?? item.local ?? item.home_team ?? item.homeTeam ?? item.team_home ?? item.h ?? (Array.isArray(item.values) ? item.values[0] : undefined);
  const away = item.away ?? item.away_value ?? item.awayValue ?? item.visitor ?? item.away_team ?? item.awayTeam ?? item.team_away ?? item.a ?? (Array.isArray(item.values) ? item.values[1] : undefined);
  if (home === undefined && away === undefined) return null;
  return { type: String(type), home, away };
}

function isDirectPairObject(v: any): boolean {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const homeKeys = ['home', 'home_value', 'homeValue', 'local', 'h', 'team_home'];
  const awayKeys = ['away', 'away_value', 'awayValue', 'visitor', 'a', 'team_away'];
  let hv: any, av: any;
  for (const k of homeKeys) if (k in v) { hv = v[k]; break; }
  for (const k of awayKeys) if (k in v) { av = v[k]; break; }
  if (hv === undefined || av === undefined) return false;
  return isScalarish(hv) && isScalarish(av);
}

const EXCLUDED_STAT_KEYS = new Set([
  'team', 'team_id', 'team_name', 'id', 'name', 'logo', 'country', 'formation',
  'coach', 'coach_name', 'substitution', 'player', 'player_id',
]);

function collectRawPairsByPeriod(root: any): Record<string, RawPair[]> {
  const pairsByPeriod: Record<string, RawPair[]> = {};
  const push = (type: string, home: any, away: any, period: string, estimated?: boolean, derived?: boolean) => {
    const t = String(type || '').trim();
    if (!t) return;
    if (EXCLUDED_STAT_KEYS.has(t.toLowerCase())) return;
    if (!pairsByPeriod[period]) pairsByPeriod[period] = [];
    pairsByPeriod[period].push({ type: t, home, away, period, estimated, derived });
  };
  const visited = new Set<any>();

  const walk = (node: any, period: string) => {
    if (!node || typeof node !== 'object') return;
    if (visited.has(node)) return;
    visited.add(node);

    /* FIX: handle top-level { home: {...stats}, away: {...stats} } */
    if (!Array.isArray(node) && typeof node === 'object') {
      const hObj = (node as any).home ?? (node as any).home_stats ?? (node as any).homeStats;
      const aObj = (node as any).away ?? (node as any).away_stats ?? (node as any).awayStats;

      if (
        hObj && typeof hObj === 'object' && !Array.isArray(hObj) &&
        aObj && typeof aObj === 'object' && !Array.isArray(aObj)
      ) {
        let extracted = 0;
        const keys = new Set([...Object.keys(hObj), ...Object.keys(aObj)]);
        for (const sk of keys) {
          if (EXCLUDED_STAT_KEYS.has(sk.toLowerCase())) continue;
          const hv = (hObj as any)[sk];
          const av = (aObj as any)[sk];
          if (isScalarish(hv) || isScalarish(av)) {
            push(sk, hv, av, period);
            extracted++;
          }
        }
        if (extracted > 0) return;
      }
    }

    if (Array.isArray(node)) {
      for (const item of node) {
        if (!item || typeof item !== 'object') continue;
        let itemPeriod = period;
        const pField = item.period ?? item.half ?? item.period_name ?? item.half_name ?? item.periodName ?? item.halfName ?? item.time;
        if (pField != null) {
          const dp = detectPeriodFromString(String(pField));
          if (dp) itemPeriod = dp;
        }
        const flags = { estimated: Boolean(item.estimated), derived: Boolean(item.derived) };
        const extracted = extractFromStatItem(item);
        if (extracted) {
          push(extracted.type, extracted.home, extracted.away, itemPeriod, flags.estimated, flags.derived);
          continue;
        }
        walk(item, itemPeriod);
      }
      for (const key of Object.keys(node)) {
        if (/^\d+$/.test(key)) continue;
        const val = (node as any)[key];
        if (!val || typeof val !== 'object') continue;
        const dp = detectPeriodFromKey(key);
        walk(val, dp ?? period);
      }
      return;
    }

    const extracted = extractFromStatItem(node);
    if (extracted && !('home' in node && typeof node.home === 'object')) {
      let itemPeriod = period;
      const pField = node.period ?? node.half ?? node.period_name ?? node.half_name ?? node.time;
      if (pField != null) {
        const dp = detectPeriodFromString(String(pField));
        if (dp) itemPeriod = dp;
      }
      push(extracted.type, extracted.home, extracted.away, itemPeriod, Boolean(node.estimated), Boolean(node.derived));
      return;
    }

    for (const [key, val] of Object.entries(node)) {
      if (!val || typeof val !== 'object') continue;
      const keyPeriod = detectPeriodFromKey(key);
      if (Array.isArray(val)) { walk(val, keyPeriod ?? period); continue; }
      if (isDirectPairObject(val)) {
        const h = (val as any).home ?? (val as any).home_value ?? (val as any).homeValue ?? (val as any).local ?? (val as any).h;
        const a = (val as any).away ?? (val as any).away_value ?? (val as any).awayValue ?? (val as any).visitor ?? (val as any).a;
        push(key, h, a, keyPeriod ?? period, Boolean((val as any).estimated), Boolean((val as any).derived));
        continue;
      }
      const hObj = (val as any).home ?? (val as any).home_stats ?? (val as any).homeStats;
      const aObj = (val as any).away ?? (val as any).away_stats ?? (val as any).awayStats;
      if (hObj && aObj && typeof hObj === 'object' && typeof aObj === 'object' && !Array.isArray(hObj) && !Array.isArray(aObj)) {
        const keys = new Set([...Object.keys(hObj), ...Object.keys(aObj)]);
        for (const sk of keys) {
          if (EXCLUDED_STAT_KEYS.has(sk.toLowerCase())) continue;
          const hv = (hObj as any)[sk];
          const av = (aObj as any)[sk];
          if (isScalarish(hv) || isScalarish(av)) {
            const skPeriod = detectPeriodFromKey(sk) ?? keyPeriod ?? period;
            push(sk, hv, av, skPeriod);
          }
        }
        continue;
      }
      walk(val, keyPeriod ?? period);
    }
  };

  walk(root, 'FT');
  return pairsByPeriod;
}

/* =========================== BUILD PERIOD MAPS =========================== */

function bestEntry(
  prev: StatEntry | undefined,
  nextVal: { home: number | null; away: number | null },
  isPct: boolean,
  rawType: string,
  estimated?: boolean,
  derived?: boolean
): StatEntry {
  if (!prev) return { home: nextVal.home, away: nextVal.away, isPct, rawType, estimated, derived };
  const prevScore = (prev.home !== null && prev.home !== 0 ? 2 : 0) + (prev.away !== null && prev.away !== 0 ? 2 : 0) + (prev.home !== null ? 1 : 0) + (prev.away !== null ? 1 : 0);
  const nextScore = (nextVal.home !== null && nextVal.home !== 0 ? 2 : 0) + (nextVal.away !== null && nextVal.away !== 0 ? 2 : 0) + (nextVal.home !== null ? 1 : 0) + (nextVal.away !== null ? 1 : 0);
  if (nextScore > prevScore) return { home: nextVal.home, away: nextVal.away, isPct, rawType, estimated, derived };
  return prev;
}

function deriveMetricsInMap(map: PeriodMap) {
  const get = (canon: string) => map.get(canon);
  const addEntry = (canonical: string, home: number, away: number, isPct: boolean, rawType: string, estimated = true) => {
    if (map.has(canonical)) return;
    map.set(canonical, { home, away, isPct, rawType, estimated });
  };

  const shots = get('shots');
  const onTarget = get('shots_on_target');
  const offTarget = get('shots_off_target');
  const blocked = get('shots_blocked');
  if (!shots && (onTarget || offTarget || blocked)) {
    const h = (onTarget?.home ?? 0) + (offTarget?.home ?? 0) + (blocked?.home ?? 0);
    const a = (onTarget?.away ?? 0) + (offTarget?.away ?? 0) + (blocked?.away ?? 0);
    addEntry('shots', h, a, false, 'shots_estimated');
  }

  const shotsNow = get('shots');
  const onTargetNow = get('shots_on_target');
  if (shotsNow && onTargetNow && !get('shot_accuracy')) {
    const hPct = (shotsNow.home ?? 0) > 0 ? ((onTargetNow.home ?? 0) / (shotsNow.home as number)) * 100 : 0;
    const aPct = (shotsNow.away ?? 0) > 0 ? ((onTargetNow.away ?? 0) / (shotsNow.away as number)) * 100 : 0;
    addEntry('shot_accuracy', hPct, aPct, true, 'shot_accuracy_derived');
  }

  const passes = get('passes');
  const accPasses = get('accurate_passes');
  if (passes && accPasses && !get('pass_accuracy')) {
    const hPct = (passes.home ?? 0) > 0 ? ((accPasses.home ?? 0) / (passes.home as number)) * 100 : 0;
    const aPct = (passes.away ?? 0) > 0 ? ((accPasses.away ?? 0) / (passes.away as number)) * 100 : 0;
    addEntry('pass_accuracy', hPct, aPct, true, 'pass_accuracy_derived');
  }

  if (passes && !accPasses && get('pass_accuracy')) {
    const pa = get('pass_accuracy')!;
    const h = Math.round(((passes.home ?? 0) * (pa.home ?? 0)) / 100);
    const a = Math.round(((passes.away ?? 0) * (pa.away ?? 0)) / 100);
    addEntry('accurate_passes', h, a, false, 'accurate_passes_est');
  }

  const goals = get('goals');
  if (goals && shotsNow && !get('conversion_rate')) {
    const hPct = (shotsNow.home ?? 0) > 0 ? ((goals.home ?? 0) / (shotsNow.home as number)) * 100 : 0;
    const aPct = (shotsNow.away ?? 0) > 0 ? ((goals.away ?? 0) / (shotsNow.away as number)) * 100 : 0;
    addEntry('conversion_rate', hPct, aPct, true, 'conversion_rate_derived');
  }

  if (!get('free_kicks')) {
    const fouls = get('fouls');
    if (fouls) addEntry('free_kicks', fouls.away ?? 0, fouls.home ?? 0, false, 'free_kicks_est');
  }

  if (!get('saves')) {
    const sot = get('shots_on_target');
    const goalsNow = get('goals');
    if (sot && goalsNow) {
      const hSaves = Math.max(0, (sot.away ?? 0) - (goalsNow.away ?? 0));
      const aSaves = Math.max(0, (sot.home ?? 0) - (goalsNow.home ?? 0));
      addEntry('saves', hSaves, aSaves, false, 'saves_est');
    }
  }

  if (!get('xg')) {
    const sh = get('shots');
    const sot = get('shots_on_target');
    const bc = get('big_chances');
    if (sh || sot) {
      const estH = Math.max(0, 0.08 * (sh?.home ?? 0) + 0.12 * (sot?.home ?? 0) + 0.25 * (bc?.home ?? 0));
      const estA = Math.max(0, 0.08 * (sh?.away ?? 0) + 0.12 * (sot?.away ?? 0) + 0.25 * (bc?.away ?? 0));
      addEntry('xg', Number(estH.toFixed(2)), Number(estA.toFixed(2)), false, 'xg_est');
    }
  }

  if (!get('possession')) {
    const derive = (pair?: StatEntry) => {
      if (!pair) return null;
      const h = pair.home ?? 0;
      const a = pair.away ?? 0;
      if (h + a <= 0) return null;
      return {
        home: Math.round((h / (h + a)) * 1000) / 10,
        away: Math.round((a / (h + a)) * 1000) / 10,
      };
    };
    const est = derive(passes) || derive(shotsNow) || derive(get('dangerous_attacks')) || derive(get('attacks'));
    if (est) addEntry('possession', est.home, est.away, true, 'possession_estimated');
  }
}

function buildPeriodMaps(pairsByPeriod: Record<string, RawPair[]>): Record<string, PeriodMap> {
  const maps: Record<string, PeriodMap> = {};

  for (const [period, pairs] of Object.entries(pairsByPeriod)) {
    const map: PeriodMap = new Map();
    for (const { type, home, away, estimated, derived } of pairs) {
      const key = sanitizeType(type);
      const canonical = ALIAS_MAP[key] || key;
      if (!canonical) continue;
      const h = parseNumeric(home);
      const a = parseNumeric(away);
      if (h.num === null && a.num === null) continue;
      const def = CANONICAL_DEF_MAP[canonical];
      const isPct = h.isPct || a.isPct || Boolean(def?.isPct) || canonical.includes('possession') || canonical.includes('accuracy') || canonical.includes('conversion_rate');
      const prev = map.get(canonical);
      map.set(canonical, bestEntry(prev, { home: h.num, away: a.num }, isPct, type, estimated, derived));
    }
    deriveMetricsInMap(map);
    maps[period] = map;
  }

  const has = (p: string) => maps[p] && maps[p].size > 0;

  if (has('FT') && has('1H')) {
    if (!has('2H')) maps['2H'] = new Map();
    const ftMap = maps['FT'];
    const h1Map = maps['1H'];
    const h2Map = maps['2H'];
    for (const [canon, ftEntry] of ftMap.entries()) {
      if (h2Map.has(canon)) continue;
      const def = CANONICAL_DEF_MAP[canon];
      if (def?.isPct || ftEntry.isPct) continue;
      const h1Entry = h1Map.get(canon);
      if (!h1Entry) continue;
      const hHome = ftEntry.home != null && h1Entry.home != null ? ftEntry.home - h1Entry.home : null;
      const hAway = ftEntry.away != null && h1Entry.away != null ? ftEntry.away - h1Entry.away : null;
      if (hHome == null && hAway == null) continue;
      h2Map.set(canon, {
        home: hHome != null && hHome >= 0 ? hHome : null,
        away: hAway != null && hAway >= 0 ? hAway : null,
        isPct: false,
        rawType: 'derived_2h',
        derived: true,
      });
    }
    deriveMetricsInMap(h2Map);
  }

  if (has('FT') && has('2H') && !has('1H')) {
    maps['1H'] = new Map();
    const ftMap = maps['FT'];
    const h2Map = maps['2H'];
    const h1Map = maps['1H'];
    for (const [canon, ftEntry] of ftMap.entries()) {
      if (h1Map.has(canon)) continue;
      const def = CANONICAL_DEF_MAP[canon];
      if (def?.isPct || ftEntry.isPct) continue;
      const h2Entry = h2Map.get(canon);
      if (!h2Entry) continue;
      const hHome = ftEntry.home != null && h2Entry.home != null ? ftEntry.home - h2Entry.home : null;
      const hAway = ftEntry.away != null && h2Entry.away != null ? ftEntry.away - h2Entry.away : null;
      if (hHome == null && hAway == null) continue;
      h1Map.set(canon, {
        home: hHome != null && hHome >= 0 ? hHome : null,
        away: hAway != null && hAway >= 0 ? hAway : null,
        isPct: false,
        rawType: 'derived_1h',
        derived: true,
      });
    }
    deriveMetricsInMap(h1Map);
  }

  return maps;
}

/* =========================== BUILD TEAM STATS =========================== */

function makeTeamStatItem(canon: string, label: string, category: StatCategory, entry: StatEntry, description?: string): TeamStatItem {
  const h = entry.home ?? 0;
  const a = entry.away ?? 0;
  const total = h + a;
  const homePct = total > 0 ? (h / total) * 100 : 0;
  const awayPct = total > 0 ? (a / total) * 100 : 0;
  return {
    type: canon,
    label,
    category,
    description,
    home: h,
    away: a,
    homeDisplay: formatStatValue(h, entry.isPct),
    awayDisplay: formatStatValue(a, entry.isPct),
    isPercentage: entry.isPct,
    homePct,
    awayPct,
    estimated: entry.estimated,
    derived: entry.derived,
  };
}

function buildTeamStats(map: PeriodMap): TeamStatItem[] {
  const items: TeamStatItem[] = [];
  const seen = new Set<string>();

  for (const core of CORE_METRICS) {
    const entry = map.get(core.type);
    if (!entry) continue;
    const def = CANONICAL_DEF_MAP[core.type];
    items.push(makeTeamStatItem(core.type, core.label, def?.category || 'lainnya', entry, def?.desc));
    seen.add(core.type);
  }

  for (const [canon, entry] of map.entries()) {
    if (seen.has(canon)) continue;
    const def = CANONICAL_DEF_MAP[canon];
    if (!def && entry.home == null && entry.away == null) continue;
    items.push(
      makeTeamStatItem(
        canon,
        def?.label || humanizeKey(canon),
        def?.category || 'lainnya',
        entry,
        def?.desc
      )
    );
  }

  return items;
}

/* =========================== BUILD PLAYER STATS =========================== */

function flattenPlayerStats(raw: any): any[] {
  const out: any[] = [];
  const visited = new Set<any>();

  const isPlayerLike = (o: any): boolean => {
    if (!o || typeof o !== 'object') return false;
    return Boolean(pickPlayerNameOf(o));
  };

  const pushPlayer = (p: any, isHome?: boolean, teamName?: string) => {
    if (!p || typeof p !== 'object') return;
    const copy: any = { ...p };
    if (isHome !== undefined && typeof copy._isHome !== 'boolean') {
      copy._isHome = isHome;
    }
    if (teamName && !copy._teamName) copy._teamName = teamName;
    out.push(copy);
  };

  const walk = (node: any, depth: number, ctxHome?: boolean) => {
    if (!node || depth > 8) return;

    if (Array.isArray(node)) {
      if (visited.has(node)) return;
      visited.add(node);

      for (const it of node) {
        if (!it || typeof it !== 'object') continue;
        if (Array.isArray(it.players)) {
          const isH =
            it.is_home ??
            (it.side === 'home' ? true : it.side === 'away' ? false : ctxHome);
          const tn =
            typeof it.team === 'string'
              ? it.team
              : it.team?.name || it.team_name || '';
          for (const p of it.players) pushPlayer(p, isH as boolean | undefined, tn);
        } else if (isPlayerLike(it)) {
          pushPlayer(it, ctxHome);
        } else {
          walk(it, depth + 1, ctxHome);
        }
      }

      for (const k of Object.keys(node)) {
        if (/^\d+$/.test(k)) continue;
        const v = (node as any)[k];
        if (!v || typeof v !== 'object') continue;
        if (v === node) continue;
        let nextCtx = ctxHome;
        if (k === 'home' || k === 'home_players' || k === 'homePlayers') nextCtx = true;
        else if (k === 'away' || k === 'away_players' || k === 'awayPlayers') nextCtx = false;
        walk(v, depth + 1, nextCtx);
      }
      return;
    }

    if (typeof node === 'object') {
      if (visited.has(node)) return;
      visited.add(node);

      const hasHome = node.home !== undefined;
      const hasAway = node.away !== undefined;

      if (hasHome || hasAway) {
        if (hasHome) {
          const d = node.home;
          if (Array.isArray(d)) {
            for (const p of d) pushPlayer(p, true);
          } else if (d && typeof d === 'object') {
            if (Array.isArray(d.players)) {
              const tn = typeof d.team === 'string' ? d.team : d.team?.name || d.team_name || '';
              for (const p of d.players) pushPlayer(p, true, tn);
            } else if (isPlayerLike(d)) {
              pushPlayer(d, true);
            }
          }
        }
        if (hasAway) {
          const d = node.away;
          if (Array.isArray(d)) {
            for (const p of d) pushPlayer(p, false);
          } else if (d && typeof d === 'object') {
            if (Array.isArray(d.players)) {
              const tn = typeof d.team === 'string' ? d.team : d.team?.name || d.team_name || '';
              for (const p of d.players) pushPlayer(p, false, tn);
            } else if (isPlayerLike(d)) {
              pushPlayer(d, false);
            }
          }
        }
      }

      if (isPlayerLike(node) && !hasHome && !hasAway) {
        pushPlayer(node, ctxHome);
        return;
      }

      for (const k of [
        'results', 'player_stats', 'playerStats', 'players',
        'data', 'items', 'rows', 'entries',
      ]) {
        if (!(k in node)) continue;
        const v = (node as any)[k];
        if (!v || typeof v !== 'object') continue;
        if (v === node) continue;
        walk(v, depth + 1, ctxHome);
      }
    }
  };

  walk(raw, 0);
  return out;
}

function resolvePlayerIsHomeClient(ps: any, event: any, lineups: any): boolean {
  if (!ps || typeof ps !== 'object') return false;
  if (typeof ps.is_home === 'boolean') return ps.is_home;
  if (typeof ps.isHome === 'boolean') return ps.isHome;
  if (typeof ps._isHome === 'boolean') return ps._isHome;

  const side = String(ps.side ?? ps.team_side ?? ps.home_away ?? ps.location ?? '').toLowerCase();
  if (['home', 'h', 'local', '1'].includes(side)) return true;
  if (['away', 'a', 'visitor', '2'].includes(side)) return false;

  const teamId = ps.team_id ?? ps.teamId ?? ps.team?.id;
  const homeId = event?.home_team_id ?? event?.homeTeamId;
  const awayId = event?.away_team_id ?? event?.awayTeamId;
  if (teamId != null) {
    if (homeId != null && String(teamId) === String(homeId)) return true;
    if (awayId != null && String(teamId) === String(awayId)) return false;
  }

  const teamName =
    typeof ps.team === 'string'
      ? ps.team
      : ps.team?.name || ps.team_name || ps.teamName || ps._teamName || '';
  if (teamName) {
    if (event?.home_team && sameTeam(teamName, event.home_team)) return true;
    if (event?.away_team && sameTeam(teamName, event.away_team)) return false;
  }

  return false;
}

function buildPlayerStats(
  playerStats: any,
  lineups: any,
  incidents: any,
  event: any
): PlayerStatRow[] {
  const homeTeamName = event?.home_team || 'Home';
  const awayTeamName = event?.away_team || 'Away';

  const players = flattenPlayerStats(playerStats);
  const rows: PlayerStatRow[] = [];
  const seen = new Set<string>();

  for (const p of players) {
    if (!p || typeof p !== 'object') continue;
    const name = pickPlayerNameOf(p);
    if (!name) continue;
    const isHome = resolvePlayerIsHomeClient(p, event, lineups);
    const id = p.id ?? p.player_id ?? p.playerId ?? p.player?.id ?? `${name}|${isHome ? 'h' : 'a'}`;
    const key = `${id}|${isHome ? 'h' : 'a'}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const teamFromData = p.team_name || p._teamName || (typeof p.team === 'string' ? p.team : p.team?.name) || '';
    const team = teamFromData || (isHome ? homeTeamName : awayTeamName);

    const passes = num(p.passes, p.total_passes, p.passes_total);
    const accuratePasses = num(p.accurate_passes, p.passes_accurate);
    let passAccuracy = numNullable(p.pass_accuracy, p.passing_accuracy);
    if (passAccuracy === null && passes > 0) {
      passAccuracy = (accuratePasses / passes) * 100;
    }

    rows.push({
      id: String(id),
      name,
      team,
      isHome,
      position: p.position || p.pos || '',
      jerseyNumber: p.jersey_number ?? p.shirt_number ?? p.number,
      isStarter: p.is_starter === true || p.isStarter === true,
      minutes: num(p.minutes, p.minutes_played, p.minutesPlayed),
      rating: numNullable(p.rating, p.match_rating, p.rating_score),
      goals: num(p.goals),
      assists: num(p.assists),
      xg: numNullable(p.xg, p.expected_goals),
      xa: numNullable(p.xa, p.expected_assists),
      shots: num(p.shots, p.total_shots, p.shots_total),
      shotsOnTarget: num(p.shots_on_target, p.shots_on, p.on_target),
      bigChancesMissed: num(p.big_chances_missed, p.missed_big_chances),
      hitWoodwork: num(p.hit_woodwork, p.woodwork),
      touches: num(p.touches, p.total_touches, p.touches_total),
      touchesInBox: num(p.touches_in_box, p.touches_in_penalty_area),
      passes,
      accuratePasses,
      passAccuracy,
      keyPasses: num(p.key_passes, p.key_passes_total, p.chances_created),
      crossesAccurate: num(p.accurate_crosses, p.crosses_accurate),
      longBallsAccurate: num(p.accurate_long_balls, p.accurate_long_passes),
      dribblesWon: num(p.dribbles_won, p.dribbles_completed, p.successful_dribbles),
      dribblesAttempted: num(p.dribbles_attempted, p.dribbles),
      duelsWon: num(p.duels_won, p.duels_success, p.duels_won_total),
      duelsTotal: num(p.duels_total, p.total_duels),
      groundDuelsWon: num(p.ground_duels_won),
      aerialDuelsWon: num(p.aerial_duels_won, p.aerials_won),
      tackles: num(p.tackles, p.tackles_total),
      tacklesWon: num(p.tackles_won, p.successful_tackles),
      interceptions: num(p.interceptions),
      clearances: num(p.clearances),
      blocks: num(p.blocks, p.blocked_passes),
      ballRecoveries: num(p.ball_recoveries, p.recoveries),
      foulsCommitted: num(p.fouls, p.fouls_committed),
      foulsDrawn: num(p.fouls_drawn, p.was_fouled),
      offsides: num(p.offsides, p.offside),
      yellowCards: num(p.yellow_cards, p.yellow_cards_total, p.yellow),
      redCards: num(p.red_cards, p.red_cards_total, p.red),
      saves: num(p.saves, p.saves_total, p.goalkeeper_saves),
      goalsConceded: num(p.goals_conceded, p.conceded),
      penaltiesSaved: num(p.penalties_saved),
      raw: p,
    });
  }

  return rows;
}

/* =========================== BUILD STANDINGS =========================== */

function parseStandingsRow(raw: any): StandingsRow | null {
  if (!raw || typeof raw !== 'object') return null;
  const team =
    (typeof raw.team === 'string' ? raw.team : raw.team?.name || raw.team_name || raw.teamName || raw.name || raw.club || '') as string;
  if (!team) return null;

  const overall = raw.overall || raw.all || raw.total || {};
  const home = raw.home || {};
  const away = raw.away || {};

  const played = num(raw.played, raw.matches_played, raw.matchesPlayed, raw.games, overall.played, overall.games);
  const won = num(raw.won, raw.wins, raw.w, overall.won, overall.wins);
  const drawn = num(raw.drawn, raw.draws, raw.d, overall.drawn, overall.draws);
  const lost = num(raw.lost, raw.losses, raw.l, overall.lost, overall.losses);
  const gf = num(raw.gf, raw.goals_for, raw.goalsFor, raw.goals_scored, overall.gf, overall.goals_for);
  const ga = num(raw.ga, raw.goals_against, raw.goalsAgainst, overall.ga, overall.goals_against);
  const gd = num(raw.gd, raw.goal_difference, raw.goalDifference, overall.gd, gf - ga);
  const points = num(raw.points, raw.pts, overall.points, overall.pts);
  const position = num(raw.position, raw.rank, raw.place, raw.pos);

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
    form: String(raw.form || overall.form || ''),
    homePlayed: num(home.played, home.matches),
    homeWon: num(home.won, home.wins),
    homeDrawn: num(home.drawn, home.draws),
    homeLost: num(home.lost, home.losses),
    homeGf: num(home.gf, home.goals_for),
    homeGa: num(home.ga, home.goals_against),
    awayPlayed: num(away.played, away.matches),
    awayWon: num(away.won, away.wins),
    awayDrawn: num(away.drawn, away.draws),
    awayLost: num(away.lost, away.losses),
    awayGf: num(away.gf, away.goals_for),
    awayGa: num(away.ga, away.goals_against),
    cleanSheets: numNullable(raw.clean_sheets, raw.cleanSheets) ?? undefined,
    failedToScore: numNullable(raw.failed_to_score, raw.failedToScore) ?? undefined,
    xg: numNullable(raw.xg, raw.expected_goals),
    xga: numNullable(raw.xga, raw.expected_goals_against),
    xpts: numNullable(raw.xpts, raw.expected_points),
    raw,
  };
}

function buildStandings(standings: any): StandingsGroup[] {
  if (!standings) return [];

  const groups: StandingsGroup[] = [];

  const processArray = (arr: any[], title: string) => {
    if (!Array.isArray(arr)) return;
    const rows: StandingsRow[] = [];
    for (const item of arr) {
      const row = parseStandingsRow(item);
      if (row) rows.push(row);
    }
    if (rows.length > 0) {
      rows.sort((a, b) => (a.position || 999) - (b.position || 999));
      groups.push({ title, rows });
    }
  };

  if (Array.isArray(standings)) {
    if (standings.length > 0 && standings[0]?.rows) {
      for (const g of standings) {
        processArray(g.rows, g.name || g.title || 'Klasemen');
      }
    } else {
      processArray(standings, 'Klasemen');
    }
  } else if (standings.rows) {
    processArray(standings.rows, standings.name || 'Klasemen');
  } else if (standings.table) {
    processArray(standings.table, standings.name || 'Klasemen');
  } else if (standings.standings) {
    return buildStandings(standings.standings);
  } else if (Array.isArray(standings.groups)) {
    for (const g of standings.groups) {
      processArray(g.rows || g.table || g.standings || [], g.name || g.title || 'Grup');
    }
  }

  return groups;
}

/* =========================== COMPONENT =========================== */

export interface MatchStatsViewProps {
  stats?: any;
  playerStats?: any;
  lineups?: any;
  incidents?: any;
  event?: any;
  standings?: any;
}

type TabKey = 'statistik' | 'pemain' | 'klasemen';

const CATEGORY_LABELS: Record<string, string> = {
  ringkasan: 'Ringkasan',
  serangan: 'Serangan',
  umpan: 'Umpan',
  pertahanan: 'Pertahanan',
  kiper: 'Kiper',
  disiplin: 'Disiplin',
  lainnya: 'Lainnya',
};

const CATEGORY_ORDER: StatCategory[] = [
  'ringkasan',
  'serangan',
  'umpan',
  'pertahanan',
  'kiper',
  'disiplin',
  'lainnya',
];

export default function MatchStatsView({
  stats,
  playerStats,
  lineups,
  incidents,
  event,
  standings,
}: MatchStatsViewProps) {
  const [tab, setTab] = useState<TabKey>('statistik');
  const [period, setPeriod] = useState<string>('FT');
  const [statCategory, setStatCategory] = useState<StatCategory | 'semua'>('semua');
  const [playerSearch, setPlayerSearch] = useState('');
  const [playerTeamFilter, setPlayerTeamFilter] = useState<'semua' | 'home' | 'away'>('semua');
  const [sortBy, setSortBy] = useState<string>('rating');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const periodMaps = useMemo(() => {
    if (!stats) return {};
    const pairsByPeriod = collectRawPairsByPeriod(stats);
    return buildPeriodMaps(pairsByPeriod);
  }, [stats]);

  const availablePeriods = useMemo(() => {
    return PERIOD_ORDER.filter((p) => periodMaps[p] && periodMaps[p].size > 0);
  }, [periodMaps]);

  const activePeriod = availablePeriods.includes(period)
    ? period
    : availablePeriods[0] || 'FT';

  const teamStats = useMemo(() => {
    const map = periodMaps[activePeriod];
    if (!map) return [];
    return buildTeamStats(map);
  }, [periodMaps, activePeriod]);

  const filteredTeamStats = useMemo(() => {
    if (statCategory === 'semua') return teamStats;
    return teamStats.filter((s) => s.category === statCategory);
  }, [teamStats, statCategory]);

  const players = useMemo(() => {
    return buildPlayerStats(playerStats, lineups, incidents, event);
  }, [playerStats, lineups, incidents, event]);

  const filteredPlayers = useMemo(() => {
    let list = [...players];
    if (playerSearch.trim()) {
      const q = playerSearch.trim().toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q));
    }
    if (playerTeamFilter === 'home') list = list.filter((p) => p.isHome);
    else if (playerTeamFilter === 'away') list = list.filter((p) => !p.isHome);

    const cmp = (a: PlayerStatRow, b: PlayerStatRow): number => {
      const get = (p: PlayerStatRow): number => {
        switch (sortBy) {
          case 'rating': return p.rating ?? -1;
          case 'goals': return p.goals;
          case 'assists': return p.assists;
          case 'minutes': return p.minutes;
          case 'shots': return p.shots;
          case 'passes': return p.passes;
          case 'xg': return p.xg ?? -1;
          default: return p.rating ?? -1;
        }
      };
      return get(b) - get(a);
    };
    list.sort(cmp);
    return list;
  }, [players, playerSearch, playerTeamFilter, sortBy]);

  const standingGroups = useMemo(() => buildStandings(standings), [standings]);

  const homeTeamName = event?.home_team || 'Home';
  const awayTeamName = event?.away_team || 'Away';

  const toggleExpanded = (key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const hasAnyData =
    teamStats.length > 0 ||
    players.length > 0 ||
    standingGroups.length > 0;

  if (!hasAnyData) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-500">
        <Info className="mx-auto mb-2 h-8 w-8 text-slate-400" />
        <p className="text-sm">Belum ada data statistik, pemain, atau klasemen untuk pertandingan ini.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200">
        <TabButton
          active={tab === 'statistik'}
          onClick={() => setTab('statistik')}
          icon={<BarChart3 className="h-4 w-4" />}
          label="Statistik"
          count={teamStats.length}
        />
        <TabButton
          active={tab === 'pemain'}
          onClick={() => setTab('pemain')}
          icon={<Users className="h-4 w-4" />}
          label="Pemain"
          count={players.length}
        />
        <TabButton
          active={tab === 'klasemen'}
          onClick={() => setTab('klasemen')}
          icon={<Trophy className="h-4 w-4" />}
          label="Klasemen"
          count={standingGroups.reduce((s, g) => s + g.rows.length, 0)}
        />
      </div>

      {/* STATISTIK TAB */}
      {tab === 'statistik' && (
        <div className="space-y-3">
          {/* Period selector */}
          {availablePeriods.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto">
              <Clock className="h-4 w-4 text-slate-400" />
              {availablePeriods.map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    activePeriod === p
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {PERIOD_LABELS[p] || p}
                </button>
              ))}
            </div>
          )}

          {/* Category filter */}
          <div className="flex gap-1.5 overflow-x-auto">
            <button
              onClick={() => setStatCategory('semua')}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                statCategory === 'semua'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Semua
            </button>
            {CATEGORY_ORDER.map((c) => {
              const count = teamStats.filter((s) => s.category === c).length;
              if (count === 0) return null;
              return (
                <button
                  key={c}
                  onClick={() => setStatCategory(c)}
                  className={`rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap ${
                    statCategory === c
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {CATEGORY_LABELS[c]} ({count})
                </button>
              );
            })}
          </div>

          {/* Team header */}
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
            <span className="truncate">{homeTeamName}</span>
            <span className="text-xs text-slate-400">vs</span>
            <span className="truncate text-right">{awayTeamName}</span>
          </div>

          {/* Stat rows */}
          {filteredTeamStats.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-4">
              Tidak ada statistik untuk kategori ini.
            </p>
          ) : (
            <div className="space-y-3">
              {filteredTeamStats.map((s) => (
                <StatCompareRow key={s.type} item={s} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* PEMAIN TAB */}
      {tab === 'pemain' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={playerSearch}
                onChange={(e) => setPlayerSearch(e.target.value)}
                placeholder="Cari pemain..."
                className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <select
              value={playerTeamFilter}
              onChange={(e) => setPlayerTeamFilter(e.target.value as 'semua' | 'home' | 'away')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="semua">Semua Tim</option>
              <option value="home">{homeTeamName}</option>
              <option value="away">{awayTeamName}</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="rating">Rating</option>
              <option value="goals">Gol</option>
              <option value="assists">Assist</option>
              <option value="minutes">Menit</option>
              <option value="shots">Tendangan</option>
              <option value="passes">Umpan</option>
              <option value="xg">xG</option>
            </select>
          </div>

          {filteredPlayers.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-6">
              Tidak ada data pemain. {playerStats ? 'Coba muat ulang.' : 'API tidak mengembalikan data pemain.'}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-left text-slate-500">
                  <tr>
                    <th className="px-2 py-2">#</th>
                    <th className="px-2 py-2">Pemain</th>
                    <th className="px-2 py-2 text-center">Tim</th>
                    <th className="px-2 py-2 text-center">Menit</th>
                    <th className="px-2 py-2 text-center">Rating</th>
                    <th className="px-2 py-2 text-center">G</th>
                    <th className="px-2 py-2 text-center">A</th>
                    <th className="px-2 py-2 text-center">Shots</th>
                    <th className="px-2 py-2 text-center">SOT</th>
                    <th className="px-2 py-2 text-center">xG</th>
                    <th className="px-2 py-2 text-center">Pass</th>
                    <th className="px-2 py-2 text-center">Acc%</th>
                    <th className="px-2 py-2 text-center">Tkl</th>
                    <th className="px-2 py-2 text-center">Int</th>
                    <th className="px-2 py-2 text-center">Saves</th>
                    <th className="px-2 py-2 text-center">Krt</th>
                    <th className="px-2 py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPlayers.map((p, idx) => {
                    const key = `${p.id}|${p.isHome ? 'h' : 'a'}`;
                    const isExpanded = expanded.has(key);
                    return (
                      <Fragment key={key}>
                        <tr className="border-t border-slate-100 hover:bg-slate-50">
                          <td className="px-2 py-1.5 text-slate-400">{idx + 1}</td>
                          <td className="px-2 py-1.5">
                            <div className="flex items-center gap-1.5">
                              {p.jerseyNumber != null && (
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                  {p.jerseyNumber}
                                </span>
                              )}
                              <span className="font-medium text-slate-800">{p.name}</span>
                              {p.position && (
                                <span className="text-[10px] text-slate-400">{p.position}</span>
                              )}
                            </div>
                          </td>
                          <td className="px-2 py-1.5 text-center text-[10px] text-slate-500">
                            {p.isHome ? 'H' : 'A'}
                          </td>
                          <td className="px-2 py-1.5 text-center">{p.minutes}</td>
                          <td className="px-2 py-1.5 text-center">
                            {p.rating != null ? (
                              <span
                                className={`rounded px-1.5 py-0.5 font-semibold ${
                                  p.rating >= 7
                                    ? 'bg-green-100 text-green-700'
                                    : p.rating >= 6
                                    ? 'bg-yellow-100 text-yellow-700'
                                    : 'bg-red-100 text-red-700'
                                }`}
                              >
                                {p.rating.toFixed(1)}
                              </span>
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </td>
                          <td className="px-2 py-1.5 text-center font-medium">{p.goals || '-'}</td>
                          <td className="px-2 py-1.5 text-center font-medium">{p.assists || '-'}</td>
                          <td className="px-2 py-1.5 text-center">{p.shots}</td>
                          <td className="px-2 py-1.5 text-center">{p.shotsOnTarget}</td>
                          <td className="px-2 py-1.5 text-center">
                            {p.xg != null ? p.xg.toFixed(2) : '-'}
                          </td>
                          <td className="px-2 py-1.5 text-center">{p.passes}</td>
                          <td className="px-2 py-1.5 text-center">
                            {p.passAccuracy != null ? `${Math.round(p.passAccuracy)}%` : '-'}
                          </td>
                          <td className="px-2 py-1.5 text-center">{p.tackles}</td>
                          <td className="px-2 py-1.5 text-center">{p.interceptions}</td>
                          <td className="px-2 py-1.5 text-center">{p.saves || '-'}</td>
                          <td className="px-2 py-1.5 text-center">
                            {p.yellowCards > 0 && <span title="Kuning">🟨</span>}
                            {p.redCards > 0 && <span title="Merah">🟥</span>}
                          </td>
                          <td className="px-2 py-1.5">
                            <button
                              onClick={() => toggleExpanded(key)}
                              className="text-slate-400 hover:text-slate-600"
                            >
                              <ChevronRight
                                className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                              />
                            </button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-slate-50">
                            <td colSpan={17} className="px-2 py-3">
                              <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                                <MiniStat label="xA" value={p.xa != null ? p.xa.toFixed(2) : '-'} />
                                <MiniStat label="Touches" value={p.touches} />
                                <MiniStat label="Touches in Box" value={p.touchesInBox} />
                                <MiniStat label="Key Passes" value={p.keyPasses} />
                                <MiniStat label="Akurasi Umpan" value={p.passAccuracy != null ? `${Math.round(p.passAccuracy)}%` : '-'} />
                                <MiniStat label="Umpan Akurat" value={p.accuratePasses} />
                                <MiniStat label="Cross Akurat" value={p.crossesAccurate} />
                                <MiniStat label="Long Ball Akurat" value={p.longBallsAccurate} />
                                <MiniStat label="Dribel Sukses" value={`${p.dribblesWon}/${p.dribblesAttempted}`} />
                                <MiniStat label="Duels" value={`${p.duelsWon}/${p.duelsTotal}`} />
                                <MiniStat label="Ground Duels" value={p.groundDuelsWon} />
                                <MiniStat label="Aerial Duels" value={p.aerialDuelsWon} />
                                <MiniStat label="Tackles Won" value={`${p.tacklesWon}/${p.tackles}`} />
                                <MiniStat label="Clearances" value={p.clearances} />
                                <MiniStat label="Blocks" value={p.blocks} />
                                <MiniStat label="Recoveries" value={p.ballRecoveries} />
                                <MiniStat label="Fouls" value={p.foulsCommitted} />
                                <MiniStat label="Fouls Drawn" value={p.foulsDrawn} />
                                <MiniStat label="Offsides" value={p.offsides} />
                                <MiniStat label="Peluang Terbuang" value={p.bigChancesMissed} />
                                <MiniStat label="Woodwork" value={p.hitWoodwork} />
                                <MiniStat label="Gol Kemasukan" value={p.goalsConceded} />
                                <MiniStat label="Penalti Diselamatkan" value={p.penaltiesSaved} />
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
          )}
        </div>
      )}

      {/* KLASEMEN TAB */}
      {tab === 'klasemen' && (
        <div className="space-y-4">
          {standingGroups.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-6">
              Tidak ada data klasemen.
            </p>
          ) : (
            standingGroups.map((g, gi) => (
              <div key={gi} className="overflow-x-auto rounded-xl border border-slate-200">
                {g.title && (
                  <div className="bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
                    {g.title}
                  </div>
                )}
                <table className="w-full text-xs">
                  <thead className="bg-slate-100 text-left text-slate-500">
                    <tr>
                      <th className="px-2 py-2 text-center">#</th>
                      <th className="px-2 py-2">Tim</th>
                      <th className="px-2 py-2 text-center">P</th>
                      <th className="px-2 py-2 text-center">W</th>
                      <th className="px-2 py-2 text-center">D</th>
                      <th className="px-2 py-2 text-center">L</th>
                      <th className="px-2 py-2 text-center">GF</th>
                      <th className="px-2 py-2 text-center">GA</th>
                      <th className="px-2 py-2 text-center">GD</th>
                      <th className="px-2 py-2 text-center">Pts</th>
                      <th className="px-2 py-2">Form</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.rows.map((r, ri) => (
                      <tr
                        key={`${r.team}-${ri}`}
                        className={`border-t border-slate-100 ${
                          sameTeam(r.team, homeTeamName) || sameTeam(r.team, awayTeamName)
                            ? 'bg-yellow-50'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-2 py-1.5 text-center font-semibold">{r.position || '-'}</td>
                        <td className="px-2 py-1.5 font-medium text-slate-800">{r.team}</td>
                        <td className="px-2 py-1.5 text-center">{r.played}</td>
                        <td className="px-2 py-1.5 text-center">{r.won}</td>
                        <td className="px-2 py-1.5 text-center">{r.drawn}</td>
                        <td className="px-2 py-1.5 text-center">{r.lost}</td>
                        <td className="px-2 py-1.5 text-center">{r.gf}</td>
                        <td className="px-2 py-1.5 text-center">{r.ga}</td>
                        <td className="px-2 py-1.5 text-center font-medium">
                          {r.gd > 0 ? `+${r.gd}` : r.gd}
                        </td>
                        <td className="px-2 py-1.5 text-center font-bold">{r.points}</td>
                        <td className="px-2 py-1.5">
                          <div className="flex gap-0.5">
                            {r.form.split('').slice(-5).map((c, ci) => (
                              <span
                                key={ci}
                                className={`inline-block h-4 w-4 rounded text-[9px] font-bold leading-4 text-center ${
                                  c === 'W'
                                    ? 'bg-green-500 text-white'
                                    : c === 'D'
                                    ? 'bg-yellow-500 text-white'
                                    : c === 'L'
                                    ? 'bg-red-500 text-white'
                                    : 'bg-slate-200 text-slate-500'
                                }`}
                              >
                                {c}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

/* =========================== SUBCOMPONENTS =========================== */

function TabButton({
  active,
  onClick,
  icon,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  count: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition ${
        active
          ? 'border-blue-600 text-blue-600'
          : 'border-transparent text-slate-500 hover:text-slate-700'
      }`}
    >
      {icon}
      {label}
      {count > 0 && (
        <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>
          {count}
        </span>
      )}
    </button>
  );
}

function StatCompareRow({ item }: { item: TeamStatItem }) {
  const homeWins = item.home > item.away;
  const awayWins = item.away > item.home;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className={`min-w-[48px] font-semibold ${homeWins ? 'text-slate-900' : 'text-slate-500'}`}>
          {item.homeDisplay}
        </span>
        <span className="flex items-center gap-1 text-center text-slate-600">
          {item.label}
          {item.estimated && (
            <span title="Estimasi (data tidak tersedia langsung)" className="text-slate-400">
              <Info className="h-3 w-3" />
            </span>
          )}
        </span>
        <span className={`min-w-[48px] text-right font-semibold ${awayWins ? 'text-slate-900' : 'text-slate-500'}`}>
          {item.awayDisplay}
        </span>
      </div>
      <div className="flex h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className="bg-blue-500"
          style={{ width: `${item.homePct}%` }}
        />
        <div
          className="bg-orange-500"
          style={{ width: `${item.awayPct}%` }}
        />
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: any }) {
  return (
    <div className="flex items-center justify-between rounded bg-white px-2 py-1">
      <span className="text-slate-500">{label}</span>
      <span className="font-semibold text-slate-800">{value}</span>
    </div>
  );
}