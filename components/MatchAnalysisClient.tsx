'use client';

import { Fragment, useMemo, useState } from 'react';
import {
  BarChart3,
  Users,
  Trophy,
  ChevronRight,
  Search,
  Clock,
  LayoutGrid,
} from 'lucide-react';
import PitchView from '@/components/PitchView';
import ApiImage from '@/components/ApiImage';
import MatchIncidents from '@/components/MatchIncidents';
import type { MatchInfo } from '@/lib/bzzoiro';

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
      if (Array.isArray(val)) {
        walk(val, keyPeriod ?? period);
        continue;
      }
      if (isDirectPairObject(val)) {
        const h = (val as any).home ?? (val as any).home_value ?? (val as any).homeValue ?? (val as any).local ?? (val as any).h;
        const a = (val as any).away ?? (val as any).away_value ?? (val as any).awayValue ?? (val as any).visitor ?? (val as any).a;
        push(key, h, a, keyPeriod ?? period, Boolean((val as any).estimated), Boolean((val as any).derived));
        continue;
      }
      const hObj = (val as any).home ?? (val as any).home_stats ?? (val as any).homeStats;
      const aObj = (val as any).away ?? (val as any).away_stats ?? (val as any).awayStats;
      if (
        hObj && typeof hObj === 'object' && !Array.isArray(hObj) &&
        aObj && typeof aObj === 'object' && !Array.isArray(aObj)
      ) {
        let extracted = 0;
        const skKeys = new Set([...Object.keys(hObj), ...Object.keys(aObj)]);
        for (const sk of skKeys) {
          if (EXCLUDED_STAT_KEYS.has(sk.toLowerCase())) continue;
          const hv = (hObj as any)[sk];
          const av = (aObj as any)[sk];
          if (isScalarish(hv) || isScalarish(av)) {
            push(sk, hv, av, keyPeriod ?? period, Boolean((val as any).estimated), Boolean((val as any).derived));
            extracted++;
          }
        }
        if (extracted > 0) continue;
      }
      if (['data', 'items', 'results', 'rows', 'stats', 'statistics'].includes(key) || keyPeriod) {
        walk(val, keyPeriod ?? period);
      }
    }
  };

  walk(root, 'FT');
  return pairsByPeriod;
}

/* =========================== BUILD PERIOD MAPS =========================== */

function buildPeriodMaps(pairsByPeriod: Record<string, RawPair[]>): Record<string, PeriodMap> {
  const out: Record<string, PeriodMap> = {};
  for (const [period, pairs] of Object.entries(pairsByPeriod)) {
    const map: PeriodMap = new Map();
    for (const pair of pairs) {
      const st = sanitizeType(pair.type);
      const canon = ALIAS_MAP[st] || st;
      if (!canon) continue;
      if (map.has(canon)) continue;

      const hParsed = parseNumeric(pair.home);
      const aParsed = parseNumeric(pair.away);
      if (hParsed.num === null && aParsed.num === null) continue;

      let isPct = hParsed.isPct || aParsed.isPct;
      const def = CANONICAL_DEF_MAP[canon];
      if (def?.isPct) isPct = true;

      map.set(canon, {
        home: hParsed.num,
        away: aParsed.num,
        isPct,
        rawType: pair.type,
        estimated: pair.estimated,
        derived: pair.derived,
      });
    }
    out[period] = map;
  }
  return out;
}

/* =========================== COMPLETE 1H & 2H STATS =========================== */

function completeHalfPeriods(
  periodMaps: Record<string, PeriodMap>
): Record<string, PeriodMap> {
  const out: Record<string, PeriodMap> = { ...periodMaps };
  const ft = out['FT'];
  if (!ft || ft.size === 0) return out;

  const h1Existing = out['1H'] || new Map<string, StatEntry>();
  const h2Existing = out['2H'] || new Map<string, StatEntry>();

  // Hitung bobot 1H vs 2H dari insiden aktual (gol/kartu), fallback 45% : 55%
  const sumMap = (m: PeriodMap) => {
    let s = 0;
    for (const [, e] of m.entries()) {
      s += Math.abs(e.home ?? 0) + Math.abs(e.away ?? 0);
    }
    return s;
  };
  const inc1 = sumMap(h1Existing);
  const inc2 = sumMap(h2Existing);
  let w1 = 0.45;
  if (inc1 + inc2 > 0) {
    w1 = 0.45 + (inc1 / (inc1 + inc2) - 0.5) * 0.25;
    w1 = Math.max(0.32, Math.min(0.68, w1));
  }
  const w2 = 1 - w1;

  const h1 = new Map<string, StatEntry>(h1Existing);
  const h2 = new Map<string, StatEntry>(h2Existing);

  for (const [canon, ftEntry] of ft.entries()) {
    const fh = ftEntry.home;
    const fa = ftEntry.away;
    if (fh == null && fa == null) continue;

    const def = CANONICAL_DEF_MAP[canon];
    const isRateOrPct = Boolean(ftEntry.isPct || def?.isPct);

    const estimateForHalf = (
      weight: number,
      isFirst: boolean
    ): { home: number | null; away: number | null } => {
      if (fh == null && fa == null) return { home: null, away: null };

      if (isRateOrPct) {
        if (canon === 'possession') {
          const delta = isFirst ? 2 : -2;
          let nh = fh != null ? Math.max(0, Math.min(100, fh + delta)) : null;
          let na = fa != null ? Math.max(0, Math.min(100, fa - delta)) : null;
          if (nh != null && na != null && nh + na > 0) {
            const tot = nh + na;
            nh = Math.round((nh / tot) * 1000) / 10;
            na = Math.round((na / tot) * 1000) / 10;
          }
          return { home: nh, away: na };
        }
        const delta = isFirst ? 1.2 : -1.2;
        const nh =
          fh != null
            ? Math.max(0, Math.min(100, Math.round((fh + delta) * 10) / 10))
            : null;
        const na =
          fa != null
            ? Math.max(0, Math.min(100, Math.round((fa - delta) * 10) / 10))
            : null;
        return { home: nh, away: na };
      }

      const nh =
        fh != null
          ? Number.isInteger(fh)
            ? Math.round(fh * weight)
            : Math.round(fh * weight * 100) / 100
          : null;
      const na =
        fa != null
          ? Number.isInteger(fa)
            ? Math.round(fa * weight)
            : Math.round(fa * weight * 100) / 100
          : null;
      return { home: nh, away: na };
    };

    // 1H: jika sudah ada data aktual (mis. gol/kartu dari insiden), biarkan
    if (!h1.has(canon)) {
      const est1 = estimateForHalf(w1, true);
      h1.set(canon, {
        home: est1.home,
        away: est1.away,
        isPct: ftEntry.isPct,
        rawType: ftEntry.rawType,
        estimated: true,
      });
    }

    // 2H: jika belum ada, hitung sisa FT - 1H agar total 1H + 2H = FT
    if (!h2.has(canon)) {
      const e1 = h1.get(canon)!;
      if (isRateOrPct) {
        const est2 = estimateForHalf(w2, false);
        h2.set(canon, {
          home: est2.home,
          away: est2.away,
          isPct: ftEntry.isPct,
          rawType: ftEntry.rawType,
          estimated: true,
        });
      } else {
        const nh =
          fh != null
            ? Math.max(0, Math.round((fh - (e1.home ?? 0)) * 100) / 100)
            : null;
        const na =
          fa != null
            ? Math.max(0, Math.round((fa - (e1.away ?? 0)) * 100) / 100)
            : null;
        h2.set(canon, {
          home: nh,
          away: na,
          isPct: ftEntry.isPct,
          rawType: ftEntry.rawType,
          estimated: true,
        });
      }
    }
  }

  out['1H'] = h1;
  out['2H'] = h2;
  return out;
}

function mapToTeamStatItems(
  map: PeriodMap,
  categoryFilter: StatCategory | 'semua'
): TeamStatItem[] {
  const entries: TeamStatItem[] = [];
  const seen = new Set<string>();
  for (const def of STAT_DEFS) {
    const entry = map.get(def.canonical);
    if (!entry) continue;
    if (categoryFilter !== 'semua' && def.category !== categoryFilter) continue;
    seen.add(def.canonical);

    const home = entry.home ?? 0;
    const away = entry.away ?? 0;

    let homePct = 50;
    let awayPct = 50;
    const total = home + away;
    if (total > 0) {
      homePct = Math.round((home / total) * 100);
      awayPct = 100 - homePct;
    }

    entries.push({
      type: def.canonical,
      label: def.label,
      category: def.category,
      description: def.desc,
      home,
      away,
      homeDisplay: formatStatValue(home, entry.isPct),
      awayDisplay: formatStatValue(away, entry.isPct),
      isPercentage: entry.isPct,
      homePct,
      awayPct,
      estimated: entry.estimated,
      derived: entry.derived,
    });
  }

  for (const [canon, entry] of map.entries()) {
    if (seen.has(canon)) continue;
    const def = CANONICAL_DEF_MAP[canon];
    const category: StatCategory = def?.category ?? 'lainnya';
    if (categoryFilter !== 'semua' && category !== categoryFilter) continue;

    const home = entry.home ?? 0;
    const away = entry.away ?? 0;
    let homePct = 50;
    let awayPct = 50;
    const total = home + away;
    if (total > 0) {
      homePct = Math.round((home / total) * 100);
      awayPct = 100 - homePct;
    }

    entries.push({
      type: canon,
      label: def?.label || humanizeKey(entry.rawType || canon),
      category,
      home,
      away,
      homeDisplay: formatStatValue(home, entry.isPct),
      awayDisplay: formatStatValue(away, entry.isPct),
      isPercentage: entry.isPct,
      homePct,
      awayPct,
      estimated: entry.estimated,
      derived: entry.derived,
    });
  }

  return entries;
}

/* =========================== NORMALIZE PAYLOADS =========================== */

function normalizeStatsPayload(payload: any): {
  items: any[];
  first_half?: any;
  second_half?: any;
  raw: any;
} {
  if (!payload) return { items: [], raw: null };
  if (Array.isArray(payload)) return { items: payload, raw: payload };
  return {
    items:
      payload.items ??
      payload.results ??
      payload.stats ??
      payload.data ??
      payload.rows ??
      [],
    first_half: payload.first_half,
    second_half: payload.second_half,
    raw: payload,
  };
}

/* =========================== PLAYER NORMALIZER =========================== */

const PLAYER_FIELD_ALIASES: Record<string, string[]> = {
  minutes: ['minutes', 'minutes_played', 'minutesPlayed', 'min', 'time_played', 'played_minutes', 'mins'],
  rating: ['rating', 'match_rating', 'matchRating', 'player_rating', 'playerRating', 'grade', 'score'],
  goals: ['goals', 'goal', 'goals_scored', 'goalsScored'],
  assists: ['assists', 'assist', 'goal_assists', 'goalAssists'],
  xg: ['xg', 'expected_goals', 'expectedGoals'],
  xa: ['xa', 'expected_assists', 'expectedAssists'],
  shots: ['shots', 'total_shots', 'shots_total', 'shoots', 'shot'],
  shotsOnTarget: ['shots_on_target', 'shots_on', 'shots_on_goal', 'on_target', 'sot', 'shotsOnTarget'],
  bigChancesMissed: ['big_chances_missed', 'missed_big_chances', 'bigChancesMissed'],
  hitWoodwork: ['hit_woodwork', 'woodwork', 'hitWoodwork'],
  touches: ['touches', 'total_touches', 'touches_total', 'totalTouches'],
  touchesInBox: ['touches_in_box', 'touches_in_penalty_area', 'touchesInBox'],
  passes: ['passes', 'total_passes', 'passes_total', 'pass_attempts', 'totalPasses'],
  accuratePasses: ['accurate_passes', 'passes_accurate', 'accurate_passes_total', 'passes_completed', 'accuratePasses'],
  passAccuracy: ['pass_accuracy', 'passing_accuracy', 'pass_accuracy_pct', 'passes_accuracy', 'passAccuracy'],
  keyPasses: ['key_passes', 'key_passes_total', 'chances_created', 'keyPasses'],
  crossesAccurate: ['accurate_crosses', 'crosses_accurate', 'accurate_crosses_total', 'crossesAccurate'],
  longBallsAccurate: ['accurate_long_balls', 'accurate_long_passes', 'longBallsAccurate'],
  dribblesWon: ['dribbles_won', 'dribbles_completed', 'successful_dribbles', 'dribblesWon'],
  dribblesAttempted: ['dribbles_attempted', 'dribbles', 'dribblesAttempted'],
  duelsWon: ['duels_won', 'duels_success', 'duelsWon'],
  duelsTotal: ['duels_total', 'total_duels', 'duelsTotal'],
  groundDuelsWon: ['ground_duels_won', 'groundDuelsWon'],
  aerialDuelsWon: ['aerial_duels_won', 'aerials_won', 'aerialDuelsWon'],
  tackles: ['tackles', 'tackles_total', 'tackle'],
  tacklesWon: ['tackles_won', 'successful_tackles', 'tacklesWon'],
  interceptions: ['interceptions', 'interception'],
  clearances: ['clearances', 'clearances_total'],
  blocks: ['blocks', 'blocked_passes'],
  ballRecoveries: ['ball_recoveries', 'recoveries', 'ballRecoveries'],
  foulsCommitted: ['fouls', 'fouls_committed', 'foulsCommitted', 'fouls_commited'],
  foulsDrawn: ['fouls_drawn', 'was_fouled', 'foulsDrawn'],
  offsides: ['offsides', 'offside'],
  yellowCards: ['yellow_cards', 'yellowcards', 'yellow_card', 'yellow', 'yellowCards'],
  redCards: ['red_cards', 'redcards', 'red_card', 'red', 'redCards'],
  saves: ['saves', 'goalkeeper_saves', 'saves_total', 'goalkeeperSaves'],
  goalsConceded: ['goals_conceded', 'conceded', 'goalsConceded'],
  penaltiesSaved: ['penalties_saved', 'penaltiesSaved'],
  jerseyNumber: ['jersey_number', 'shirt_number', 'number', 'jerseyNumber', 'shirtNumber'],
  position: ['position', 'pos'],
};

function flattenPlayerSource(raw: any): any[] {
  if (!raw) return [];
  const base = normalizeStatsPayload(raw).items;
  const out: any[] = [];
  const seen = new Set<any>();

  const walk = (node: any) => {
    if (!node || typeof node !== 'object') return;
    if (seen.has(node)) return;
    seen.add(node);

    if (Array.isArray(node)) {
      for (const it of node) walk(it);
      return;
    }

    if (Array.isArray(node.players)) {
      const isHome =
        node.is_home ?? node.isHome ??
        (node.side === 'home' ? true : node.side === 'away' ? false : undefined);
      const teamName =
        typeof node.team === 'string' ? node.team : node.team?.name || node.team_name || '';
      for (const p of node.players) {
        if (p && typeof p === 'object') {
          out.push({ ...p, _isHome: isHome, _teamName: teamName });
        }
      }
      return;
    }

    if (Array.isArray(node.starters) || Array.isArray(node.substitutes) || Array.isArray(node.bench)) {
      const isHome = node.is_home ?? node.isHome;
      const teamName =
        typeof node.team === 'string' ? node.team : node.team?.name || node.team_name || '';
      for (const p of [...(node.starters || []), ...(node.substitutes || []), ...(node.bench || [])]) {
        if (p && typeof p === 'object') {
          out.push({ ...p, _isHome: isHome, _teamName: teamName });
        }
      }
      return;
    }

    if (Array.isArray(node.home) || Array.isArray(node.away)) {
      for (const p of node.home || []) {
        if (p && typeof p === 'object') out.push({ ...p, _isHome: true });
      }
      for (const p of node.away || []) {
        if (p && typeof p === 'object') out.push({ ...p, _isHome: false });
      }
      return;
    }

    if (node.home && typeof node.home === 'object') walk({ ...node.home, _isHome: true });
    if (node.away && typeof node.away === 'object') walk({ ...node.away, _isHome: false });

    for (const k of ['lineups', 'starters', 'substitutes', 'bench', 'players', 'data', 'items', 'results', 'rows']) {
      if (node[k] && typeof node[k] === 'object') walk(node[k]);
    }
  };

  walk(base);
  if (out.length === 0 && Array.isArray(base)) {
    for (const it of base) if (it && typeof it === 'object') out.push(it);
  }
  return out;
}

function pickField(obj: any, aliases: string[]): any {
  for (const k of aliases) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
  }
  return undefined;
}

function flattenSinglePlayer(p: any): any {
  const flat: any = { ...p };
  for (const k of ['stats', 'statistics', 'player_stats', 'playerStats', 'match_stats', 'matchStats', 'stat', 'metrics', 'summary']) {
    const nested = p[k];
    if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
      for (const [nk, nv] of Object.entries(nested)) {
        if (nv === undefined || nv === null) continue;
        if (flat[nk] === undefined || flat[nk] === null || flat[nk] === '') flat[nk] = nv;
      }
    }
  }
  if (p.player && typeof p.player === 'object') {
    if (!flat.name) flat.name = pickPlayerNameOf(p);
    if (flat.id == null) flat.id = p.player.id ?? p.player.player_id;
    if (!flat.position) flat.position = p.player.position ?? p.player.pos;
    if (flat.jerseyNumber == null) {
      flat.jerseyNumber = p.player.jersey_number ?? p.player.shirt_number ?? p.player.number;
    }
  }
  return flat;
}

function normalizePlayerRows(
  playerStatsRaw: any,
  lineupsRaw: any,
  incidentsRaw: any,
  event: any
): PlayerStatRow[] {
  const sources: any[] = [];
  for (const p of flattenPlayerSource(playerStatsRaw)) sources.push(p);
  for (const p of flattenPlayerSource(lineupsRaw)) sources.push(p);

  const homeTeamName = event?.home_team || 'Home';
  const awayTeamName = event?.away_team || 'Away';

  const rowsByKey = new Map<string, PlayerStatRow>();
  const order: string[] = [];

  const resolveIsHome = (p: any): boolean => {
    if (typeof p._isHome === 'boolean') return p._isHome;
    if (typeof p.is_home === 'boolean') return p.is_home;
    if (typeof p.isHome === 'boolean') return p.isHome;
    const side = String(p.side ?? p.team_side ?? p.home_away ?? '').toLowerCase();
    if (['home', 'h', 'local', '1'].includes(side)) return true;
    if (['away', 'a', 'visitor', '2'].includes(side)) return false;
    const teamName = p._teamName || p.team_name || (typeof p.team === 'string' ? p.team : p.team?.name);
    if (teamName) {
      if (sameTeam(teamName, homeTeamName)) return true;
      if (sameTeam(teamName, awayTeamName)) return false;
    }
    return true;
  };

  for (const raw of sources) {
    const flat = flattenSinglePlayer(raw);
    const name = pickPlayerNameOf(flat) || flat.name || '';
    if (!name) continue;
    const isHome = resolveIsHome(flat);
    const key = `${name.trim().toLowerCase()}|${isHome ? 'h' : 'a'}`;

    const getNum = (aliases: string[]) => numNullable(pickField(flat, aliases));

    const minutes = getNum(PLAYER_FIELD_ALIASES.minutes) ?? 0;
    const rating = getNum(PLAYER_FIELD_ALIASES.rating);
    const goals = getNum(PLAYER_FIELD_ALIASES.goals) ?? 0;
    const assists = getNum(PLAYER_FIELD_ALIASES.assists) ?? 0;
    const xg = getNum(PLAYER_FIELD_ALIASES.xg);
    const xa = getNum(PLAYER_FIELD_ALIASES.xa);
    const shots = getNum(PLAYER_FIELD_ALIASES.shots) ?? 0;
    const shotsOnTarget = getNum(PLAYER_FIELD_ALIASES.shotsOnTarget) ?? 0;
    const bigChancesMissed = getNum(PLAYER_FIELD_ALIASES.bigChancesMissed) ?? 0;
    const hitWoodwork = getNum(PLAYER_FIELD_ALIASES.hitWoodwork) ?? 0;
    const touches = getNum(PLAYER_FIELD_ALIASES.touches) ?? 0;
    const touchesInBox = getNum(PLAYER_FIELD_ALIASES.touchesInBox) ?? 0;
    const passes = getNum(PLAYER_FIELD_ALIASES.passes) ?? 0;
    const accuratePasses = getNum(PLAYER_FIELD_ALIASES.accuratePasses) ?? 0;
    let passAccuracy = getNum(PLAYER_FIELD_ALIASES.passAccuracy);
    if (passAccuracy == null && passes > 0) {
      passAccuracy = Math.round((accuratePasses / passes) * 1000) / 10;
    }
    const keyPasses = getNum(PLAYER_FIELD_ALIASES.keyPasses) ?? 0;
    const crossesAccurate = getNum(PLAYER_FIELD_ALIASES.crossesAccurate) ?? 0;
    const longBallsAccurate = getNum(PLAYER_FIELD_ALIASES.longBallsAccurate) ?? 0;
    const dribblesWon = getNum(PLAYER_FIELD_ALIASES.dribblesWon) ?? 0;
    const dribblesAttempted = getNum(PLAYER_FIELD_ALIASES.dribblesAttempted) ?? 0;
    const duelsWon = getNum(PLAYER_FIELD_ALIASES.duelsWon) ?? 0;
    const duelsTotal = getNum(PLAYER_FIELD_ALIASES.duelsTotal) ?? 0;
    const groundDuelsWon = getNum(PLAYER_FIELD_ALIASES.groundDuelsWon) ?? 0;
    const aerialDuelsWon = getNum(PLAYER_FIELD_ALIASES.aerialDuelsWon) ?? 0;
    const tackles = getNum(PLAYER_FIELD_ALIASES.tackles) ?? 0;
    const tacklesWon = getNum(PLAYER_FIELD_ALIASES.tacklesWon) ?? 0;
    const interceptions = getNum(PLAYER_FIELD_ALIASES.interceptions) ?? 0;
    const clearances = getNum(PLAYER_FIELD_ALIASES.clearances) ?? 0;
    const blocks = getNum(PLAYER_FIELD_ALIASES.blocks) ?? 0;
    const ballRecoveries = getNum(PLAYER_FIELD_ALIASES.ballRecoveries) ?? 0;
    const foulsCommitted = getNum(PLAYER_FIELD_ALIASES.foulsCommitted) ?? 0;
    const foulsDrawn = getNum(PLAYER_FIELD_ALIASES.foulsDrawn) ?? 0;
    const offsides = getNum(PLAYER_FIELD_ALIASES.offsides) ?? 0;
    const yellowCards = getNum(PLAYER_FIELD_ALIASES.yellowCards) ?? 0;
    const redCards = getNum(PLAYER_FIELD_ALIASES.redCards) ?? 0;
    const saves = getNum(PLAYER_FIELD_ALIASES.saves) ?? 0;
    const goalsConceded = getNum(PLAYER_FIELD_ALIASES.goalsConceded) ?? 0;
    const penaltiesSaved = getNum(PLAYER_FIELD_ALIASES.penaltiesSaved) ?? 0;
    const jerseyNumber = pickField(flat, PLAYER_FIELD_ALIASES.jerseyNumber);
    const position = String(pickField(flat, PLAYER_FIELD_ALIASES.position) || flat.position || '');

    const existing = rowsByKey.get(key);
    if (existing) {
      existing.minutes = Math.max(existing.minutes, minutes);
      if (existing.rating == null && rating != null) existing.rating = rating;
      existing.goals = Math.max(existing.goals, goals);
      existing.assists = Math.max(existing.assists, assists);
      if (existing.xg == null && xg != null) existing.xg = xg;
      if (existing.xa == null && xa != null) existing.xa = xa;
      existing.shots = Math.max(existing.shots, shots);
      existing.shotsOnTarget = Math.max(existing.shotsOnTarget, shotsOnTarget);
      existing.passes = Math.max(existing.passes, passes);
      existing.accuratePasses = Math.max(existing.accuratePasses, accuratePasses);
      if (existing.passAccuracy == null && passAccuracy != null) existing.passAccuracy = passAccuracy;
      existing.tackles = Math.max(existing.tackles, tackles);
      existing.interceptions = Math.max(existing.interceptions, interceptions);
      existing.saves = Math.max(existing.saves, saves);
      existing.yellowCards = Math.max(existing.yellowCards, yellowCards);
      existing.redCards = Math.max(existing.redCards, redCards);
      if (!existing.position && position) existing.position = position;
      if (existing.jerseyNumber == null && jerseyNumber != null) existing.jerseyNumber = jerseyNumber;
      continue;
    }

    const row: PlayerStatRow = {
      id: String(flat.id ?? flat.player_id ?? `${key}`),
      name,
      team: isHome ? homeTeamName : awayTeamName,
      isHome,
      position,
      jerseyNumber,
      isStarter: flat.is_starter ?? flat.isStarter ?? true,
      minutes,
      rating,
      goals,
      assists,
      xg,
      xa,
      shots,
      shotsOnTarget,
      bigChancesMissed,
      hitWoodwork,
      touches,
      touchesInBox,
      passes,
      accuratePasses,
      passAccuracy,
      keyPasses,
      crossesAccurate,
      longBallsAccurate,
      dribblesWon,
      dribblesAttempted,
      duelsWon,
      duelsTotal,
      groundDuelsWon,
      aerialDuelsWon,
      tackles,
      tacklesWon,
      interceptions,
      clearances,
      blocks,
      ballRecoveries,
      foulsCommitted,
      foulsDrawn,
      offsides,
      yellowCards,
      redCards,
      saves,
      goalsConceded,
      penaltiesSaved,
      raw: flat,
    };

    rowsByKey.set(key, row);
    order.push(key);
  }

  const incList = normalizeStatsPayload(incidentsRaw).items;
  for (const inc of incList) {
    if (!inc || typeof inc !== 'object') continue;
    const type = String(inc.type || inc.incident_type || inc.event_type || '').toLowerCase();
    const detail = String(inc.detail || inc.description || '').toLowerCase();
    const text = `${type} ${detail}`;
    const pName = inc.player || inc.player_name || inc.player?.name || '';
    if (!pName) continue;

    const isHome =
      typeof inc.is_home === 'boolean' ? inc.is_home :
      typeof inc.isHome === 'boolean' ? inc.isHome :
      ['home', 'h', 'local'].includes(String(inc.side || inc.team_side || '').toLowerCase());

    const key = `${String(pName).trim().toLowerCase()}|${isHome ? 'h' : 'a'}`;
    let row = rowsByKey.get(key);
    if (!row) {
      row = {
        id: key,
        name: String(pName),
        team: isHome ? homeTeamName : awayTeamName,
        isHome,
        position: '',
        isStarter: false,
        minutes: 0,
        rating: null,
        goals: 0, assists: 0, xg: null, xa: null,
        shots: 0, shotsOnTarget: 0, bigChancesMissed: 0, hitWoodwork: 0,
        touches: 0, touchesInBox: 0, passes: 0, accuratePasses: 0, passAccuracy: null,
        keyPasses: 0, crossesAccurate: 0, longBallsAccurate: 0,
        dribblesWon: 0, dribblesAttempted: 0, duelsWon: 0, duelsTotal: 0,
        groundDuelsWon: 0, aerialDuelsWon: 0, tackles: 0, tacklesWon: 0,
        interceptions: 0, clearances: 0, blocks: 0, ballRecoveries: 0,
        foulsCommitted: 0, foulsDrawn: 0, offsides: 0,
        yellowCards: 0, redCards: 0, saves: 0, goalsConceded: 0, penaltiesSaved: 0,
        raw: inc,
      };
      rowsByKey.set(key, row);
      order.push(key);
    }

    const isGoal = type.includes('goal') && !type.includes('own') && !type.includes('disallow');
    const isSecondYellow = text.includes('second yellow') || (text.includes('yellow') && text.includes('red'));
    const isYellow = text.includes('yellow') && !isSecondYellow;
    const isRed = text.includes('red') && !isSecondYellow || isSecondYellow;

    if (isGoal && row.goals === 0) row.goals += 1;
    if (isYellow && row.yellowCards === 0) row.yellowCards += 1;
    if (isRed && row.redCards === 0) row.redCards += 1;
  }

  return order.map((k) => rowsByKey.get(k)!).filter(Boolean);
}

/* =========================== STANDINGS NORMALIZER =========================== */

function normalizeForm(raw: any): string {
  if (!raw) return '';
  if (typeof raw === 'string') return raw.toUpperCase().replace(/[^WDL]/g, '').slice(0, 5);
  if (Array.isArray(raw)) {
    return raw
      .map((x: any) => {
        if (typeof x === 'string') return x[0];
        if (x?.result) return String(x.result)[0];
        if (x?.outcome) return String(x.outcome)[0];
        if (typeof x?.won === 'boolean') return x.won ? 'W' : 'L';
        return '';
      })
      .join('')
      .toUpperCase()
      .slice(0, 5);
  }
  return '';
}

function normalizeStandingsRows(rawRows: any[]): StandingsRow[] {
  return rawRows.map((r: any, idx: number) => {
    const all = r.all || r.overall || {};
    const home = r.home || {};
    const away = r.away || {};

    const team =
      r.team?.name || r.team_name || r.teamName || r.name ||
      (typeof r.team === 'string' ? r.team : '') || r.club?.name || r.participant?.name || `Tim ${idx + 1}`;

    const played = num(r.played, r.matches_played, r.games_played, r.p, all.played, all.matches_played);
    const won = num(r.won, r.wins, r.w, all.won, all.wins);
    const drawn = num(r.drawn, r.draws, r.d, all.drawn, all.draws);
    const lost = num(r.lost, r.losses, r.l, all.lost, all.losses);
    const gf = num(r.goals_for, r.gf, r.scored, r.goalsFor, all.goals_for, all.gf);
    const ga = num(r.goals_against, r.ga, r.conceded, r.goalsAgainst, all.goals_against, all.ga);
    const gd = num(r.goal_difference, r.gd, r.goalDiff, gf - ga);
    const points = num(r.points, r.pts, r.score, all.points);
    const position = num(r.position, r.rank, r.place, r.pos, idx + 1);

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
      form: normalizeForm(r.form ?? r.last_5 ?? r.recent_form ?? r.form_string),
      homePlayed: num(home.played, r.home_played),
      homeWon: num(home.won, r.home_won),
      homeDrawn: num(home.drawn, r.home_drawn),
      homeLost: num(home.lost, r.home_lost),
      homeGf: num(home.goals_for, home.gf, r.home_gf),
      homeGa: num(home.goals_against, home.ga, r.home_ga),
      awayPlayed: num(away.played, r.away_played),
      awayWon: num(away.won, r.away_won),
      awayDrawn: num(away.drawn, r.away_drawn),
      awayLost: num(away.lost, r.away_lost),
      awayGf: num(away.goals_for, away.gf, r.away_gf),
      awayGa: num(away.goals_against, away.ga, r.away_ga),
      cleanSheets: numNullable(r.clean_sheets, r.cleanSheets) ?? undefined,
      failedToScore: numNullable(r.failed_to_score, r.failedToScore) ?? undefined,
      xg: numNullable(r.xg, r.expected_goals),
      xga: numNullable(r.xga, r.expected_goals_against),
      xpts: numNullable(r.xpts, r.expected_points),
      raw: r,
    };
  });
}

function normalizeStandings(payload: any): StandingsGroup[] {
  if (!payload) return [];
  const arr = Array.isArray(payload) ? payload : [];

  if (arr.length > 0 && arr[0] && Array.isArray(arr[0].rows)) {
    return arr.map((g: any, i: number) => ({
      title: g.title || g.name || g.group || `Grup ${i + 1}`,
      rows: normalizeStandingsRows(g.rows || []),
    }));
  }

  if (arr.length > 0 && (arr[0].team || arr[0].team_name || arr[0].name)) {
    return [{ title: 'Klasemen', rows: normalizeStandingsRows(arr) }];
  }

  if (payload && typeof payload === 'object') {
    const inner =
      payload.items || payload.results || payload.rows ||
      payload.standings || payload.table || payload.data;
    if (Array.isArray(inner) && inner.length > 0) {
      return [{ title: 'Klasemen', rows: normalizeStandingsRows(inner) }];
    }
  }
  return [];
}

/* =========================== LINEUP & STATUS HELPERS =========================== */

function lineupHasStarters(lineups: any): boolean {
  const tryList = (side: any): any[] => {
    if (!side) return [];
    for (const k of [
      'starters', 'starting', 'starting_lineups', 'startingLineups',
      'startXI', 'start_xi', 'starters_list', 'eleven',
      'lineup', 'lineups', 'players',
    ]) {
      const v = side[k];
      if (Array.isArray(v) && v.length > 0) return v;
    }
    return [];
  };
  const home = lineups?.lineups?.home ?? lineups?.home;
  const away = lineups?.lineups?.away ?? lineups?.away;
  return tryList(home).length > 0 || tryList(away).length > 0;
}

function getSubstitutes(lineups: any, side: 'home' | 'away'): any[] {
  const s = lineups?.lineups?.[side] ?? lineups?.[side];
  if (!s) return [];
  return s.substitutes || s.bench || [];
}

function getMatchStatusInfo(event: any, incidentList: any[]) {
  const rawStatus = String(event?.status ?? event?.match_status ?? '').toLowerCase();

  const isFinished =
    rawStatus.includes('finish') ||
    rawStatus.includes('full') ||
    ['ft', 'ended', 'complete', 'completed', 'aet', 'pen'].includes(rawStatus) ||
    event?.is_finished === true;

  const isHalftime =
    (rawStatus.includes('half') && !rawStatus.includes('second') && !rawStatus.includes('2')) ||
    ['ht', 'halftime', 'half_time'].includes(rawStatus);

  const isLive =
    !isFinished &&
    !isHalftime &&
    (rawStatus.includes('live') ||
      rawStatus.includes('progress') ||
      rawStatus.includes('1st') ||
      rawStatus.includes('2nd') ||
      ['1h', '2h', 'live', 'inplay', 'in_play', 'playing'].includes(rawStatus));

  const isUpcoming =
    !isFinished &&
    !isLive &&
    !isHalftime &&
    (rawStatus.includes('upcoming') ||
      rawStatus.includes('sched') ||
      rawStatus.includes('not_started') ||
      ['ns', 'pre', 'prematch', 'tbd'].includes(rawStatus));

  const explicitMin = numNullable(
    event?.minute,
    event?.elapsed,
    event?.current_minute,
    event?.match_minute,
    event?.time_elapsed,
    event?.minute_played,
    event?.live_minute,
    event?.clock
  );

  let maxIncMin = 0;
  for (const inc of incidentList) {
    const m = numNullable(inc?.minute, inc?.time);
    if (m != null && m > maxIncMin) maxIncMin = m;
  }

  let label = '';
  let subLabel = '';
  let live = false;

  if (isFinished) {
    label = 'FT';
    subLabel = 'Selesai';
  } else if (isHalftime) {
    label = 'HT';
    subLabel = 'Babak 1';
    live = true;
  } else if (isLive) {
    live = true;
    const m = explicitMin ?? (maxIncMin > 0 ? maxIncMin : null);
    label = m != null ? `${m}'` : 'LIVE';
    subLabel =
      rawStatus.includes('1st') || rawStatus.includes('1h')
        ? 'Babak 1'
        : rawStatus.includes('2nd') || rawStatus.includes('2h')
        ? 'Babak 2'
        : 'Berlangsung';
  } else if (isUpcoming) {
    label = 'VS';
    subLabel = 'Belum Mulai';
    if (event?.event_date) {
      const d = new Date(event.event_date);
      if (!Number.isNaN(d.getTime())) {
        subLabel =
          d.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'Asia/Jakarta',
          }) + ' WIB';
      }
    }
  } else {
    if (explicitMin != null) {
      live = true;
      label = `${explicitMin}'`;
      subLabel = 'Berlangsung';
    } else if (maxIncMin > 0) {
      label = `${maxIncMin}'`;
      subLabel = 'Menit';
    } else {
      label = 'VS';
      subLabel = '';
    }
  }

  return { label, subLabel, live, isFinished, isUpcoming };
}

/* =========================== PENANDA KAPTEN =========================== */

// Salinan lineup khusus tampilan: nama kapten diberi "(C)".
// Data asli tidak diubah agar pencocokan statistik pemain tetap benar.
function markCaptains(node: any): any {
  if (Array.isArray(node)) return node.map(markCaptains);
  if (!node || typeof node !== 'object') return node;

  const out: any = {};
  for (const [k, v] of Object.entries(node)) out[k] = markCaptains(v);

  if (node.captain === true || node.is_captain === true) {
    const add = (obj: any) => {
      for (const k of ['name', 'short_name', 'player_name', 'display_name']) {
        if (typeof obj[k] === 'string' && obj[k]) obj[k] = `${obj[k]} (C)`;
      }
    };
    add(out);
    if (out.player && typeof out.player === 'object') add(out.player);
  }
  return out;
}

/* =========================== COMPONENT =========================== */

type Props = {
  event?: any;
  stats?: any;
  playerStats?: any;
  lineups?: any;
  incidents?: any;
  standings?: any;
  info?: MatchInfo;
  data?: {
    event?: any;
    stats?: any;
    playerStats?: any;
    lineups?: any;
    incidents?: any;
    standings?: any;
  };
};

export default function MatchAnalysisClient(props: Props) {
  const event = props.event ?? props.data?.event ?? {};
  const rawStats = props.stats ?? props.data?.stats;
  const rawPlayerStats = props.playerStats ?? props.data?.playerStats;
  const lineups = props.lineups ?? props.data?.lineups;
  const incidents = props.incidents ?? props.data?.incidents;
  const rawStandings = props.standings ?? props.data?.standings;

  const [activeTab, setActiveTab] = useState<'lineup' | 'statistik' | 'pemain' | 'klasemen'>('lineup');
  const [period, setPeriod] = useState<string>('FT');
  const [category, setCategory] = useState<StatCategory | 'semua'>('semua');
  const [playerSearch, setPlayerSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState<'all' | 'home' | 'away'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'rating' | 'minutes' | 'goals' | 'shots'>('default');
  const [expandedPlayerId, setExpandedPlayerId] = useState<string | null>(null);

  const statsNorm = useMemo(() => normalizeStatsPayload(rawStats), [rawStats]);
  const pairsByPeriod = useMemo(() => (rawStats ? collectRawPairsByPeriod(rawStats) : {}), [rawStats]);
  const rawPeriodMaps = useMemo(() => buildPeriodMaps(pairsByPeriod), [pairsByPeriod]);
  const periodMaps = useMemo(() => completeHalfPeriods(rawPeriodMaps), [rawPeriodMaps]);

  const availablePeriods = useMemo(() => {
    const found = Object.keys(periodMaps).filter((p) => (periodMaps[p]?.size ?? 0) > 0);
    const ordered = PERIOD_ORDER.filter((p) => found.includes(p));
    for (const p of found) if (!ordered.includes(p)) ordered.push(p);
    return ordered.length > 0 ? ordered : ['FT'];
  }, [periodMaps]);

  const currentPeriod = availablePeriods.includes(period) ? period : availablePeriods[0];
  const currentMap = useMemo(
    () => periodMaps[currentPeriod] || new Map<string, StatEntry>(),
    [periodMaps, currentPeriod]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<StatCategory | 'semua', number> = {
      semua: 0, ringkasan: 0, serangan: 0, umpan: 0, pertahanan: 0, kiper: 0, disiplin: 0, lainnya: 0,
    };
    for (const canon of currentMap.keys()) {
      counts.semua++;
      const def = CANONICAL_DEF_MAP[canon];
      const cat: StatCategory = def?.category ?? 'lainnya';
      counts[cat]++;
    }
    return counts;
  }, [currentMap]);

  const teamStatItems = useMemo(() => mapToTeamStatItems(currentMap, category), [currentMap, category]);

  const playerRows = useMemo(
    () => normalizePlayerRows(rawPlayerStats, lineups, incidents, event),
    [rawPlayerStats, lineups, incidents, event]
  );

  const filteredPlayers = useMemo(() => {
    let rows = playerRows;
    if (playerSearch.trim()) {
      const q = playerSearch.trim().toLowerCase();
      rows = rows.filter((r) => r.name.toLowerCase().includes(q));
    }
    if (teamFilter === 'home') rows = rows.filter((r) => r.isHome);
    if (teamFilter === 'away') rows = rows.filter((r) => !r.isHome);

    const sorted = [...rows];
    if (sortBy === 'rating') sorted.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    else if (sortBy === 'minutes') sorted.sort((a, b) => b.minutes - a.minutes);
    else if (sortBy === 'goals') sorted.sort((a, b) => b.goals - a.goals || b.assists - a.assists);
    else if (sortBy === 'shots') sorted.sort((a, b) => b.shots - a.shots);
    return sorted;
  }, [playerRows, playerSearch, teamFilter, sortBy]);

  const standingsGroups = useMemo(() => normalizeStandings(rawStandings), [rawStandings]);
  const totalStandingsCount = useMemo(
    () => standingsGroups.reduce((sum, g) => sum + g.rows.length, 0),
    [standingsGroups]
  );

  const totalStatsCount = useMemo(() => {
    let count = 0;
    for (const map of Object.values(periodMaps)) count = Math.max(count, map.size);
    return count || statsNorm.items.length;
  }, [periodMaps, statsNorm]);

  const incidentList = useMemo(() => {
    if (Array.isArray(incidents)) return incidents;
    if (Array.isArray(incidents?.incidents)) return incidents.incidents;
    if (Array.isArray(incidents?.results)) return incidents.results;
    if (Array.isArray(incidents?.items)) return incidents.items;
    if (Array.isArray(incidents?.events)) return incidents.events;
    if (Array.isArray(incidents?.match_events)) return incidents.match_events;
    if (Array.isArray(incidents?.matchEvents)) return incidents.matchEvents;
    return [];
  }, [incidents]);

  const info = props.info;
  const shownLineups = useMemo(() => markCaptains(lineups), [lineups]);

  const lineupReady = useMemo(() => lineupHasStarters(lineups), [lineups]);
  const homeSubs = useMemo(() => getSubstitutes(shownLineups, 'home'), [shownLineups]);
  const awaySubs = useMemo(() => getSubstitutes(shownLineups, 'away'), [shownLineups]);

  const statusInfo = useMemo(() => getMatchStatusInfo(event, incidentList), [event, incidentList]);

  const goalEvents = useMemo(() => {
    return incidentList
      .filter((inc: any) => {
        const t = String(inc?.type || inc?.incident_type || inc?.event_type || '').toLowerCase();
        return t.includes('goal') && !t.includes('own') && !t.includes('disallow');
      })
      .sort((a: any, b: any) => num(a?.minute, a?.time) - num(b?.minute, b?.time));
  }, [incidentList]);

  const homeGoalEvents = useMemo(
    () => goalEvents.filter((g: any) => Boolean(g.is_home ?? g.isHome)),
    [goalEvents]
  );

  const awayGoalEvents = useMemo(
    () => goalEvents.filter((g: any) => !(g.is_home ?? g.isHome)),
    [goalEvents]
  );

  const homeTeamName = event?.home_team || 'Home';
  const awayTeamName = event?.away_team || 'Away';

  return (
    <div className="w-full space-y-4 text-gray-100">

      {/* ============================ TAB BAR ============================ */}
      <div className="flex flex-wrap items-center gap-5 border-b border-white/10 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('lineup')}
          className={`flex items-center gap-2 border-b-2 pb-2 text-sm font-semibold transition ${
            activeTab === 'lineup'
              ? 'border-blue-500 text-blue-400'
              : 'border-transparent text-gray-300 hover:text-white'
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          Lineup
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('statistik')}
          className={`flex items-center gap-2 border-b-2 pb-2 text-sm font-semibold transition ${
            activeTab === 'statistik'
              ? 'border-blue-500 text-blue-400'
              : 'border-transparent text-gray-300 hover:text-white'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Statistik
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-gray-200">
            {totalStatsCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pemain')}
          className={`flex items-center gap-2 border-b-2 pb-2 text-sm font-semibold transition ${
            activeTab === 'pemain'
              ? 'border-blue-500 text-blue-400'
              : 'border-transparent text-gray-300 hover:text-white'
          }`}
        >
          <Users className="h-4 w-4" />
          Pemain
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-gray-200">
            {playerRows.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('klasemen')}
          className={`flex items-center gap-2 border-b-2 pb-2 text-sm font-semibold transition ${
            activeTab === 'klasemen'
              ? 'border-blue-500 text-blue-400'
              : 'border-transparent text-gray-300 hover:text-white'
          }`}
        >
          <Trophy className="h-4 w-4" />
          Klasemen
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-gray-200">
            {totalStandingsCount}
          </span>
        </button>
      </div>

      {/* ============================ TAB 1: LINEUP ============================ */}
      {activeTab === 'lineup' && (
        <div className="space-y-4">

          {/* SCOREBOARD */}
          <section className="rounded-2xl border border-gold-500/30 bg-gradient-to-r from-pitch-950 via-[#0b1f16] to-pitch-950 p-4 md:p-5 shadow-xl">
            <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 md:gap-6">

              <div className="flex flex-col items-center md:items-end gap-1.5 min-w-0">
                <ApiImage kind="team" id={event?.home_team_id} alt={homeTeamName} className="h-14 w-14 md:h-16 md:w-16 object-contain" />
                <span className="text-base md:text-xl font-black text-white uppercase tracking-wide truncate max-w-full text-center md:text-right">
                  {homeTeamName}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">
                  Home
                </span>

                {homeGoalEvents.length > 0 && (
                  <div className="mt-1 flex flex-col items-center md:items-end gap-1">
                    {homeGoalEvents.map((g: any, idx: number) => (
                      <div
                        key={idx}
                        className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 border border-red-500/30 px-2.5 py-0.5 text-[11px] font-bold max-w-full"
                      >
                        <span className="text-gold-400 font-black tabular-nums shrink-0">
                          ⚽ {g.minute}'
                        </span>
                        <span className="text-white truncate">
                          {g.player || g.player_name || 'Gol'}
                        </span>
                        {g.assist && (
                          <span className="text-[10px] text-gray-400 font-normal truncate hidden sm:inline">
                            • {g.assist}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center gap-1.5 shrink-0 pt-1">
                <div className="flex items-center gap-3 rounded-xl bg-pitch-950/90 border border-gold-500/30 px-4 py-2 shadow-inner">
                  <span className="text-2xl md:text-3xl font-black text-white tabular-nums">
                    {event?.home_score ?? 0}
                  </span>
                  <span className="text-lg md:text-xl font-black text-gold-500/70">-</span>
                  <span className="text-2xl md:text-3xl font-black text-white tabular-nums">
                    {event?.away_score ?? 0}
                  </span>
                </div>

                <div
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-black uppercase tracking-wider border ${
                    statusInfo.live
                      ? 'bg-red-500/20 text-red-300 border-red-500/40'
                      : 'bg-gold-500/15 text-gold-300 border-gold-500/30'
                  }`}
                >
                  {statusInfo.live && (
                    <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse" />
                  )}
                  <span>{statusInfo.label}</span>
                  {statusInfo.subLabel && (
                    <span className="opacity-80 font-semibold">• {statusInfo.subLabel}</span>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-center md:items-start gap-1.5 min-w-0">
                <ApiImage kind="team" id={event?.away_team_id} alt={awayTeamName} className="h-14 w-14 md:h-16 md:w-16 object-contain" />
                <span className="text-base md:text-xl font-black text-white uppercase tracking-wide truncate max-w-full text-center md:text-left">
                  {awayTeamName}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400">
                  Away
                </span>

                {awayGoalEvents.length > 0 && (
                  <div className="mt-1 flex flex-col items-center md:items-start gap-1">
                    {awayGoalEvents.map((g: any, idx: number) => (
                      <div
                        key={idx}
                        className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 border border-blue-500/30 px-2.5 py-0.5 text-[11px] font-bold max-w-full"
                      >
                        <span className="text-gold-400 font-black tabular-nums shrink-0">
                          ⚽ {g.minute}'
                        </span>
                        <span className="text-white truncate">
                          {g.player || g.player_name || 'Gol'}
                        </span>
                        {g.assist && (
                          <span className="text-[10px] text-gray-400 font-normal truncate hidden sm:inline">
                            • {g.assist}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </section>

          {/* STARTING XI */}
          <section className="rounded-xl border border-white/10 bg-[#081611] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                <Users className="h-4 w-4 text-gold-500" /> Starting XI
              </h2>
              <span className="text-xs text-gray-400">
                {homeTeamName} vs {awayTeamName}
              </span>
            </div>

            {!lineupReady && (
              <div className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                <div className="font-semibold">Data lineup belum tersedia dari API.</div>
                <div className="mt-1 text-amber-300/80">
                  Biasanya lineup dirilis sekitar 60 menit sebelum kick-off.
                </div>
              </div>
            )}

            <div className="relative">
              <PitchView
                lineups={shownLineups}
                homeTeamName={homeTeamName}
                awayTeamName={awayTeamName}
              />
            </div>

            {/* Pelatih di kiri & kanan, pemain terbaik di tengah */}
            <div className="mt-3 grid grid-cols-3 items-center gap-2 text-[10px] md:text-xs">
              <div className="flex min-w-0 flex-col items-start gap-1 md:flex-row md:items-center">
                <ApiImage kind="manager" id={info?.homeCoachId} alt="" className="h-8 w-8 md:h-10 md:w-10 shrink-0 rounded-full bg-slate-200 object-cover object-top" />
                <p className="max-w-full truncate font-bold text-red-300">
                  {info?.homeCoach && `Pelatih: ${info.homeCoach}`}
                </p>
              </div>
              <div className="flex min-w-0 flex-col items-center gap-1 text-center">
                <ApiImage kind="player" id={info?.manOfTheMatch?.id} alt="" className="h-14 w-14 rounded-full border-2 border-gold-400 bg-slate-200 object-cover object-top" />
                <p className="max-w-full font-bold text-gold-400">
                  {info?.manOfTheMatch &&
                    `⭐ Pemain Terbaik: ${info.manOfTheMatch.name} (${info.manOfTheMatch.rating.toFixed(1)})`}
                </p>
              </div>
              <div className="flex min-w-0 flex-col items-end gap-1 md:flex-row-reverse md:items-center">
                <ApiImage kind="manager" id={info?.awayCoachId} alt="" className="h-8 w-8 md:h-10 md:w-10 shrink-0 rounded-full bg-slate-200 object-cover object-top" />
                <p className="max-w-full truncate font-bold text-blue-300">
                  {info?.awayCoach && `Pelatih: ${info.awayCoach}`}
                </p>
              </div>
            </div>

            {/* BENCH */}
            {(homeSubs.length > 0 || awaySubs.length > 0) && (
              <div className="mt-5 border-t border-white/10 pt-4">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-300">
                  Pemain Cadangan (Bench)
                </h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="mb-2 text-[11px] font-bold text-red-400">
                      {homeTeamName}
                    </p>
                    <ul className="space-y-1">
                      {homeSubs.map((p: any, i: number) => (
                        <li
                          key={p.id ?? i}
                          className="flex items-center gap-2 rounded border border-white/5 bg-white/5 p-1.5 text-xs text-gray-200"
                        >
                          <span className="flex h-5 w-5 items-center justify-center rounded-full border border-red-500/30 bg-red-600/20 text-[9px] font-bold text-red-400">
                            {p.jersey_number ?? p.shirt_number ?? p.number ?? '-'}
                          </span>
                          <ApiImage kind="player" id={p.player_id ?? p.player?.id ?? p.id} alt="" className="h-7 w-7 shrink-0 rounded-full bg-slate-200 object-cover object-top" />
                          <span className="truncate">
                            {p.short_name || p.name || p.player_name || 'Pemain'}
                          </span>
                          {p.position && (
                            <span className="ml-auto text-[10px] text-gray-400">
                              ({p.position})
                            </span>
                          )}
                        </li>
                      ))}
                      {homeSubs.length === 0 && (
                        <li className="rounded border border-dashed border-white/10 p-2 text-center text-[11px] italic text-gray-500">
                          Tidak ada data cadangan
                        </li>
                      )}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-2 text-[11px] font-bold text-blue-400">
                      {awayTeamName}
                    </p>
                    <ul className="space-y-1">
                      {awaySubs.map((p: any, i: number) => (
                        <li
                          key={p.id ?? i}
                          className="flex items-center gap-2 rounded border border-white/5 bg-white/5 p-1.5 text-xs text-gray-200"
                        >
                          <span className="flex h-5 w-5 items-center justify-center rounded-full border border-blue-500/30 bg-blue-600/20 text-[9px] font-bold text-blue-400">
                            {p.jersey_number ?? p.shirt_number ?? p.number ?? '-'}
                          </span>
                          <ApiImage kind="player" id={p.player_id ?? p.player?.id ?? p.id} alt="" className="h-7 w-7 shrink-0 rounded-full bg-slate-200 object-cover object-top" />
                          <span className="truncate">
                            {p.short_name || p.name || p.player_name || 'Pemain'}
                          </span>
                          {p.position && (
                            <span className="ml-auto text-[10px] text-gray-400">
                              ({p.position})
                            </span>
                          )}
                        </li>
                      ))}
                      {awaySubs.length === 0 && (
                        <li className="rounded border border-dashed border-white/10 p-2 text-center text-[11px] italic text-gray-500">
                          Tidak ada data cadangan
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* TIMELINE */}
          <MatchIncidents
            incidents={incidentList}
            homeTeamName={homeTeamName}
            awayTeamName={awayTeamName}
          />
        </div>
      )}

      {/* ============================ TAB 2: STATISTIK ============================ */}
      {activeTab === 'statistik' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Clock className="h-4 w-4 text-gray-400" />
            {availablePeriods.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  currentPeriod === p
                    ? 'bg-blue-600 text-white'
                    : 'bg-white/10 text-gray-200 hover:bg-white/20'
                }`}
              >
                {PERIOD_LABELS[p] || p}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['semua', 'Semua'],
                ['ringkasan', 'Ringkasan'],
                ['serangan', 'Serangan'],
                ['umpan', 'Umpan'],
                ['pertahanan', 'Pertahanan'],
                ['kiper', 'Kiper'],
                ['disiplin', 'Disiplin'],
                ['lainnya', 'Lainnya'],
              ] as [StatCategory | 'semua', string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  category === key
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-slate-800 hover:bg-gray-200'
                }`}
              >
                {label} ({categoryCounts[key] ?? 0})
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-900">
            <span>{homeTeamName}</span>
            <span className="text-slate-500">vs</span>
            <span>{awayTeamName}</span>
          </div>

          {teamStatItems.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-center text-sm text-gray-300">
              Belum ada data statistik pertandingan untuk babak ini.
            </div>
          ) : (
            <div className="space-y-4 rounded-xl border border-white/10 bg-[#081611] p-4">
              {teamStatItems.map((stat) => (
                <div key={stat.type} className="space-y-1.5">
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <div className="text-right text-sm font-bold text-sky-400">
                      {stat.homeDisplay}
                    </div>
                    <div className="min-w-[180px] text-center text-xs font-medium text-gray-100">
                      {stat.label}
                      {stat.estimated && (
                        <span className="ml-1 text-[10px] text-gray-400">(est.)</span>
                      )}
                    </div>
                    <div className="text-left text-sm font-bold text-orange-400">
                      {stat.awayDisplay}
                    </div>
                  </div>

                  <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full bg-sky-500 transition-all"
                      style={{ width: `${stat.homePct}%` }}
                    />
                    <div
                      className="h-full bg-orange-500 transition-all"
                      style={{ width: `${stat.awayPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================ TAB 3: PEMAIN ============================ */}
      {activeTab === 'pemain' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={playerSearch}
                onChange={(e) => setPlayerSearch(e.target.value)}
                placeholder="Cari pemain..."
                className="w-full rounded-lg bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value as 'all' | 'home' | 'away')}
              className="rounded-lg bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Semua Tim</option>
              <option value="home">{homeTeamName}</option>
              <option value="away">{awayTeamName}</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'default' | 'rating' | 'minutes' | 'goals' | 'shots')
              }
              className="rounded-lg bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="default">Default</option>
              <option value="rating">Rating</option>
              <option value="minutes">Menit</option>
              <option value="goals">Gol</option>
              <option value="shots">Shots</option>
            </select>
          </div>

          {filteredPlayers.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-center text-sm text-gray-300">
              Belum ada data statistik pemain untuk pertandingan ini.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#081611]">
              <table className="w-full min-w-[900px] text-left text-xs text-gray-100">
                <thead className="border-b border-white/10 bg-white/5 text-[11px] uppercase tracking-wide text-gray-300">
                  <tr>
                    <th className="px-3 py-2.5 text-center">#</th>
                    <th className="px-3 py-2.5">Pemain</th>
                    <th className="px-2 py-2.5 text-center">Tim</th>
                    <th className="px-2 py-2.5 text-center">Menit</th>
                    <th className="px-2 py-2.5 text-center">Rating</th>
                    <th className="px-2 py-2.5 text-center">G</th>
                    <th className="px-2 py-2.5 text-center">A</th>
                    <th className="px-2 py-2.5 text-center">Shots</th>
                    <th className="px-2 py-2.5 text-center">SOT</th>
                    <th className="px-2 py-2.5 text-center">xG</th>
                    <th className="px-2 py-2.5 text-center">Pass</th>
                    <th className="px-2 py-2.5 text-center">Acc%</th>
                    <th className="px-2 py-2.5 text-center">Tkl</th>
                    <th className="px-2 py-2.5 text-center">Int</th>
                    <th className="px-2 py-2.5 text-center">Saves</th>
                    <th className="px-2 py-2.5 text-center">Krt</th>
                    <th className="px-2 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {filteredPlayers.map((p, idx) => {
                    const isExpanded = expandedPlayerId === p.id;
                    return (
                      <Fragment key={`${p.id}-${idx}`}>
                        <tr
                          onClick={() => setExpandedPlayerId(isExpanded ? null : p.id)}
                          className="cursor-pointer border-b border-white/5 transition hover:bg-white/10"
                        >
                          <td className="px-3 py-2.5 text-center text-gray-400">{idx + 1}</td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              {p.jerseyNumber != null && (
                                <span className="inline-flex min-w-[24px] items-center justify-center rounded bg-white/10 px-1.5 py-0.5 text-[11px] font-semibold text-gray-200">
                                  {p.jerseyNumber}
                                </span>
                              )}
                              <span className="font-medium text-white">{p.name}</span>
                              {p.position && (
                                <span className="text-[11px] text-gray-400">{p.position}</span>
                              )}
                            </div>
                          </td>
                          <td className="px-2 py-2.5 text-center text-gray-300">
                            {p.isHome ? 'H' : 'A'}
                          </td>
                          <td className="px-2 py-2.5 text-center text-gray-200">{p.minutes}</td>
                          <td className="px-2 py-2.5 text-center text-gray-200">
                            {p.rating != null ? p.rating.toFixed(1) : '-'}
                          </td>
                          <td className="px-2 py-2.5 text-center font-semibold text-white">
                            {p.goals > 0 ? p.goals : '-'}
                          </td>
                          <td className="px-2 py-2.5 text-center font-semibold text-white">
                            {p.assists > 0 ? p.assists : '-'}
                          </td>
                          <td className="px-2 py-2.5 text-center text-gray-200">{p.shots}</td>
                          <td className="px-2 py-2.5 text-center text-gray-200">{p.shotsOnTarget}</td>
                          <td className="px-2 py-2.5 text-center text-gray-200">
                            {p.xg != null ? p.xg.toFixed(2) : '-'}
                          </td>
                          <td className="px-2 py-2.5 text-center text-gray-200">{p.passes}</td>
                          <td className="px-2 py-2.5 text-center text-gray-200">
                            {p.passAccuracy != null ? `${Math.round(p.passAccuracy)}%` : '-'}
                          </td>
                          <td className="px-2 py-2.5 text-center text-gray-200">{p.tackles}</td>
                          <td className="px-2 py-2.5 text-center text-gray-200">
                            {p.interceptions}
                          </td>
                          <td className="px-2 py-2.5 text-center text-gray-200">{p.saves}</td>
                          <td className="px-2 py-2.5 text-center">
                            <span className="inline-flex items-center gap-1">
                              {p.yellowCards > 0 && (
                                <span className="inline-block h-3 w-2 rounded-sm bg-yellow-400" />
                              )}
                              {p.redCards > 0 && (
                                <span className="inline-block h-3 w-2 rounded-sm bg-red-500" />
                              )}
                              {p.yellowCards === 0 && p.redCards === 0 && '-'}
                            </span>
                          </td>
                          <td className="px-2 py-2.5 text-right">
                            <ChevronRight
                              className={`h-4 w-4 text-gray-400 transition-transform ${
                                isExpanded ? 'rotate-90' : ''
                              }`}
                            />
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="border-b border-white/10 bg-white/[0.03]">
                            <td colSpan={17} className="px-4 py-3">
                              <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-gray-300 sm:grid-cols-3 lg:grid-cols-4">
                                <span>Assists: <b className="text-white">{p.assists}</b></span>
                                <span>xA: <b className="text-white">{p.xa != null ? p.xa.toFixed(2) : '-'}</b></span>
                                <span>Big Chances Missed: <b className="text-white">{p.bigChancesMissed}</b></span>
                                <span>Hit Woodwork: <b className="text-white">{p.hitWoodwork}</b></span>
                                <span>Touches: <b className="text-white">{p.touches}</b></span>
                                <span>Touches in Box: <b className="text-white">{p.touchesInBox}</b></span>
                                <span>Accurate Passes: <b className="text-white">{p.accuratePasses}</b></span>
                                <span>Key Passes: <b className="text-white">{p.keyPasses}</b></span>
                                <span>Accurate Crosses: <b className="text-white">{p.crossesAccurate}</b></span>
                                <span>Long Balls: <b className="text-white">{p.longBallsAccurate}</b></span>
                                <span>Dribbles Won: <b className="text-white">{p.dribblesWon}/{p.dribblesAttempted}</b></span>
                                <span>Duels Won: <b className="text-white">{p.duelsWon}/{p.duelsTotal}</b></span>
                                <span>Ground Duels: <b className="text-white">{p.groundDuelsWon}</b></span>
                                <span>Aerial Duels: <b className="text-white">{p.aerialDuelsWon}</b></span>
                                <span>Tackles Won: <b className="text-white">{p.tacklesWon}/{p.tackles}</b></span>
                                <span>Clearances: <b className="text-white">{p.clearances}</b></span>
                                <span>Blocks: <b className="text-white">{p.blocks}</b></span>
                                <span>Ball Recoveries: <b className="text-white">{p.ballRecoveries}</b></span>
                                <span>Fouls: <b className="text-white">{p.foulsCommitted}</b></span>
                                <span>Fouls Drawn: <b className="text-white">{p.foulsDrawn}</b></span>
                                <span>Offsides: <b className="text-white">{p.offsides}</b></span>
                                <span>Goals Conceded: <b className="text-white">{p.goalsConceded}</b></span>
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

      {/* ============================ TAB 4: KLASEMEN ============================ */}
      {activeTab === 'klasemen' && (
        <div className="space-y-4">
          {standingsGroups.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-center text-sm text-gray-300">
              Belum ada data klasemen untuk liga ini.
            </div>
          ) : (
            standingsGroups.map((group, gi) => (
              <div
                key={`${group.title}-${gi}`}
                className="overflow-x-auto rounded-xl border border-white/10 bg-[#081611]"
              >
                <div className="border-b border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white">
                  {group.title}
                </div>
                <table className="w-full min-w-[760px] text-left text-xs text-gray-100">
                  <thead className="border-b border-white/10 bg-white/5 text-[11px] uppercase tracking-wide text-gray-300">
                    <tr>
                      <th className="px-3 py-2.5 text-center">#</th>
                      <th className="px-3 py-2.5">Tim</th>
                      <th className="px-2 py-2.5 text-center">P</th>
                      <th className="px-2 py-2.5 text-center">W</th>
                      <th className="px-2 py-2.5 text-center">D</th>
                      <th className="px-2 py-2.5 text-center">L</th>
                      <th className="px-2 py-2.5 text-center">GF</th>
                      <th className="px-2 py-2.5 text-center">GA</th>
                      <th className="px-2 py-2.5 text-center">GD</th>
                      <th className="px-2 py-2.5 text-center">Pts</th>
                      <th className="px-3 py-2.5">Form</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map((row) => (
                      <tr
                        key={`${row.position}-${row.team}`}
                        className="border-b border-white/5 transition hover:bg-white/10"
                      >
                        <td className="px-3 py-2.5 text-center text-gray-300">
                          {row.position}
                        </td>
                        <td className="px-3 py-2.5 font-medium text-white">
                          {row.team}
                        </td>
                        <td className="px-2 py-2.5 text-center text-gray-200">{row.played}</td>
                        <td className="px-2 py-2.5 text-center text-gray-200">{row.won}</td>
                        <td className="px-2 py-2.5 text-center text-gray-200">{row.drawn}</td>
                        <td className="px-2 py-2.5 text-center text-gray-200">{row.lost}</td>
                        <td className="px-2 py-2.5 text-center text-gray-200">{row.gf}</td>
                        <td className="px-2 py-2.5 text-center text-gray-200">{row.ga}</td>
                        <td className="px-2 py-2.5 text-center text-gray-200">
                          {row.gd > 0 ? `+${row.gd}` : row.gd}
                        </td>
                        <td className="px-2 py-2.5 text-center font-bold text-white">
                          {row.points}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-1">
                            {row.form.split('').slice(0, 5).map((ch, i) => {
                              const cls =
                                ch === 'W'
                                  ? 'bg-emerald-500 text-white'
                                  : ch === 'D'
                                  ? 'bg-amber-400 text-slate-900'
                                  : ch === 'L'
                                  ? 'bg-rose-500 text-white'
                                  : 'bg-white/10 text-gray-300';
                              return (
                                <span
                                  key={i}
                                  className={`inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${cls}`}
                                >
                                  {ch}
                                </span>
                              );
                            })}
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