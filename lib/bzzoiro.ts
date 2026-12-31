// lib/bzzoiro.ts

/* ============================================================================
 * Bzzoiro / BSD Sports API Client — COMPLETE FIXED VERSION (FINAL)
 *
 * Perbaikan utama:
 *  1. deepMergeObjects: mencegah array pemain (home/away) tertimpa objek tim detail.
 *  2. getEventPlayerStats & getEventStats: merge detail terlebih dahulu, lalu stats.
 *  3. extractPlayerItems: tidak early-return, mendukung array pemain, home/away,
 *     players, results, data, player_stats, statistics, lineups, dll.
 *  4. normalizePlayerFields: mendukung statistics[] array, nested games/goals/shots/
 *     passes/tackles/duels/dribbles/cards/fouls/penalty/touches, dan alias snake_case
 *     singular BSD (total_pass, accurate_pass, total_tackle, won_tackle, dll.).
 *  5. enrichPlayerStats: mencegah double-count & undercount gol/assist/kartu dari
 *     incidents saat stats pemain sudah tersedia.
 * ========================================================================== */

type LeagueInfo = { name: string; country: string };

export type BzzoiroEvent = {
  id: string | number;
  league_id: string | number;
  league_name?: string;
  home_team: string;
  away_team: string;
  event_date: string;
  status: string;
  home_score?: number | string | null;
  away_score?: number | string | null;
  home_team_id?: string | number | null;
  away_team_id?: string | number | null;
  [key: string]: any;
};

const BASE_URL = (
  process.env.BZZOIRO_API_URL ||
  process.env.BZZOIRO_BASE_URL ||
  process.env.BSD_API_URL ||
  'https://sports.bzzoiro.com/api/v2'
).replace(/\/+$/, '');

const API_TOKEN =
  process.env.BZZOIRO_API_KEY ||
  process.env.BZZOIRO_TOKEN ||
  process.env.BSD_API_KEY ||
  process.env.BSD_TOKEN ||
  '';

const AUTH_SCHEME = process.env.BZZOIRO_AUTH_SCHEME || (API_TOKEN ? 'Token' : '');
const FETCH_TIMEOUT_MS = 12_000;

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (API_TOKEN) headers.Authorization = `${AUTH_SCHEME} ${API_TOKEN}`.trim();
  return headers;
}

const globalForBzzoiro = globalThis as unknown as {
  __bzLeagueDir?: Record<string, LeagueInfo>;
  __bzLeagueDirAt?: number;
  __bzLeagueDirPromise?: Promise<Record<string, LeagueInfo>> | null;
};

const LEAGUE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const STATIC_LEAGUE_FALLBACK: Record<string, LeagueInfo> = {};

const COUNTRY_ALIASES: Record<string, string> = {
  ENG: 'Inggris', ENGLAND: 'Inggris', ENGLISH: 'Inggris', GB: 'Inggris', UK: 'Inggris',
  'UNITED KINGDOM': 'Inggris',
  ITA: 'Italia', ITALY: 'Italia', ITALIAN: 'Italia',
  ESP: 'Spanyol', SPAIN: 'Spanyol', SPANISH: 'Spanyol',
  GER: 'Jerman', DEU: 'Jerman', GERMANY: 'Jerman', GERMAN: 'Jerman',
  FRA: 'Prancis', FRANCE: 'Prancis', FRENCH: 'Prancis',
  NED: 'Belanda', NLD: 'Belanda', HOL: 'Belanda', NETHERLANDS: 'Belanda', DUTCH: 'Belanda',
  POR: 'Portugal', PORTUGAL: 'Portugal',
  BRA: 'Brasil', BRAZIL: 'Brasil',
  ARG: 'Argentina', ARGENTINA: 'Argentina',
  BEL: 'Belgia', BELGIUM: 'Belgia',
  SCO: 'Skotlandia', SCOTLAND: 'Skotlandia',
  TUR: 'Turki', TURKEY: 'Turki', 'TÜRKIYE': 'Turki',
  SAU: 'Arab Saudi', 'SAUDI ARABIA': 'Arab Saudi',
  EUROPE: 'Eropa', WORLD: 'Dunia', INTERNATIONAL: 'Internasional',
};

function normalizeCountry(raw?: string | null): string {
  if (!raw) return '';
  const key = String(raw).trim().toUpperCase();
  if (!key) return '';
  return COUNTRY_ALIASES[key] || String(raw).trim();
}

/* ----------------------------- HTTP core ----------------------------- */

async function fetchJson(
  urlOrPath: string,
  opts?: { revalidate?: number }
): Promise<any | null> {
  const url = urlOrPath.startsWith('http')
    ? urlOrPath
    : `${BASE_URL}${urlOrPath.startsWith('/') ? '' : '/'}${urlOrPath}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      headers: buildHeaders(),
      signal: controller.signal,
      ...(opts?.revalidate
        ? { next: { revalidate: opts.revalidate } }
        : { cache: 'no-store' }),
    });

    if (res.status === 404) return null;
    if (!res.ok) {
      console.warn('[bzzoiro] HTTP', res.status, url);
      return null;
    }

    const text = await res.text().catch(() => '');
    if (!text || !text.trim()) return null;
    try {
      return JSON.parse(text);
    } catch {
      console.warn('[bzzoiro] invalid JSON', url);
      return null;
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') console.warn('[bzzoiro] timeout', url);
    else console.warn('[bzzoiro] fetch error', url, err?.message || err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function extractNextUrl(json: any): string | null {
  if (!json || typeof json !== 'object') return null;
  if (typeof json.next === 'string' && json.next.length > 0) return json.next;
  if (json.links && typeof json.links.next === 'string') return json.links.next;
  if (json.meta && typeof json.meta.next === 'string') return json.meta.next;
  return null;
}

function extractItems(json: any): any[] {
  if (!json) return [];
  if (Array.isArray(json)) return json;
  if (Array.isArray(json.results)) return json.results;
  if (Array.isArray(json.data)) return json.data;
  if (Array.isArray(json.items)) return json.items;
  return [];
}

async function fetchAllPages(
  firstPathOrUrl: string,
  opts?: { revalidate?: number; maxPages?: number }
): Promise<any[]> {
  const all: any[] = [];
  let next: string | null = firstPathOrUrl;
  const maxPages = opts?.maxPages ?? 60;
  let page = 0;

  while (next && page < maxPages) {
    page++;
    const url = next.startsWith('http')
      ? next
      : `${BASE_URL}${next.startsWith('/') ? '' : '/'}${next}`;

    const json = await fetchJson(url, opts);
    if (!json) break;

    const items = extractItems(json);
    all.push(...items);

    const nextUrl = extractNextUrl(json);
    if (!nextUrl) break;
    if (nextUrl === url) break;
    next = nextUrl;
  }
  return all;
}

/* --------------------------- League directory --------------------------- */

async function loadLeagueDirectory(): Promise<Record<string, LeagueInfo>> {
  const dir: Record<string, LeagueInfo> = {};
  const leagues = await fetchAllPages('/leagues/?limit=500', {
    revalidate: 86400,
    maxPages: 30,
  });

  for (const l of leagues) {
    if (!l || l.id == null) continue;
    const id = String(l.id);
    const name =
      l.name || l.title || l.league_name ||
      (l.short_name ? String(l.short_name) : '') || `Liga (ID: ${l.id})`;
    const rawCountry =
      l.country || l.country_name ||
      (l.country && typeof l.country === 'object' ? l.country.name : '') ||
      l.area?.name || '';
    dir[id] = { name: String(name), country: normalizeCountry(rawCountry) };
  }
  return dir;
}

async function ensureLeagueDirectoryLoaded(): Promise<void> {
  const now = Date.now();
  if (
    globalForBzzoiro.__bzLeagueDir &&
    globalForBzzoiro.__bzLeagueDirAt &&
    now - globalForBzzoiro.__bzLeagueDirAt < LEAGUE_CACHE_TTL_MS
  ) return;

  if (globalForBzzoiro.__bzLeagueDirPromise) {
    await globalForBzzoiro.__bzLeagueDirPromise;
    return;
  }

  globalForBzzoiro.__bzLeagueDirPromise = (async () => {
    const dir = await loadLeagueDirectory();
    globalForBzzoiro.__bzLeagueDir = dir;
    globalForBzzoiro.__bzLeagueDirAt = Date.now();
    globalForBzzoiro.__bzLeagueDirPromise = null;
    return dir;
  })();

  try {
    await globalForBzzoiro.__bzLeagueDirPromise;
  } catch {
    globalForBzzoiro.__bzLeagueDirPromise = null;
  }
}

export function getLeagueName(
  leagueId: string | number,
  fallback?: string | null
): string {
  const id = String(leagueId ?? '');
  const fromDir = globalForBzzoiro.__bzLeagueDir?.[id]?.name;
  if (fromDir) return fromDir;
  const fromStatic = STATIC_LEAGUE_FALLBACK[id]?.name;
  if (fromStatic) return fromStatic;
  if (fallback && String(fallback).trim().length > 0) return String(fallback).trim();
  return `Liga (ID: ${leagueId})`;
}

export function getLeagueCountry(leagueId: string | number): string {
  const id = String(leagueId ?? '');
  const fromDir = globalForBzzoiro.__bzLeagueDir?.[id]?.country;
  if (fromDir) return fromDir;
  const fromStatic = STATIC_LEAGUE_FALLBACK[id]?.country;
  if (fromStatic) return fromStatic;
  return '';
}

/* ---------------------------- Event normalize ---------------------------- */

function pickTeamName(team: any): string {
  if (!team) return '';
  if (typeof team === 'string') return team;
  return team.name || team.team_name || team.title || team.short_name || '';
}

function extractLeagueId(raw: any): string {
  if (!raw || typeof raw !== 'object') return '';
  const candidate =
    raw.league_id ?? raw.leagueId ?? raw.competition_id ?? raw.competitionId ??
    raw.tournament_id ?? raw.tournamentId ??
    (raw.league && typeof raw.league === 'object' ? raw.league.id : undefined) ??
    (typeof raw.league === 'string' || typeof raw.league === 'number' ? raw.league : undefined) ??
    (raw.competition && typeof raw.competition === 'object' ? raw.competition.id : undefined) ??
    '';
  return candidate != null ? String(candidate) : '';
}

function extractLeagueNameRaw(raw: any): string {
  if (!raw || typeof raw !== 'object') return '';
  return (
    raw.league_name ?? raw.leagueName ??
    (raw.league && typeof raw.league === 'object' ? raw.league.name || raw.league.league_name || '' : '') ??
    (raw.competition && typeof raw.competition === 'object' ? raw.competition.name || '' : '') ?? ''
  );
}

function parseScorePair(raw: any): { home: number | null; away: number | null } {
  let home: any = raw.home_score ?? raw.homeScore ?? raw.score?.home ?? raw.scores?.home ?? null;
  let away: any = raw.away_score ?? raw.awayScore ?? raw.score?.away ?? raw.scores?.away ?? null;

  const tryParse = (s: any): [number, number] | null => {
    if (typeof s !== 'string') return null;
    const m = s.match(/^\s*(\d+)\s*[-:]\s*(\d+)\s*$/);
    if (!m) return null;
    return [Number(m[1]), Number(m[2])];
  };

  if (home == null || away == null) {
    for (const s of [raw.score, raw.scores, raw.result]) {
      const p = tryParse(s);
      if (p) {
        if (home == null) home = p[0];
        if (away == null) away = p[1];
        break;
      }
    }
  }

  return {
    home: home === '' || home == null ? null : home,
    away: away === '' || away == null ? null : away,
  };
}

function normalizeEvent(raw: any): BzzoiroEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.id == null) return null;

  const leagueId = extractLeagueId(raw);
  const leagueName = extractLeagueNameRaw(raw);

  const homeTeam =
    pickTeamName(raw.home_team) || pickTeamName(raw.homeTeam) ||
    pickTeamName(raw.home) || pickTeamName(raw.teams?.home) || 'Home';

  const awayTeam =
    pickTeamName(raw.away_team) || pickTeamName(raw.awayTeam) ||
    pickTeamName(raw.away) || pickTeamName(raw.teams?.away) || 'Away';

  const eventDate =
    raw.event_date || raw.eventDate || raw.start_time || raw.startTime ||
    raw.date || raw.datetime || new Date().toISOString();

  const status =
    raw.status || raw.match_status || (raw.is_finished ? 'finished' : 'upcoming');

  const { home: homeScore, away: awayScore } = parseScorePair(raw);

  const homeTeamId =
    raw.home_team_id ?? raw.homeTeamId ?? raw.teams?.home?.id ?? raw.home?.id ?? raw.home_team?.id;
  const awayTeamId =
    raw.away_team_id ?? raw.awayTeamId ?? raw.teams?.away?.id ?? raw.away?.id ?? raw.away_team?.id;

  return {
    ...raw,
    id: raw.id,
    league_id: leagueId,
    league_name: leagueName,
    home_team: homeTeam,
    away_team: awayTeam,
    event_date: String(eventDate),
    status: String(status),
    home_score: homeScore,
    away_score: awayScore,
    home_team_id: homeTeamId,
    away_team_id: awayTeamId,
  };
}

/* ------------------------------ Date helpers ------------------------------ */

function toWibDateString(input: string | Date): string {
  try {
    const d = input instanceof Date ? input : new Date(input);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  } catch {
    return '';
  }
}

function addDaysYmd(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

export async function getEventsByDate(date: string): Promise<BzzoiroEvent[]> {
  await ensureLeagueDirectoryLoaded();

  const selectedDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? date
    : toWibDateString(new Date());
  const prevDay = addDaysYmd(selectedDate, -1);
  const nextDay = addDaysYmd(selectedDate, 1);

  const fromUtc = `${prevDay}T15:00:00Z`;
  const toUtc = `${nextDay}T18:00:00Z`;

  const urls = [
    `/events/?date_from=${encodeURIComponent(fromUtc)}&date_to=${encodeURIComponent(toUtc)}`,
    `/events/?date_from=${selectedDate}&date_to=${nextDay}`,
  ];

  const collected: BzzoiroEvent[] = [];
  const seen = new Set<string>();

  for (const url of urls) {
    const rows = await fetchAllPages(url, { maxPages: 60 });
    for (const raw of rows) {
      const ev = normalizeEvent(raw);
      if (!ev) continue;
      const key = String(ev.id);
      if (seen.has(key)) continue;
      const evWib = toWibDateString(ev.event_date);
      if (evWib && evWib !== selectedDate) continue;
      seen.add(key);
      collected.push(ev);
    }
    if (collected.length > 0) break;
  }

  collected.sort(
    (a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime()
  );
  return collected;
}

export async function getEventDetail(
  id: string | number
): Promise<BzzoiroEvent | null> {
  await ensureLeagueDirectoryLoaded();
  const json = await fetchJson(`/events/${id}/`);
  if (!json) return null;

  const inner =
    (json.event && typeof json.event === 'object' ? json.event : null) ||
    (json.data && typeof json.data === 'object' && !Array.isArray(json.data)
      ? json.data
      : null) ||
    json;

  const merged: any = { ...json, ...inner };
  if (
    (json.league && typeof json.league === 'object') ||
    (inner && inner.league && typeof inner.league === 'object')
  ) {
    merged.league = {
      ...(typeof json.league === 'object' ? json.league : {}),
      ...(typeof inner.league === 'object' ? inner.league : {}),
    };
  } else if (typeof json.league !== 'undefined' || typeof inner.league !== 'undefined') {
    merged.league = inner.league ?? json.league;
  }

  if (json.league_id != null && inner.league_id == null) merged.league_id = json.league_id;
  return normalizeEvent(merged);
}

export async function getEventLineups(id: string | number): Promise<any | null> {
  const json = await fetchJson(`/events/${id}/lineups/`);
  if (!json) return null;
  if (json.lineups) return json;
  if (json.home || json.away) return { lineups: json };
  if (json.data) return json.data.lineups ? json.data : { lineups: json.data };
  return json;
}

export async function getEventPrediction(id: string | number): Promise<any | null> {
  for (const path of [`/events/${id}/prediction/`, `/events/${id}/predictions/`]) {
    const json = await fetchJson(path);
    if (json != null) return json;
  }
  return null;
}

export async function getEventH2H(id: string | number): Promise<any | null> {
  return (await fetchJson(`/events/${id}/h2h/`)) ?? null;
}

export async function getEventIncidents(id: string | number): Promise<any | null> {
  const json = await fetchJson(`/events/${id}/incidents/`);
  if (!json) return null;

  if (Array.isArray(json)) return { incidents: json };
  if (Array.isArray(json.incidents)) return json;
  if (Array.isArray(json.results)) return { incidents: json.results };
  if (Array.isArray(json.items)) return { incidents: json.items };
  if (Array.isArray(json.events)) return { incidents: json.events };
  if (Array.isArray(json.match_events)) return { incidents: json.match_events };
  if (Array.isArray(json.matchEvents)) return { incidents: json.matchEvents };

  if (json.data) {
    if (Array.isArray(json.data)) return { incidents: json.data };
    if (Array.isArray(json.data.incidents)) return { incidents: json.data.incidents };
    if (Array.isArray(json.data.results)) return { incidents: json.data.results };
    if (Array.isArray(json.data.items)) return { incidents: json.data.items };
    if (Array.isArray(json.data.rows)) return { incidents: json.data.rows };
    if (Array.isArray(json.data.events)) return { incidents: json.data.events };
    if (Array.isArray(json.data.match_events)) return { incidents: json.data.match_events };
    if (Array.isArray(json.data.matchEvents)) return { incidents: json.data.matchEvents };
  }

  return json;
}

/* ----------------------------- Merge helpers ----------------------------- */

function isNonEmptyObject(v: any): boolean {
  return !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 0;
}

function isDuplicateItem(x: any, item: any): boolean {
  if (!x || typeof x !== 'object' || !item || typeof item !== 'object') return false;
  if (x.id != null && item.id != null) return String(x.id) === String(item.id);

  const xMin = x.minute ?? x.time;
  const iMin = item.minute ?? item.time;
  if (xMin != null && iMin != null && x.type && item.type) {
    return String(xMin) === String(iMin) && x.type === item.type;
  }

  if (x.type && item.type) {
    if (x.name != null && item.name != null) {
      return x.type === item.type && x.name === item.name;
    }
    return x.type === item.type;
  }

  return false;
}

function deepMergeObjects(target: any, source: any): any {
  if (!source || typeof source !== 'object') return target;
  if (Array.isArray(source)) {
    if (!Array.isArray(target)) target = [];
    for (const item of source) {
      if (target.some((x: any) => isDuplicateItem(x, item))) continue;
      target.push(item);
    }
    return target;
  }
  for (const key of Object.keys(source)) {
    const val = source[key];
    if (val === undefined || val === null) continue;

    if (Array.isArray(val)) {
      if (!Array.isArray(target[key])) {
        // Jangan biarkan objek tim (mis. {id, name}) menimpa array pemain.
        // Array source menggantikan objek target.
        target[key] = [];
      }
      for (const item of val) {
        if (target[key].some((x: any) => isDuplicateItem(x, item))) continue;
        target[key].push(item);
      }
    } else if (isNonEmptyObject(val)) {
      // Jika target[key] sudah berupa array (mis. array pemain), JANGAN timpa dengan objek.
      if (Array.isArray(target[key])) {
        continue;
      }
      target[key] = deepMergeObjects(
        isNonEmptyObject(target[key]) ? target[key] : {},
        val
      );
    } else if (
      target[key] === undefined ||
      target[key] === null ||
      target[key] === '' ||
      target[key] === 0
    ) {
      target[key] = val;
    }
  }
  return target;
}

function collectArrayItems(payload: any, out: any[], seenKeys: Set<string>) {
  if (!payload) return;
  if (Array.isArray(payload)) {
    for (const item of payload) {
      if (!item || typeof item !== 'object') continue;
      const key =
        item.id != null
          ? `id:${item.id}`
          : item.type || item.key || item.name || item.stat || item.label
          ? `${item.type || item.key || item.name || item.stat || item.label}:${item.period || ''}`
          : JSON.stringify(item).slice(0, 120);
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      out.push(item);
    }
    return;
  }
  if (typeof payload === 'object') {
    const arrayKeys = [
      'results', 'stats', 'statistics', 'match_stats', 'matchStats',
      'team_stats', 'teamStats', 'event_stats', 'eventStats', 'data', 'items',
      'rows', 'entries', 'player_stats', 'playerStats', 'players',
      'home_stats', 'away_stats', 'overall', 'summary', 'metrics', 'periods',
    ];
    for (const k of arrayKeys) {
      const val = payload[k];
      if (!val || typeof val !== 'object') continue;
      if (val === payload) continue;
      if (Array.isArray(val)) collectArrayItems(val, out, seenKeys);
      else collectArrayItems(val, out, seenKeys);
    }
  }
}

/* --------------------------------------------------------------------------
 * buildHybridPayload → plain object (tidak circular, aman untuk RSC/JSON).
 * Alias .items/.results/.stats/.data/.rows menunjuk array yang sama.
 * ------------------------------------------------------------------------ */
function buildHybridPayload(merged: any, items: any[]): any {
  const list = Array.isArray(items) ? items : [];
  const extra: Record<string, any> = {};

  if (merged && typeof merged === 'object' && !Array.isArray(merged)) {
    const excluded = new Set(['results', 'data', 'items', 'rows', 'stats', 'statistics']);
    for (const key of Object.keys(merged)) {
      if (excluded.has(key)) continue;
      extra[key] = merged[key];
    }
  }

  return {
    ...extra,
    items: list,
    results: list,
    stats: list,
    data: list,
    rows: list,
  };
}

/* ---------------------------- Stat extraction ---------------------------- */

function parseStatNumLocal(v: any): number | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') {
    const n = Number(v.replace('%', '').trim());
    return Number.isFinite(n) ? n : null;
  }
  if (typeof v === 'object') {
    if ('value' in v) return parseStatNumLocal((v as any).value);
    if ('total' in v) return parseStatNumLocal((v as any).total);
  }
  return null;
}

function normTypeStr(t: any): string {
  return String(t || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function hasStatTypeInItems(items: any[], type: string): boolean {
  const ct = normTypeStr(type);
  if (!ct) return false;
  return items.some((it) => {
    if (!it || typeof it !== 'object') return false;
    const t = it.type || it.key || it.name || it.stat || it.label || it.title || '';
    return normTypeStr(t) === ct;
  });
}

const NON_STAT_KEYS = new Set([
  'id', 'team_id', 'teamId', 'name', 'team_name', 'teamName',
  'logo', 'logo_url', 'team_logo', 'short_name', 'code',
  'country', 'image', 'flag', 'slug', 'badge', 'strTeamBadge',
]);

function extractStatPairs(
  payload: any,
  out: any[],
  seen: Set<string>,
  depth = 0
): void {
  if (!payload || typeof payload !== 'object' || depth > 8) return;

  if (Array.isArray(payload)) {
    for (const item of payload) {
      if (!item || typeof item !== 'object') continue;
      extractStatPairs(item, out, seen, depth + 1);
    }
    return;
  }

  const typeField =
    payload.type ?? payload.key ?? payload.name ?? payload.stat ??
    payload.label ?? payload.title ?? payload.metric;
  if (typeField) {
    const hv =
      payload.home ?? payload.home_value ?? payload.homeValue ??
      payload.local ?? payload.home_team ?? payload.homeTeam ?? payload.h;
    const av =
      payload.away ?? payload.away_value ?? payload.awayValue ??
      payload.visitor ?? payload.away_team ?? payload.awayTeam ?? payload.a;
    if (hv !== undefined || av !== undefined) {
      const hNum = parseStatNumLocal(hv);
      const aNum = parseStatNumLocal(av);
      if (hNum !== null || aNum !== null) {
        const t = String(typeField).trim();
        const ck = normTypeStr(t);
        if (!seen.has(ck) && !hasStatTypeInItems(out, t)) {
          seen.add(ck);
          out.push({
            type: t, key: t, name: t, stat: t, label: t,
            home: hNum, away: aNum,
            home_value: hNum, away_value: aNum,
            homeValue: hNum, awayValue: aNum,
          });
        }
      }
    }
    return;
  }

  const homeObj =
    payload.home ?? payload.home_stats ?? payload.homeStats ?? payload.local;
  const awayObj =
    payload.away ?? payload.away_stats ?? payload.awayStats ?? payload.visitor;

  if (
    homeObj && typeof homeObj === 'object' && !Array.isArray(homeObj) &&
    awayObj && typeof awayObj === 'object' && !Array.isArray(awayObj)
  ) {
    const keys = new Set([...Object.keys(homeObj), ...Object.keys(awayObj)]);
    let foundStats = false;
    for (const k of keys) {
      if (NON_STAT_KEYS.has(k)) continue;
      const hv = homeObj[k];
      const av = awayObj[k];
      if (hv === undefined && av === undefined) continue;

      const hNum = parseStatNumLocal(hv);
      const aNum = parseStatNumLocal(av);

      if (hNum !== null || aNum !== null) {
        const ck = normTypeStr(k);
        if (!seen.has(ck) && !hasStatTypeInItems(out, k)) {
          seen.add(ck);
          out.push({
            type: k, key: k, name: k, stat: k, label: k,
            home: hNum, away: aNum,
            home_value: hNum, away_value: aNum,
            homeValue: hNum, awayValue: aNum,
          });
          foundStats = true;
        }
      } else if (hv && typeof hv === 'object' && av && typeof av === 'object') {
        extractStatPairs({ home: hv, away: av }, out, seen, depth + 1);
        foundStats = true;
      }
    }
    if (foundStats) return;
    // Jika homeObj/awayObj hanya berisi info tim (id, name, logo), lanjut ke key lain
  }

  for (const key of Object.keys(payload)) {
    const val = payload[key];
    if (!val || typeof val !== 'object') continue;
    if (val === payload) continue;
    if (key === 'home' || key === 'away') {
      // sudah diproses di atas jika memungkinkan
      continue;
    }

    if (!Array.isArray(val)) {
      const hv = val.home ?? val.home_value ?? val.homeValue ?? val.local;
      const av = val.away ?? val.away_value ?? val.awayValue ?? val.visitor;
      if (hv !== undefined || av !== undefined) {
        const hNum = parseStatNumLocal(hv);
        const aNum = parseStatNumLocal(av);
        if (hNum !== null || aNum !== null) {
          const ck = normTypeStr(key);
          if (!seen.has(ck) && !hasStatTypeInItems(out, key)) {
            seen.add(ck);
            out.push({
              type: key, key, name: key, stat: key, label: key,
              home: hNum, away: aNum,
              home_value: hNum, away_value: aNum,
              homeValue: hNum, awayValue: aNum,
            });
          }
          continue;
        }
      }
    }

    extractStatPairs(val, out, seen, depth + 1);
  }
}

/* ---------------------------- Player extraction ---------------------------- */

function pickPlayerNameOf(p: any): string {
  if (!p) return '';
  if (typeof p === 'string') return p;
  return (
    p.player?.name || p.player?.short_name || p.short_name || p.name ||
    p.player_name || p.display_name || ''
  );
}

function sameName(a: string, b: string): boolean {
  const na = String(a || '').trim().toLowerCase();
  const nb = String(b || '').trim().toLowerCase();
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

function looksLikePlayer(p: any): boolean {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return false;

  // Jangan anggap container sebagai pemain
  if (
    Array.isArray(p.players) ||
    Array.isArray(p.starters) ||
    Array.isArray(p.substitutes) ||
    Array.isArray(p.bench) ||
    Array.isArray(p.lineups) ||
    p.lineups
  ) {
    return false;
  }

  const name = pickPlayerNameOf(p) || p.name;
  if (!name || typeof name !== 'string' || !name.trim()) return false;

  // Abaikan pasangan stat tim: { type/name, home, away }
  const hasPair =
    p.home !== undefined &&
    p.away !== undefined &&
    !p.player &&
    !p.statistics &&
    !p.stats &&
    !p.player_stats &&
    !p.playerStats &&
    !p.minutes &&
    !p.minutes_played &&
    !p.passes &&
    !p.goals &&
    !p.position &&
    !p.pos &&
    !p.jersey_number &&
    !p.shirt_number &&
    !p.number;
  if (hasPair) return false;

  // Abaikan objek tim: { id, name, logo }
  const hasTeamLogo = p.logo || p.logo_url || p.team_logo || p.strTeamBadge;
  const hasPlayerSignal =
    !!p.player ||
    !!p.statistics ||
    !!p.stats ||
    !!p.player_stats ||
    !!p.playerStats ||
    !!p.position ||
    !!p.pos ||
    !!p.jersey_number ||
    !!p.shirt_number ||
    !!p.number ||
    !!p.player_id ||
    !!p.playerId ||
    p.minutes !== undefined ||
    p.minutes_played !== undefined ||
    p.rating !== undefined ||
    p.passes !== undefined ||
    p.total_pass !== undefined ||
    p.goals !== undefined ||
    p.assists !== undefined;

  if (hasTeamLogo && !hasPlayerSignal) return false;

  return hasPlayerSignal || !!p.id || !!p.name;
}

function extractPlayerItems(
  payload: any,
  out: any[],
  seen: Set<string>,
  depth = 0,
  defaultIsHome?: boolean
): void {
  if (!payload || typeof payload !== 'object' || depth > 10) return;

  const pushPlayer = (p: any, isHome?: boolean, teamName?: string) => {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return;
    if (!looksLikePlayer(p)) return;

    const pid = p.id ?? p.player_id ?? p.playerId ?? p.player?.id;
    const pname = pickPlayerNameOf(p);
    const key =
      pid != null
        ? `pid:${String(pid)}`
        : pname
        ? `pn:${pname.trim().toLowerCase()}|${teamName || (isHome === true ? 'h' : isHome === false ? 'a' : 'x')}`
        : JSON.stringify(p).slice(0, 80);

    // Cari duplikat yang sudah ada dan merge agar stats tidak hilang
    const existing = out.find((x: any) => {
      if (!x || typeof x !== 'object') return false;
      const xid = x.id ?? x.player_id ?? x.playerId ?? x.player?.id;
      if (pid != null && xid != null) return String(xid) === String(pid);
      const xname = pickPlayerNameOf(x) || x.name;
      if (pname && xname) {
        if (!sameName(pname, xname)) return false;
        const xHome = x.is_home ?? x.isHome ?? x._isHome;
        if (isHome !== undefined && xHome !== undefined && xHome !== isHome) return false;
        return true;
      }
      return false;
    });

    if (existing) {
      const copy: any = { ...p };
      if (isHome !== undefined && existing.is_home === undefined && existing.isHome === undefined) {
        copy.is_home = isHome;
        copy.isHome = isHome;
      }
      if (teamName && !existing.team_name && !copy.team_name) {
        copy.team_name = teamName;
      }
      const norm = normalizePlayerFields(copy);
      for (const [k, v] of Object.entries(norm)) {
        if (v === undefined || v === null || v === '') continue;
        if (k === 'is_home' || k === 'isHome') {
          if (existing[k] === undefined || existing[k] === null) existing[k] = v;
          continue;
        }
        if (
          existing[k] === undefined ||
          existing[k] === null ||
          existing[k] === '' ||
          (typeof existing[k] === 'number' && existing[k] === 0 && typeof v === 'number' && v !== 0)
        ) {
          existing[k] = v;
        }
      }
      return;
    }

    if (seen.has(key)) return;
    seen.add(key);

    const copy: any = { ...p };
    if (isHome !== undefined && copy.is_home === undefined) copy.is_home = isHome;
    if (isHome !== undefined && copy.isHome === undefined) copy.isHome = isHome;
    if (teamName && !copy.team_name) copy.team_name = teamName;
    out.push(copy);
  };

  if (Array.isArray(payload)) {
    for (const item of payload) {
      if (!item || typeof item !== 'object') continue;
      if (looksLikePlayer(item)) {
        pushPlayer(item, defaultIsHome);
      } else {
        extractPlayerItems(item, out, seen, depth + 1, defaultIsHome);
      }
    }
    return;
  }

  if (Array.isArray(payload.players)) {
    const isHome =
      payload.is_home ??
      payload.isHome ??
      defaultIsHome ??
      (payload.side === 'home' ? true : payload.side === 'away' ? false : undefined);
    const tn =
      typeof payload.team === 'string'
        ? payload.team
        : payload.team?.name || payload.team_name || '';
    for (const p of payload.players) pushPlayer(p, isHome as boolean | undefined, tn);
    // JANGAN return di sini! Lanjutkan ke key lain.
  }

  const homeData = payload.home ?? payload.home_players ?? payload.homePlayers;
  const awayData = payload.away ?? payload.away_players ?? payload.awayPlayers;

  const handleSide = (sideData: any, isHome: boolean) => {
    if (sideData === undefined || sideData === null) return;
    if (Array.isArray(sideData)) {
      for (const p of sideData) pushPlayer(p, isHome);
    } else if (typeof sideData === 'object') {
      if (Array.isArray(sideData.players)) {
        const tn = sideData.team_name || sideData.team?.name || '';
        for (const p of sideData.players) pushPlayer(p, isHome, tn);
      }
      extractPlayerItems(
        { ...sideData, is_home: sideData.is_home ?? isHome },
        out,
        seen,
        depth + 1,
        isHome
      );
    }
  };

  handleSide(homeData, true);
  handleSide(awayData, false);

  const skipKeys = new Set([
    'players',
    'home', 'away', 'home_players', 'away_players', 'homePlayers', 'awayPlayers',
  ]);

  const recurseKeys = [
    'results', 'data', 'items', 'rows', 'entries',
    'player_stats', 'playerStats',
    'statistics', 'stats',
    'lineups', 'starters', 'substitutes', 'bench',
  ];

  for (const k of recurseKeys) {
    if (skipKeys.has(k)) continue;
    if (!(k in payload)) continue;
    const v = (payload as any)[k];
    if (!v || typeof v !== 'object') continue;
    if (v === payload) continue;
    extractPlayerItems(v, out, seen, depth + 1, defaultIsHome);
  }
}

/* --------------------------- Event stats (fixed) --------------------------- */

export async function getEventStats(id: string | number): Promise<any | null> {
  const candidates = [
    `/events/${id}/stats/`,
    `/events/${id}/statistics/`,
    `/events/${id}/match_stats/`,
    `/events/${id}/match-stats/`,
    `/events/${id}/event_stats/`,
    `/events/${id}/event-stats/`,
    `/events/${id}/team_stats/`,
    `/events/${id}/team-stats/`,
    `/stats/?event_id=${encodeURIComponent(String(id))}`,
    `/statistics/?event_id=${encodeURIComponent(String(id))}`,
  ];

  const settled = await Promise.allSettled(candidates.map((path) => fetchJson(path)));
  const settledResponses: any[] = settled
    .map((r) => (r.status === 'fulfilled' ? r.value : null))
    .filter((v) => v != null);

  const detail = await fetchJson(`/events/${id}/`).catch(() => null);

  // Detail diletakkan PERTAMA agar array/objek stats tidak tertimpa info tim
  const responses: any[] = [];
  if (detail) {
    responses.push(detail);
    const inner = detail.event || detail.data || detail;
    if (inner && inner !== detail) responses.push(inner);
    if (inner?.stats) responses.push(inner.stats);
    if (inner?.statistics) responses.push(inner.statistics);
    if (inner?.team_stats) responses.push(inner.team_stats);
    if (inner?.match_stats) responses.push(inner.match_stats);
    if (detail?.stats) responses.push(detail.stats);
    if (detail?.statistics) responses.push(detail.statistics);
  }
  responses.push(...settledResponses);

  const merged: any = {};
  const items: any[] = [];
  const seenKeys = new Set<string>();
  let hasAny = false;

  for (const res of responses) {
    if (!res) continue;
    if (
      (Array.isArray(res) && res.length > 0) ||
      (typeof res === 'object' && Object.keys(res).length > 0)
    ) {
      hasAny = true;
      deepMergeObjects(merged, res);
      collectArrayItems(res, items, seenKeys);
    }
  }

  if (!hasAny) return null;

  extractStatPairs(merged, items, seenKeys);

  if (
    items.length === 0 &&
    merged &&
    (merged.home !== undefined || merged.away !== undefined)
  ) {
    const homeObj = isNonEmptyObject(merged.home) ? merged.home : {};
    const awayObj = isNonEmptyObject(merged.away) ? merged.away : {};
    const keys = new Set([...Object.keys(homeObj), ...Object.keys(awayObj)]);
    for (const k of keys) {
      if (NON_STAT_KEYS.has(k)) continue;
      const hv = homeObj[k];
      const av = awayObj[k];
      if (hv === undefined && av === undefined) continue;
      items.push({
        type: k, key: k, name: k, label: k,
        home: hv, away: av, home_value: hv, away_value: av,
      });
    }
  }

  return buildHybridPayload(merged, items);
}

/* ------------------- Player stats langsung dari BSD ------------------- */

// Ambil baris statistik dari bentuk respons apa pun (results, player_stats, home/away, dll.)
function collectStatRows(node: any, out: any[], isHome?: boolean, depth = 0): void {
  if (!node || typeof node !== 'object' || depth > 6) return;
  if (Array.isArray(node)) {
    for (const x of node) collectStatRows(x, out, isHome, depth + 1);
    return;
  }
  if (node.player_id != null || node.player != null || node.player_name || node.minutes_played !== undefined) {
    out.push(isHome === undefined ? { ...node } : { is_home: isHome, ...node });
    return;
  }
  for (const [k, v] of Object.entries(node)) {
    const side = /^home(_players)?$/.test(k) ? true : /^away(_players)?$/.test(k) ? false : isHome;
    collectStatRows(v, out, side, depth + 1);
  }
}

// Peta player_id -> { nama, sisi, posisi, nomor } dari lineup
function indexLineupPlayers(lineups: any): Map<string, any> {
  const map = new Map<string, any>();
  const walk = (node: any, isHome: boolean, inList: boolean, depth: number) => {
    if (!node || typeof node !== 'object' || depth > 5) return;
    if (Array.isArray(node)) {
      for (const x of node) walk(x, isHome, true, depth + 1);
      return;
    }
    const pid = node.player_id ?? node.player?.id ?? node.id;
    const name = pickPlayerNameOf(node);
    if (inList && pid != null && name) {
      map.set(String(pid), {
        name,
        is_home: isHome,
        position: node.position ?? node.pos,
        jersey_number: node.jersey_number ?? node.shirt_number ?? node.number,
      });
      return;
    }
    for (const v of Object.values(node)) walk(v, isHome, false, depth + 1);
  };
  walk(lineups?.lineups?.home ?? lineups?.home, true, false, 0);
  walk(lineups?.lineups?.away ?? lineups?.away, false, false, 0);
  return map;
}

async function fetchDirectPlayerStats(id: string | number): Promise<any[]> {
  const [json, lineups] = await Promise.all([
    fetchJson(`/events/${id}/player-stats/`),
    getEventLineups(id),
  ]);

  const raw: any[] = [];
  collectStatRows(json, raw);
  const byId = indexLineupPlayers(lineups);
  const rows: any[] = [];

  for (const r of raw) {
    const pid = r.player_id ?? r.player?.id ?? (typeof r.player === 'number' ? r.player : r.id);
    const info = pid != null ? byId.get(String(pid)) : undefined;
    // Nama disamakan dengan lineup agar tidak jadi baris ganda di enrichPlayerStats
    const name =
      info?.name || pickPlayerNameOf(r) || (typeof r.player === 'string' ? r.player : '');
    if (!name) continue;

    rows.push(
      normalizePlayerFields({
        ...r,
        player: undefined, // agar nama lineup yang dipakai, bukan r.player.name
        id: pid,
        player_id: pid,
        name,
        is_home: r.is_home ?? info?.is_home,
        position: r.position ?? r.player?.position ?? info?.position,
        jersey_number: r.jersey_number ?? r.player?.jersey_number ?? info?.jersey_number,
      })
    );
  }

  // Kalau semua menit 0, data dianggap belum ada -> pakai cara lama
  return rows.some((p) => Number(p.minutes) > 0) ? rows : [];
}

export async function getEventPlayerStats(id: string | number): Promise<any | null> {
  // Sumber utama: endpoint resmi /player-stats/
  const direct = await fetchDirectPlayerStats(id);
  if (direct.length > 0) return buildHybridPayload({}, direct);

  // Cadangan (logika lama)
  const candidates = [
    `/events/${id}/player-stats/`,
    `/events/${id}/player_stats/`,
    `/events/${id}/players_stats/`,
    `/events/${id}/players-stats/`,
    `/events/${id}/players/stats/`,
    `/events/${id}/playerstats/`,
    `/events/${id}/player-statistics/`,
    `/events/${id}/player_statistics/`,
    `/player_stats/?event_id=${encodeURIComponent(String(id))}`,
    `/players/stats/?event_id=${encodeURIComponent(String(id))}`,
    `/players/statistics/?event_id=${encodeURIComponent(String(id))}`,
  ];

  const settled = await Promise.allSettled(candidates.map((path) => fetchJson(path)));
  const statsResponses = settled
    .map((r) => (r.status === 'fulfilled' ? r.value : null))
    .filter((v) => v != null);

  const detail = await fetchJson(`/events/${id}/`).catch(() => null);

  // Detail diletakkan PERTAMA agar home/away array pemain dari stats tidak tertimpa
  const responses: any[] = [];
  if (detail) {
    responses.push(detail);
    const inner = detail.event || detail.data || detail;
    if (inner && inner !== detail) responses.push(inner);
    if (inner?.player_stats) responses.push(inner.player_stats);
    if (inner?.playerStats) responses.push(inner.playerStats);
    if (inner?.players) responses.push(inner.players);
    if (detail?.player_stats) responses.push(detail.player_stats);
    if (detail?.playerStats) responses.push(detail.playerStats);
    if (detail?.players) responses.push(detail.players);
  }
  responses.push(...statsResponses);

  const merged: any = {};
  const items: any[] = [];
  const seenKeys = new Set<string>();
  let hasAny = false;

  for (const res of responses) {
    if (!res) continue;
    if (
      (Array.isArray(res) && res.length > 0) ||
      (typeof res === 'object' && Object.keys(res).length > 0)
    ) {
      hasAny = true;
      deepMergeObjects(merged, res);
    }
  }

  if (!hasAny) return null;

  // Ekstraksi utama dari merged
  extractPlayerItems(merged, items, seenKeys);

  // Ekstraksi langsung dari tiap response stats (fallback/supplement)
  for (const res of statsResponses) {
    extractPlayerItems(res, items, seenKeys);
  }

  // Fallback terakhir jika masih kosong
  if (items.length === 0) {
    for (const res of responses) {
      if (!res) continue;
      collectArrayItems(res, items, seenKeys);
    }
  }

  const normalizedItems = items
    .filter((it) => looksLikePlayer(it))
    .map((it) => normalizePlayerFields(it));

  if (normalizedItems.length === 0) return null;

  return buildHybridPayload(merged, normalizedItems);
}

/* ----------------------------- Enrich helpers ----------------------------- */

function parseStatNum(v: any): number | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') {
    const n = Number(v.replace('%', '').trim());
    return Number.isFinite(n) ? n : null;
  }
  if (typeof v === 'object') {
    if ('value' in v) return parseStatNum((v as any).value);
    if ('total' in v) return parseStatNum((v as any).total);
  }
  return null;
}

function statItemValue(it: any): { home: number | null; away: number | null } {
  const h =
    it?.home ?? it?.home_value ?? it?.homeValue ?? it?.home_team ?? it?.homeTeam ??
    it?.local ?? it?.h ?? (Array.isArray(it?.values) ? it.values[0] : undefined);
  const a =
    it?.away ?? it?.away_value ?? it?.awayValue ?? it?.away_team ?? it?.awayTeam ??
    it?.visitor ?? it?.a ?? (Array.isArray(it?.values) ? it.values[1] : undefined);
  return { home: parseStatNum(h), away: parseStatNum(a) };
}

function normalizeIncidentList(incidents: any): any[] {
  if (!incidents) return [];
  if (Array.isArray(incidents)) return incidents;
  if (Array.isArray(incidents.incidents)) return incidents.incidents;
  if (Array.isArray(incidents.results)) return incidents.results;
  if (Array.isArray(incidents.items)) return incidents.items;
  if (Array.isArray(incidents.events)) return incidents.events;
  if (Array.isArray(incidents.match_events)) return incidents.match_events;
  if (Array.isArray(incidents.matchEvents)) return incidents.matchEvents;

  if (incidents.data) {
    if (Array.isArray(incidents.data)) return incidents.data;
    if (Array.isArray(incidents.data.incidents)) return incidents.data.incidents;
    if (Array.isArray(incidents.data.results)) return incidents.data.results;
    if (Array.isArray(incidents.data.items)) return incidents.data.items;
    if (Array.isArray(incidents.data.rows)) return incidents.data.rows;
    if (Array.isArray(incidents.data.events)) return incidents.data.events;
    if (Array.isArray(incidents.data.match_events)) return incidents.data.match_events;
    if (Array.isArray(incidents.data.matchEvents)) return incidents.data.matchEvents;
  }
  return [];
}

function isHomeIncident(inc: any, event?: any): boolean {
  if (!inc || typeof inc !== 'object') return false;
  if (typeof inc.is_home === 'boolean') return inc.is_home;
  if (typeof inc.isHome === 'boolean') return inc.isHome;

  const side = String(
    inc.side ?? inc.team_side ?? inc.home_away ?? inc.location ?? ''
  ).toLowerCase();
  if (['home', 'h', 'local', '1'].includes(side)) return true;
  if (['away', 'a', 'visitor', '2'].includes(side)) return false;

  if (inc.team === 'home') return true;
  if (inc.team === 'away') return false;

  if (event) {
    const teamId =
      inc.team_id ?? inc.teamId ??
      (typeof inc.team === 'object' ? inc.team?.id : undefined);
    if (teamId != null) {
      const homeId = event.home_team_id ?? event.homeTeamId;
      const awayId = event.away_team_id ?? event.awayTeamId;
      if (homeId != null && String(teamId) === String(homeId)) return true;
      if (awayId != null && String(teamId) === String(awayId)) return false;
    }

    const teamName = typeof inc.team === 'string'
      ? inc.team
      : inc.team?.name || inc.team_name || inc.teamName || '';
    if (teamName) {
      if (event.home_team && sameName(teamName, event.home_team)) return true;
      if (event.away_team && sameName(teamName, event.away_team)) return false;
    }
  }

  return false;
}

function flattenPlayerStats(raw: any): any[] {
  const out: any[] = [];
  const visited = new Set<any>();

  const walk = (node: any, depth: number) => {
    if (!node || depth > 8) return;
    if (Array.isArray(node)) {
      if (visited.has(node)) return;
      visited.add(node);
      for (const it of node) {
        if (it && typeof it === 'object' && Array.isArray(it.players)) {
          const teamHome =
            it.is_home ??
            (it.side === 'home' ? true : it.side === 'away' ? false : undefined);
          for (const p of it.players) {
            out.push({
              ...p,
              _teamName: typeof it.team === 'string' ? it.team : it.team?.name || it.team_name,
              _isHome: teamHome,
            });
          }
        } else if (it && typeof it === 'object') {
          out.push(it);
        }
      }
      for (const k of Object.keys(node)) {
        if (/^\d+$/.test(k)) continue;
        const v = (node as any)[k];
        if (!v || typeof v !== 'object') continue;
        if (v === node) continue;
        walk(v, depth + 1);
      }
      return;
    }
    if (typeof node === 'object') {
      if (visited.has(node)) return;
      visited.add(node);

      if (Array.isArray(node.home)) {
        for (const p of node.home) out.push({ ...p, _isHome: true });
      } else if (node.home && Array.isArray(node.home.players)) {
        for (const p of node.home.players) out.push({ ...p, _isHome: true });
      } else if (node.home && typeof node.home === 'object') {
        for (const k of ['starters', 'starting', 'starting_lineups', 'startXI', 'players', 'substitutes', 'bench']) {
          if (Array.isArray(node.home[k])) {
            for (const p of node.home[k]) out.push({ ...p, _isHome: true });
          }
        }
      }
      if (Array.isArray(node.away)) {
        for (const p of node.away) out.push({ ...p, _isHome: false });
      } else if (node.away && Array.isArray(node.away.players)) {
        for (const p of node.away.players) out.push({ ...p, _isHome: false });
      } else if (node.away && typeof node.away === 'object') {
        for (const k of ['starters', 'starting', 'starting_lineups', 'startXI', 'players', 'substitutes', 'bench']) {
          if (Array.isArray(node.away[k])) {
            for (const p of node.away[k]) out.push({ ...p, _isHome: false });
          }
        }
      }

      for (const k of [
        'results', 'player_stats', 'playerStats', 'players', 'data', 'items',
        'rows', 'entries', 'home', 'away', 'stats', 'lineups', 'statistics',
      ]) {
        if (!(k in node)) continue;
        const v = (node as any)[k];
        if (!v || typeof v !== 'object') continue;
        if (v === node) continue;
        walk(v, depth + 1);
      }
    }
  };

  walk(raw, 0);
  return out;
}

function resolvePlayerIsHome(ps: any, event: any, lineups: any): boolean {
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
    if (event?.home_team && sameName(teamName, event.home_team)) return true;
    if (event?.away_team && sameName(teamName, event.away_team)) return false;
  }

  const name = pickPlayerNameOf(ps);
  if (name && lineups) {
    const homeSide = lineups?.lineups?.home || lineups?.home;
    const awaySide = lineups?.lineups?.away || lineups?.away;
    const inSide = (sd: any) => {
      if (!sd) return false;
      const lists = [
        sd.starters, sd.starting, sd.starting_lineups, sd.startingLineups,
        sd.startXI, sd.start_xi, sd.eleven, sd.lineup, sd.players,
        sd.substitutes, sd.bench,
      ];
      for (const l of lists) {
        if (!Array.isArray(l)) continue;
        for (const p of l) {
          const pn = pickPlayerNameOf(p);
          if (pn && sameName(pn, name)) return true;
        }
      }
      return false;
    };
    if (inSide(homeSide)) return true;
    if (inSide(awaySide)) return false;
  }

  return false;
}

/* --------------------- Player stat normalization --------------------- */

const PLAYER_ALIASES: Record<string, string[]> = {
  minutes: ['minutes', 'minutes_played', 'minutesPlayed', 'min', 'time_played', 'played_minutes', 'mins'],
  rating: ['rating', 'match_rating', 'matchRating', 'player_rating', 'playerRating', 'grade', 'score'],
  goals: ['goals', 'goal', 'goals_scored', 'goalsScored', 'goals_total'],
  assists: ['assists', 'assist', 'goal_assist', 'goal_assists', 'goalAssist', 'goalAssists'],
  xg: ['xg', 'expected_goals', 'expectedGoals'],
  xa: ['xa', 'expected_assists', 'expectedAssists'],
  shots: ['shots', 'total_shots', 'total_shot', 'shots_total', 'shoots', 'shot', 'totalShots'],
  shots_on_target: ['shots_on_target', 'shots_on', 'shots_on_goal', 'on_target', 'sot', 'shotsOnTarget'],
  shots_off_target: ['shots_off_target', 'shots_off', 'off_target', 'shotsOffTarget'],
  shots_blocked: ['shots_blocked', 'blocked_shots'],
  big_chances_missed: ['big_chances_missed', 'missed_big_chances', 'bigChancesMissed'],
  hit_woodwork: ['hit_woodwork', 'woodwork', 'hitWoodwork'],
  touches: ['touches', 'total_touches', 'total_touch', 'touches_total', 'totalTouches'],
  touches_in_box: ['touches_in_box', 'touches_in_penalty_area', 'touchesInBox'],
  passes: ['passes', 'total_passes', 'passes_total', 'total_pass', 'pass_attempts', 'totalPasses'],
  accurate_passes: ['accurate_passes', 'passes_accurate', 'accurate_pass', 'accurate_passes_total', 'passes_completed', 'accuratePasses'],
  pass_accuracy: ['pass_accuracy', 'passing_accuracy', 'pass_accuracy_pct', 'passes_accuracy', 'acc', 'passAccuracy'],
  key_passes: ['key_passes', 'key_pass', 'key_passes_total', 'chances_created', 'keyPasses'],
  crosses_accurate: ['accurate_crosses', 'crosses_accurate', 'accurate_crosses_total', 'crossesAccurate'],
  long_balls_accurate: ['accurate_long_balls', 'accurate_long_passes', 'longBallsAccurate'],
  dribbles_won: ['dribbles_won', 'dribbles_completed', 'successful_dribbles', 'dribble_won', 'dribblesWon'],
  dribbles_attempted: ['dribbles_attempted', 'dribbles', 'dribblesAttempted'],
  duels_won: ['duels_won', 'duel_won', 'duels_success', 'duelsWon'],
  duels_total: ['duels_total', 'total_duels', 'total_duel', 'duelsTotal'],
  ground_duels_won: ['ground_duels_won', 'groundDuelsWon'],
  aerial_duels_won: ['aerial_duels_won', 'aerials_won', 'aerialDuelsWon'],
  tackles: ['tackles', 'tackles_total', 'total_tackles', 'total_tackle', 'tackle'],
  tackles_won: ['tackles_won', 'won_tackle', 'won_tackles', 'successful_tackles', 'tacklesWon'],
  interceptions: ['interceptions', 'interception'],
  clearances: ['clearances', 'clearances_total', 'total_clearance', 'total_clearances'],
  blocks: ['blocks', 'blocked_passes'],
  ball_recoveries: ['ball_recoveries', 'ball_recovery', 'recoveries', 'recovery', 'ballRecoveries'],
  fouls_committed: ['fouls', 'fouls_committed', 'foul_committed', 'foulsCommitted', 'fouls_commited'],
  fouls_drawn: ['fouls_drawn', 'foul_drawn', 'was_fouled', 'foulsDrawn'],
  offsides: ['offsides', 'offside'],
  yellow_cards: ['yellow_cards', 'yellowcards', 'yellow_card', 'yellow', 'yellowCards'],
  red_cards: ['red_cards', 'redcards', 'red_card', 'red', 'redCards'],
  saves: ['saves', 'save', 'goalkeeper_saves', 'saves_total', 'goalkeeperSaves'],
  goals_conceded: ['goals_conceded', 'goal_conceded', 'conceded', 'goalsConceded'],
  penalties_saved: ['penalties_saved', 'penalty_saved', 'penaltiesSaved'],
  jersey_number: ['jersey_number', 'shirt_number', 'number', 'jerseyNumber', 'shirtNumber'],
  position: ['position', 'pos'],
  is_home: ['is_home', 'isHome'],
  is_starter: ['is_starter', 'isStarter'],
  is_substitute: ['is_substitute', 'isSubstitute'],
};

const PLAYER_CAMEL: Record<string, string> = {
  shots_on_target: 'shotsOnTarget',
  shots_off_target: 'shotsOffTarget',
  shots_blocked: 'shotsBlocked',
  big_chances_missed: 'bigChancesMissed',
  hit_woodwork: 'hitWoodwork',
  touches_in_box: 'touchesInBox',
  accurate_passes: 'accuratePasses',
  pass_accuracy: 'passAccuracy',
  key_passes: 'keyPasses',
  crosses_accurate: 'crossesAccurate',
  long_balls_accurate: 'longBallsAccurate',
  dribbles_won: 'dribblesWon',
  dribbles_attempted: 'dribblesAttempted',
  duels_won: 'duelsWon',
  duels_total: 'duelsTotal',
  ground_duels_won: 'groundDuelsWon',
  aerial_duels_won: 'aerialDuelsWon',
  tackles_won: 'tacklesWon',
  ball_recoveries: 'ballRecoveries',
  fouls_committed: 'foulsCommitted',
  fouls_drawn: 'foulsDrawn',
  yellow_cards: 'yellowCards',
  red_cards: 'redCards',
  goals_conceded: 'goalsConceded',
  penalties_saved: 'penaltiesSaved',
  is_home: 'isHome',
  jersey_number: 'jerseyNumber',
  is_starter: 'isStarter',
  is_substitute: 'isSubstitute',
  minutes: 'minutesPlayed',
  rating: 'matchRating',
  passes: 'totalPasses',
  tackles: 'totalTackles',
};

const NUMERIC_PLAYER_FIELDS = [
  'minutes', 'rating', 'goals', 'assists', 'xg', 'xa',
  'shots', 'shots_on_target', 'shots_off_target', 'shots_blocked',
  'passes', 'accurate_passes', 'pass_accuracy', 'key_passes',
  'crosses_accurate', 'long_balls_accurate',
  'tackles', 'tackles_won', 'interceptions', 'clearances', 'blocks',
  'duels_won', 'duels_total', 'ground_duels_won', 'aerial_duels_won',
  'dribbles_won', 'dribbles_attempted',
  'fouls_committed', 'fouls_drawn', 'offsides',
  'yellow_cards', 'red_cards', 'saves', 'goals_conceded',
  'penalties_saved', 'touches', 'touches_in_box',
  'big_chances_missed', 'hit_woodwork', 'ball_recoveries',
  'jersey_number',
];

function normalizePlayerFields(raw: any): any {
  const row: any = { ...raw };

  // 1. Identitas dari objek player
  if (row.player && typeof row.player === 'object') {
    if (!row.name) row.name = pickPlayerNameOf(row);
    if (row.id == null) {
      row.id = row.player.id ?? row.player.player_id ?? row.player.playerId;
    }
    if (row.player_id == null) {
      row.player_id = row.player.id ?? row.player.player_id ?? row.player.playerId;
    }
    if (!row.position) row.position = row.player.position ?? row.player.pos;
    if (row.jersey_number == null) {
      row.jersey_number =
        row.player.jersey_number ??
        row.player.shirt_number ??
        row.player.number;
    }
  }

  // 2. Kumpulkan blok statistik (statistics array / stats object / dll.)
  const blocks: any[] = [];
  const addBlock = (b: any) => {
    if (!b) return;
    if (Array.isArray(b)) {
      for (const x of b) if (x && typeof x === 'object') blocks.push(x);
    } else if (typeof b === 'object') {
      blocks.push(b);
    }
  };

  addBlock(row.statistics);
  addBlock(row.stats);
  addBlock(row.player_stats);
  addBlock(row.playerStats);
  addBlock(row.match_stats);
  addBlock(row.matchStats);
  addBlock(row.stat);
  addBlock(row.metrics);
  addBlock(row.summary);

  // 3. Ratakan nested fields (API-Football / BSD style)
  for (const b of blocks) {
    const games = b.games && typeof b.games === 'object' ? b.games : {};
    const goals = b.goals && typeof b.goals === 'object' ? b.goals : {};
    const shots = b.shots && typeof b.shots === 'object' ? b.shots : {};
    const passes = b.passes && typeof b.passes === 'object' ? b.passes : {};
    const tackles = b.tackles && typeof b.tackles === 'object' ? b.tackles : {};
    const duels = b.duels && typeof b.duels === 'object' ? b.duels : {};
    const dribbles = b.dribbles && typeof b.dribbles === 'object' ? b.dribbles : {};
    const cards = b.cards && typeof b.cards === 'object' ? b.cards : {};
    const fouls = b.fouls && typeof b.fouls === 'object' ? b.fouls : {};
    const penalty = b.penalty && typeof b.penalty === 'object' ? b.penalty : {};
    const touchesObj = b.touches && typeof b.touches === 'object' ? b.touches : {};

    const setIf = (key: string, val: any) => {
      if (val === undefined || val === null || val === '') return;
      if (row[key] === undefined || row[key] === null || row[key] === '') {
        row[key] = val;
      }
    };

    // Properti flat di dalam blok
    for (const [k, v] of Object.entries(b)) {
      if (v === undefined || v === null) continue;
      if (
        ['games', 'goals', 'shots', 'passes', 'tackles', 'duels',
         'dribbles', 'cards', 'fouls', 'penalty', 'touches'].includes(k)
      ) continue;
      setIf(k, v);
    }

    setIf('minutes', games.minutes ?? games.minutes_played ?? games.minutesPlayed ?? b.minutes ?? b.minutes_played);
    setIf('rating', games.rating ?? games.match_rating ?? b.rating);
    setIf('position', games.position ?? b.position ?? b.pos);
    setIf('is_substitute', games.substitute ?? b.is_substitute ?? b.substitute);

    setIf('goals', goals.total ?? goals.goals ?? (typeof b.goals === 'number' ? b.goals : b.goals_total));
    setIf('assists', goals.assists ?? goals.assist ?? b.assists ?? b.goal_assist);
    setIf('saves', goals.saves ?? b.saves ?? b.goalkeeper_saves);
    setIf('goals_conceded', goals.conceded ?? b.goals_conceded ?? b.conceded);

    setIf('shots', shots.total ?? (typeof b.shots === 'number' ? b.shots : b.total_shots ?? b.shots_total));
    setIf('shots_on_target', shots.on ?? shots.on_target ?? shots.on_goal ?? b.shots_on_target ?? b.shots_on);
    setIf('shots_off_target', shots.off ?? shots.off_target ?? b.shots_off_target ?? b.shots_off);
    setIf('shots_blocked', shots.blocked ?? b.shots_blocked);

    setIf('passes', passes.total ?? (typeof b.passes === 'number' ? b.passes : b.total_pass ?? b.total_passes ?? b.passes_total));
    setIf('accurate_passes', passes.accurate ?? passes.accurate_pass ?? passes.completed ?? b.accurate_pass ?? b.accurate_passes);
    setIf('pass_accuracy', passes.accuracy ?? passes.pass_accuracy ?? b.pass_accuracy ?? b.passing_accuracy);
    setIf('key_passes', passes.key ?? passes.key_pass ?? b.key_pass ?? b.key_passes);

    setIf('tackles', tackles.total ?? (typeof b.tackles === 'number' ? b.tackles : b.total_tackle ?? b.total_tackles ?? b.tackles_total));
    setIf('tackles_won', tackles.won ?? tackles.success ?? b.won_tackle ?? b.tackles_won);
    setIf('interceptions', tackles.interceptions ?? b.interceptions ?? b.interception);
    setIf('clearances', tackles.clearances ?? b.clearances ?? b.total_clearance);
    setIf('blocks', tackles.blocks ?? b.blocks);

    setIf('duels_won', duels.won ?? b.duels_won ?? b.duel_won);
    setIf('duels_total', duels.total ?? b.duels_total ?? b.total_duels);

    setIf('dribbles_won', dribbles.success ?? dribbles.won ?? dribbles.completed ?? b.dribbles_won);
    setIf('dribbles_attempted', dribbles.attempts ?? dribbles.attempted ?? b.dribbles_attempted);

    setIf('yellow_cards', cards.yellow ?? b.yellow_cards ?? b.yellow_card);
    setIf('red_cards', cards.red ?? b.red_cards ?? b.red_card);

    setIf('fouls_committed', fouls.committed ?? b.fouls_committed ?? b.fouls);
    setIf('fouls_drawn', fouls.drawn ?? b.fouls_drawn);

    setIf('penalties_saved', penalty.saved ?? b.penalties_saved);
    setIf('touches', touchesObj.total ?? (typeof b.touches === 'number' ? b.touches : b.total_touches));
    setIf('xg', b.xg ?? b.expected_goals);
  }

  // 4. Terapkan alias flat & tangani nilai yang masih berupa objek nested
  for (const [canon, aliases] of Object.entries(PLAYER_ALIASES)) {
    const cur = row[canon];
    if (cur !== undefined && cur !== null && cur !== '') {
      if (typeof cur === 'object' && !Array.isArray(cur)) {
        if (canon === 'goals') {
          if (cur.total != null) row.goals = cur.total;
          if (row.assists == null && cur.assists != null) row.assists = cur.assists;
        } else if (canon === 'passes') {
          if (cur.total != null) row.passes = cur.total;
          if (row.accurate_passes == null && cur.accurate != null) row.accurate_passes = cur.accurate;
          if (row.pass_accuracy == null && cur.accuracy != null) row.pass_accuracy = cur.accuracy;
        } else if (canon === 'tackles') {
          if (cur.total != null) row.tackles = cur.total;
          if (row.interceptions == null && cur.interceptions != null) row.interceptions = cur.interceptions;
        } else if (canon === 'shots') {
          if (cur.total != null) row.shots = cur.total;
          if (row.shots_on_target == null && cur.on != null) row.shots_on_target = cur.on;
        }
        if (typeof row[canon] !== 'number') {
          const nestedNum = parseStatNum(row[canon]);
          if (nestedNum !== null) row[canon] = nestedNum;
        }
        if (typeof row[canon] === 'number') continue;
      } else {
        continue;
      }
    }
    for (const al of aliases) {
      if (row[al] !== undefined && row[al] !== null && row[al] !== '') {
        row[canon] = row[al];
        break;
      }
    }
  }

  // Nested langsung di root
  if (row.games && typeof row.games === 'object') {
    if (row.minutes == null) row.minutes = row.games.minutes ?? row.games.minutes_played;
    if (row.rating == null) row.rating = row.games.rating ?? row.games.match_rating;
    if (row.is_substitute == null) row.is_substitute = row.games.substitute;
  }
  if (row.cards && typeof row.cards === 'object') {
    if (row.yellow_cards == null) row.yellow_cards = row.cards.yellow;
    if (row.red_cards == null) row.red_cards = row.cards.red;
  }

  // 5. Konversi numerik
  for (const f of NUMERIC_PLAYER_FIELDS) {
    if (row[f] !== undefined && row[f] !== null && row[f] !== '') {
      const n = parseStatNum(row[f]);
      if (n !== null) row[f] = n;
      else delete row[f];
    }
  }

  // 6. Normalisasi pass_accuracy (rasio 0-1 vs persen 0-100) & turunan
  if (row.passes != null && row.passes > 0 && row.accurate_passes != null) {
    if (row.pass_accuracy == null || (row.pass_accuracy > 0 && row.pass_accuracy <= 1)) {
      row.pass_accuracy = Math.round((row.accurate_passes / row.passes) * 1000) / 10;
    }
  } else if (row.pass_accuracy != null && row.pass_accuracy > 0 && row.pass_accuracy <= 1) {
    row.pass_accuracy = Math.round(row.pass_accuracy * 1000) / 10;
  }

  if (row.pass_accuracy == null && row.passes != null && row.passes > 0 && row.accurate_passes != null) {
    row.pass_accuracy = Math.round((row.accurate_passes / row.passes) * 1000) / 10;
  }
  if (row.accurate_passes == null && row.passes != null && row.pass_accuracy != null) {
    row.accurate_passes = Math.round((row.passes * row.pass_accuracy) / 100);
  }
  if (row.shots == null) {
    const s = (row.shots_on_target ?? 0) + (row.shots_off_target ?? 0) + (row.shots_blocked ?? 0);
    if (s > 0) row.shots = s;
  }

  // 7. Mirror camelCase untuk UI yang membaca camelCase
  for (const [snake, camel] of Object.entries(PLAYER_CAMEL)) {
    if (row[snake] !== undefined && row[camel] === undefined) {
      row[camel] = row[snake];
    }
  }

  // 8. Perkaya statistics[0] / stats agar komponen yang membaca nested API-Football style ikut terisi
  const enrichStatBlock = (s: any) => {
    if (!s || typeof s !== 'object' || Array.isArray(s)) return;
    for (const key of Object.keys(row)) {
      if (s[key] == null && row[key] != null) s[key] = row[key];
    }
    s.games = {
      ...(s.games && typeof s.games === 'object' ? s.games : {}),
      minutes: s.games?.minutes ?? row.minutes,
      rating: s.games?.rating ?? row.rating,
      substitute: s.games?.substitute ?? row.is_substitute,
      position: s.games?.position ?? row.position,
    };
    s.goals = {
      ...(s.goals && typeof s.goals === 'object' ? s.goals : {}),
      total: s.goals?.total ?? row.goals,
      assists: s.goals?.assists ?? row.assists,
      saves: s.goals?.saves ?? row.saves,
      conceded: s.goals?.conceded ?? row.goals_conceded,
    };
    s.shots = {
      ...(s.shots && typeof s.shots === 'object' ? s.shots : {}),
      total: s.shots?.total ?? row.shots,
      on: s.shots?.on ?? row.shots_on_target,
      off: s.shots?.off ?? row.shots_off_target,
      blocked: s.shots?.blocked ?? row.shots_blocked,
    };
    s.passes = {
      ...(s.passes && typeof s.passes === 'object' ? s.passes : {}),
      total: s.passes?.total ?? row.passes,
      accurate: s.passes?.accurate ?? row.accurate_passes,
      accuracy: s.passes?.accuracy ?? row.pass_accuracy,
      key: s.passes?.key ?? row.key_passes,
    };
    s.tackles = {
      ...(s.tackles && typeof s.tackles === 'object' ? s.tackles : {}),
      total: s.tackles?.total ?? row.tackles,
      won: s.tackles?.won ?? row.tackles_won,
      interceptions: s.tackles?.interceptions ?? row.interceptions,
      clearances: s.tackles?.clearances ?? row.clearances,
      blocks: s.tackles?.blocks ?? row.blocks,
    };
    s.duels = {
      ...(s.duels && typeof s.duels === 'object' ? s.duels : {}),
      won: s.duels?.won ?? row.duels_won,
      total: s.duels?.total ?? row.duels_total,
    };
    s.cards = {
      ...(s.cards && typeof s.cards === 'object' ? s.cards : {}),
      yellow: s.cards?.yellow ?? row.yellow_cards,
      red: s.cards?.red ?? row.red_cards,
    };
  };

  if (Array.isArray(row.statistics) && row.statistics.length > 0) {
    row.statistics.forEach(enrichStatBlock);
  }
  if (row.stats && typeof row.stats === 'object' && !Array.isArray(row.stats)) {
    enrichStatBlock(row.stats);
  }

  if (row.name == null) row.name = pickPlayerNameOf(row);
  return row;
}

/* ------------------------ enrichPlayerStats ------------------------ */

export function enrichPlayerStats(
  playerStats: any,
  lineups: any,
  incidents: any,
  event: any
): any[] {
  const rows: any[] = [];
  const index = new Map<string, any>();
  const getN = (v: any) => parseStatNum(v) ?? 0;

  const keyOf = (name: string, isHome: boolean | null) =>
    `${String(name || '').trim().toLowerCase()}|${isHome === true ? 'h' : isHome === false ? 'a' : 'x'}`;

  const register = (rawIt: any) => {
    if (!rawIt || typeof rawIt !== 'object') return null;
    const it = normalizePlayerFields(rawIt);
    const name = pickPlayerNameOf(it) || it.name;
    if (!name) return null;
    const isHome = resolvePlayerIsHome(it, event, lineups);
    const key = keyOf(name, isHome);
    let row = index.get(key);
    if (!row) {
      row = { ...it, name, is_home: isHome, isHome };
      index.set(key, row);
      rows.push(row);
    } else {
      for (const [k, v] of Object.entries(it)) {
        if (v === undefined || v === null) continue;
        if (k === 'is_home' || k === 'isHome' || k === 'name' || k === '_isHome') continue;
        if (
          row[k] === undefined ||
          row[k] === null ||
          row[k] === '' ||
          (typeof row[k] === 'number' && row[k] === 0 && typeof v === 'number' && v !== 0)
        ) {
          row[k] = v;
        }
      }
    }
    return row;
  };

  for (const it of flattenPlayerStats(playerStats)) register(it);

  const ensureFromSide = (sideData: any, isHome: boolean) => {
    if (!sideData) return;
    const starters =
      sideData.starters || sideData.starting || sideData.starting_lineups ||
      sideData.startingLineups || sideData.startXI || sideData.start_xi ||
      sideData.eleven || sideData.lineup || sideData.players || [];
    const subs = sideData.substitutes || sideData.bench || [];
    const starterSet = new Set<any>(starters);

    for (const rawP of [...starters, ...subs]) {
      if (!rawP || typeof rawP !== 'object') continue;
      const p = normalizePlayerFields(rawP);
      const name = pickPlayerNameOf(p) || p.name;
      if (!name) continue;
      const key = keyOf(name, isHome);
      const existing =
        index.get(key) ||
        rows.find(
          (r: any) => String(r.name || '').trim().toLowerCase() === name.trim().toLowerCase()
        );
      if (existing) {
        if (existing.is_home === undefined || existing.is_home === null) {
          existing.is_home = isHome;
          existing.isHome = isHome;
        }
        if (!existing.position) existing.position = p.position || p.pos;
        if (existing.jersey_number == null) {
          existing.jersey_number = p.jersey_number ?? p.shirt_number ?? p.number;
          existing.jerseyNumber = existing.jersey_number;
        }
        if (existing.is_starter === undefined) {
          existing.is_starter = starterSet.has(rawP);
          existing.isStarter = existing.is_starter;
        }
        for (const [k, v] of Object.entries(p)) {
          if (v === undefined || v === null) continue;
          if (['id', 'name', 'is_home', 'isHome', '_isHome'].includes(k)) continue;
          if (existing[k] === undefined || existing[k] === null || existing[k] === '') {
            existing[k] = v;
          }
        }
      } else {
        const row: any = {
          ...p,
          id: p.id,
          name,
          is_home: isHome,
          isHome,
          position: p.position || p.pos,
          jersey_number: p.jersey_number ?? p.shirt_number ?? p.number,
          jerseyNumber: p.jersey_number ?? p.shirt_number ?? p.number,
          is_starter: starterSet.has(rawP),
          isStarter: starterSet.has(rawP),
          is_substitute: !starterSet.has(rawP),
          isSubstitute: !starterSet.has(rawP),
        };
        index.set(key, row);
        rows.push(row);
      }
    }
  };

  const homeSide = lineups?.lineups?.home || lineups?.home;
  const awaySide = lineups?.lineups?.away || lineups?.away;
  ensureFromSide(homeSide, true);
  ensureFromSide(awaySide, false);

  const findRowByName = (name: string, isHome: boolean) =>
    index.get(keyOf(name, isHome)) ||
    rows.find(
      (r: any) => String(r.name || '').trim().toLowerCase() === String(name).trim().toLowerCase()
    );

  const ensureRow = (name: string, isHome: boolean) => {
    let row = findRowByName(name, isHome);
    if (!row) {
      row = { name, is_home: isHome, isHome };
      rows.push(row);
      index.set(keyOf(name, isHome), row);
    }
    return row;
  };

  // Tandai apakah gol/assist/kartu sudah berasal dari stats (hindari double count)
  const hadStatsGoals = new Map<any, boolean>();
  const hadStatsAssists = new Map<any, boolean>();
  const hadStatsYellow = new Map<any, boolean>();
  const hadStatsRed = new Map<any, boolean>();

  for (const r of rows) {
    const g = parseStatNum(r.goals);
    if (g != null && g > 0) hadStatsGoals.set(r, true);
    const a = parseStatNum(r.assists);
    if (a != null && a > 0) hadStatsAssists.set(r, true);
    const y = parseStatNum(r.yellow_cards ?? r.yellowCards);
    if (y != null && y > 0) hadStatsYellow.set(r, true);
    const rd = parseStatNum(r.red_cards ?? r.redCards);
    if (rd != null && rd > 0) hadStatsRed.set(r, true);
  }

  for (const inc of normalizeIncidentList(incidents)) {
    if (!inc) continue;
    const type = String(inc.type || inc.incident_type || inc.event_type || '').toLowerCase();
    const detail = String(inc.detail || inc.description || '').toLowerCase();
    const text = `${type} ${detail}`;
    const isHome = isHomeIncident(inc, event);

    const pName =
      inc.player || inc.player_name || inc.player?.name || inc.player_short_name || '';
    if (!pName) continue;

    const isSecondYellow =
      (text.includes('yellow') && text.includes('red')) ||
      text.includes('second yellow') || text.includes('2nd yellow');
    const isYellow = text.includes('yellow') && !isSecondYellow;
    const isRed = (text.includes('red') && !isSecondYellow) || isSecondYellow;
    const isGoal = type.includes('goal') && !type.includes('own') &&
      !type.includes('disallow') && !type.includes('cancel');

    if (isGoal) {
      const row = ensureRow(pName, isHome);
      if (!hadStatsGoals.get(row)) {
        row.goals = getN(row.goals) + 1;
      }
      const assistName =
        inc.assist || inc.assist_name || inc.assist_player || inc.assist_player_name || '';
      if (assistName) {
        const aRow = ensureRow(assistName, isHome);
        if (!hadStatsAssists.get(aRow)) {
          aRow.assists = getN(aRow.assists) + 1;
        }
      }
    } else if (isSecondYellow || isRed) {
      const row = ensureRow(pName, isHome);
      if (!hadStatsRed.get(row)) {
        row.red_cards = getN(row.red_cards ?? row.redCards) + 1;
        row.redCards = row.red_cards;
      }
    } else if (isYellow) {
      const row = ensureRow(pName, isHome);
      if (!hadStatsYellow.get(row)) {
        row.yellow_cards = getN(row.yellow_cards ?? row.yellowCards) + 1;
        row.yellowCards = row.yellow_cards;
      }
    }
  }

  return rows.map((r) => normalizePlayerFields(r));
}

/* ------------------------ enrichMatchStats ------------------------ */

const LIB_ALIAS: Record<string, string> = {};
function regAlias(canon: string, aliases: string[]) {
  LIB_ALIAS[canon] = canon;
  for (const a of aliases) LIB_ALIAS[a] = canon;
}
regAlias('possession', ['possession', 'ball_possession', 'possession_percentage', 'possession_pct', 'ballpossession']);
regAlias('shots', ['shots', 'total_shots', 'shots_total', 'shoots', 'shoot']);
regAlias('shots_on_target', ['shots_on_target', 'shots_on', 'on_target', 'shots_on_goal', 'shoot_on_goal', 'shoots_on_goal']);
regAlias('shots_off_target', ['shots_off_target', 'shots_off', 'off_target', 'shoot_off_goal']);
regAlias('shots_blocked', ['shots_blocked', 'blocked_shots']);
regAlias('corners', ['corners', 'corner_kicks', 'corner', 'total_corners', 'corner_count']);
regAlias('fouls', ['fouls', 'fouls_committed', 'team_fouls', 'total_fouls']);
regAlias('offsides', ['offsides', 'offside']);
regAlias('yellow_cards', ['yellow_cards', 'yellowcards', 'yellow_card', 'yellow']);
regAlias('red_cards', ['red_cards', 'redcards', 'red_card', 'red']);
regAlias('saves', ['saves', 'goalkeeper_saves', 'saves_total']);
regAlias('passes', ['passes', 'total_passes', 'total_pass', 'passes_total']);
regAlias('accurate_passes', ['accurate_passes', 'passes_accurate', 'accurate_pass', 'accurate_passes_total']);
regAlias('pass_accuracy', ['pass_accuracy', 'passing_accuracy', 'pass_accuracy_pct']);
regAlias('goals', ['goals', 'goal', 'score']);
regAlias('xg', ['expected_goals', 'xg', 'xg_total']);
regAlias('xa', ['expected_assists', 'xa']);
regAlias('big_chances', ['big_chances', 'big_chances_total', 'bigchances']);
regAlias('attacks', ['attacks', 'total_attacks']);
regAlias('dangerous_attacks', ['dangerous_attacks', 'dangerous_attack']);
regAlias('free_kicks', ['free_kicks', 'free_kick', 'freekicks', 'free_kicks_total']);
regAlias('touches', ['touches', 'total_touches', 'total_touch', 'touches_total']);
regAlias('tackles', ['tackles', 'tackles_total', 'total_tackle', 'total_tackles']);
regAlias('interceptions', ['interceptions', 'interception']);
regAlias('clearances', ['clearances', 'clearances_total', 'total_clearance']);
regAlias('blocks', ['blocks', 'blocked_passes']);
regAlias('duels_won', ['duels_won', 'duels_success', 'duels_won_total', 'duel_won']);
regAlias('dribbles_won', ['dribbles_won', 'dribbles_completed', 'successful_dribbles', 'dribble_won']);
regAlias('dribbles_attempted', ['dribbles_attempted', 'dribbles']);
regAlias('key_passes', ['key_passes', 'key_pass', 'key_passes_total', 'chances_created']);
regAlias('penalties', ['penalties', 'penalty']);
regAlias('penalty_goals', ['penalty_goals', 'penalties_scored']);
regAlias('shot_accuracy', ['shot_accuracy']);
regAlias('conversion_rate', ['conversion_rate']);
regAlias('big_chances_missed', ['big_chances_missed', 'missed_big_chances']);
regAlias('big_chances_created', ['big_chances_created']);
regAlias('counter_attacks', ['counter_attacks']);
regAlias('crosses', ['crosses', 'total_crosses']);
regAlias('accurate_crosses', ['accurate_crosses', 'crosses_accurate']);
regAlias('long_balls', ['long_balls', 'long_passes']);
regAlias('accurate_long_balls', ['accurate_long_balls', 'accurate_long_passes']);
regAlias('throw_ins', ['throw_ins', 'throwins']);
regAlias('goal_kicks', ['goal_kicks', 'goalkicks']);
regAlias('fouls_drawn', ['fouls_drawn', 'was_fouled']);
regAlias('second_yellow', ['second_yellow', 'second_yellow_cards']);
regAlias('possession_lost', ['possession_lost']);
regAlias('through_balls', ['through_balls']);
regAlias('final_third_passes', ['final_third_passes']);
regAlias('passes_into_box', ['passes_into_box']);
regAlias('touches_in_box', ['touches_in_box', 'touches_in_penalty_area']);
regAlias('hit_woodwork', ['hit_woodwork', 'woodwork']);
regAlias('own_goals', ['own_goals', 'owngoals']);
regAlias('penalty_missed', ['penalty_missed', 'missed_penalties']);
regAlias('saves_inside_box', ['saves_inside_box', 'saves_insidebox']);
regAlias('punches', ['punches', 'goalkeeper_punches']);
regAlias('high_claims', ['high_claims', 'catches']);
regAlias('penalties_saved', ['penalties_saved']);
regAlias('goals_conceded', ['goals_conceded', 'conceded']);
regAlias('ground_duels_won', ['ground_duels_won']);
regAlias('aerial_duels_won', ['aerial_duels_won', 'aerials_won']);
regAlias('aerial_duels_total', ['aerial_duels_total', 'total_aerials']);
regAlias('duels_total', ['duels_total', 'total_duels']);
regAlias('dribbled_past', ['dribbled_past']);
regAlias('ball_recoveries', ['ball_recoveries', 'ball_recovery', 'recoveries']);
regAlias('tackles_won', ['tackles_won', 'won_tackle', 'successful_tackles']);
regAlias('tackle_success', ['tackle_success', 'tackles_success_rate']);
regAlias('shots_inside_box', ['shots_inside_box', 'shots_insidebox', 'inside_box_shots']);
regAlias('shots_outside_box', ['shots_outside_box', 'shots_outsidebox', 'outside_box_shots']);

function canonType(t: any): string {
  const s = normTypeStr(t);
  return LIB_ALIAS[s] || s;
}

export function enrichMatchStats(
  stats: any,
  playerStats: any,
  incidents: any,
  lineups: any,
  event: any
): any {
  const src = stats && typeof stats === 'object' ? stats : null;
  const items: any[] = Array.isArray(src)
    ? [...src]
    : Array.isArray((src as any)?.items)
    ? [...(src as any).items]
    : Array.isArray((src as any)?.results)
    ? [...(src as any).results]
    : Array.isArray((src as any)?.stats)
    ? [...(src as any).stats]
    : [];

  const extraProps: Record<string, any> = {};
  if (src && typeof src === 'object' && !Array.isArray(src)) {
    for (const k of Object.keys(src)) {
      if (['results', 'stats', 'data', 'items', 'rows'].includes(k)) continue;
      extraProps[k] = (src as any)[k];
    }
  }

  const eventForIncidents = event || {
    home_team_id: (src as any)?.home_team_id ?? (src as any)?.homeTeamId,
    away_team_id: (src as any)?.away_team_id ?? (src as any)?.awayTeamId,
    home_team: (src as any)?.home_team ?? (src as any)?.homeTeam,
    away_team: (src as any)?.away_team ?? (src as any)?.awayTeam,
    home_score: (src as any)?.home_score ?? (src as any)?.homeScore,
    away_score: (src as any)?.away_score ?? (src as any)?.awayScore,
  };

  const findItem = (canon: string) =>
    items.find((it) => {
      if (!it || typeof it !== 'object') return false;
      const cands = [it.type, it.key, it.name, it.stat, it.label, it.title]
        .filter(Boolean)
        .map(canonType);
      return cands.includes(canon);
    });

  const getPair = (canon: string): { home: number; away: number } | null => {
    const it = findItem(canon);
    if (!it) return null;
    const v = statItemValue(it);
    if (v.home == null && v.away == null) return null;
    return { home: v.home ?? 0, away: v.away ?? 0 };
  };

  const addItem = (
    canon: string,
    home: number,
    away: number,
    opts?: { estimated?: boolean; overwriteZero?: boolean }
  ) => {
    const existing = findItem(canon);
    if (existing) {
      if (opts?.overwriteZero) {
        const v = statItemValue(existing);
        if ((v.home ?? 0) !== 0 || (v.away ?? 0) !== 0) return;
      } else {
        return;
      }
      const idx = items.indexOf(existing);
      if (idx >= 0) {
        items[idx] = {
          type: canon, key: canon, name: canon, stat: canon, label: canon,
          home, away,
          home_value: home, away_value: away,
          homeValue: home, awayValue: away,
          ...(opts?.estimated ? { estimated: true } : {}),
        };
      }
      return;
    }
    items.push({
      type: canon, key: canon, name: canon, stat: canon, label: canon,
      home, away,
      home_value: home, away_value: away,
      homeValue: home, awayValue: away,
      ...(opts?.estimated ? { estimated: true } : {}),
    });
  };

  const replaceItem = (
    canon: string,
    home: number,
    away: number,
    opts?: { estimated?: boolean }
  ) => {
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (!it || typeof it !== 'object') continue;
      const cands = [it.type, it.key, it.name, it.stat, it.label, it.title]
        .filter(Boolean)
        .map((x: any) => canonType(x));
      if (cands.includes(canon)) items.splice(i, 1);
    }
    items.push({
      type: canon, key: canon, name: canon, stat: canon, label: canon,
      home, away,
      home_value: home, away_value: away,
      homeValue: home, awayValue: away,
      ...(opts?.estimated ? { estimated: true } : {}),
    });
  };

  const replaceIfHigher = (canon: string, home: number, away: number) => {
    const existing = findItem(canon);
    if (existing) {
      const v = statItemValue(existing);
      const existingTotal = (v.home ?? 0) + (v.away ?? 0);
      const newTotal = home + away;
      if (existingTotal > 0 && newTotal < existingTotal) return;
    }
    replaceItem(canon, home, away);
  };

  /* 1) Agregasi dari player stats */
  const agg: Record<string, { home: number; away: number }> = {};
  const aggAdd = (key: string, isHome: boolean, val: number | null) => {
    if (val == null) return;
    if (!agg[key]) agg[key] = { home: 0, away: 0 };
    if (isHome) agg[key].home += val;
    else agg[key].away += val;
  };

  for (const ps of flattenPlayerStats(playerStats)) {
    if (!ps || typeof ps !== 'object') continue;
    const norm = normalizePlayerFields(ps);
    const isHome = resolvePlayerIsHome(norm, eventForIncidents, lineups);
    aggAdd('shots', isHome, parseStatNum(norm.shots ?? norm.total_shots ?? norm.shots_total));
    aggAdd('shots_on_target', isHome, parseStatNum(norm.shots_on_target ?? norm.shots_on ?? norm.on_target));
    aggAdd('passes', isHome, parseStatNum(norm.passes ?? norm.total_pass ?? norm.total_passes ?? norm.passes_total));
    let acc = parseStatNum(norm.accurate_passes ?? norm.accurate_pass ?? norm.passes_accurate);
    if (acc == null) {
      const pc = parseStatNum(norm.passes ?? norm.total_pass ?? norm.total_passes ?? norm.passes_total);
      const pa = parseStatNum(norm.pass_accuracy ?? norm.passing_accuracy);
      if (pc != null && pa != null) acc = Math.round((pc * pa) / 100);
    }
    aggAdd('accurate_passes', isHome, acc);
    aggAdd('fouls', isHome, parseStatNum(norm.fouls ?? norm.fouls_committed));
    aggAdd('saves', isHome, parseStatNum(norm.saves ?? norm.saves_total ?? norm.goalkeeper_saves));
    aggAdd('touches', isHome, parseStatNum(norm.touches ?? norm.total_touches ?? norm.touches_total));
    aggAdd('tackles', isHome, parseStatNum(norm.tackles ?? norm.tackles_total ?? norm.total_tackle));
    aggAdd('interceptions', isHome, parseStatNum(norm.interceptions ?? norm.interception));
    aggAdd('clearances', isHome, parseStatNum(norm.clearances ?? norm.total_clearance));
    aggAdd('duels_won', isHome, parseStatNum(norm.duels_won ?? norm.duels_success));
    aggAdd('dribbles_won', isHome, parseStatNum(norm.successful_dribbles ?? norm.dribbles_completed ?? norm.dribbles_won));
    aggAdd('key_passes', isHome, parseStatNum(norm.key_passes ?? norm.key_pass ?? norm.key_passes_total));
    aggAdd('xg', isHome, parseStatNum(norm.xg ?? norm.expected_goals));
    aggAdd('big_chances_missed', isHome, parseStatNum(norm.big_chances_missed));
    aggAdd('shots_off_target', isHome, parseStatNum(norm.shots_off_target ?? norm.shots_off));
    aggAdd('shots_blocked', isHome, parseStatNum(norm.shots_blocked));
    aggAdd('yellow_cards', isHome, parseStatNum(norm.yellow_cards ?? norm.yellow_cards_total ?? norm.yellow));
    aggAdd('red_cards', isHome, parseStatNum(norm.red_cards ?? norm.red_cards_total ?? norm.red));
  }

  for (const [key, val] of Object.entries(agg)) {
    if (val.home === 0 && val.away === 0) continue;
    addItem(key, val.home, val.away, { overwriteZero: true });
  }

  /* 2) Incidents */
  let incList = normalizeIncidentList(incidents);
  if (incList.length === 0 && src && typeof src === 'object' && !Array.isArray(src)) {
    incList = normalizeIncidentList((src as any).incidents);
    if (incList.length === 0) incList = normalizeIncidentList((src as any).events);
  }

  let homeYellow = 0, awayYellow = 0, homeRed = 0, awayRed = 0;
  let homeCorners = 0, awayCorners = 0;
  let homeGoalsInc = 0, awayGoalsInc = 0;
  let homePens = 0, awayPens = 0, homePenGoals = 0, awayPenGoals = 0;
  let homeOffsides = 0, awayOffsides = 0;
  let h1Goals = 0, a1Goals = 0, h2Goals = 0, a2Goals = 0;
  let h1Y = 0, a1Y = 0, h2Y = 0, a2Y = 0;
  let h1R = 0, a1R = 0, h2R = 0, a2R = 0;

  for (const inc of incList) {
    if (!inc) continue;
    const type = String(inc.type || inc.incident_type || inc.event_type || '').toLowerCase();
    const detail = String(inc.detail || inc.description || '').toLowerCase();
    const text = `${type} ${detail}`;
    const isHome = isHomeIncident(inc, eventForIncidents);
    const mRaw = inc.minute ?? inc.time ?? inc.minute_of_match ?? 0;
    const minute = typeof mRaw === 'string' ? parseFloat(mRaw) || 0 : Number(mRaw) || 0;
    const firstHalf = minute <= 45;

    const isSecondYellow =
      (text.includes('yellow') && text.includes('red')) ||
      text.includes('second yellow') || text.includes('2nd yellow');
    const isYellow = text.includes('yellow') && !isSecondYellow;
    const isRed = (text.includes('red') && !isSecondYellow) || isSecondYellow;
    const isGoal = type.includes('goal') && !type.includes('own') &&
      !type.includes('disallow') && !type.includes('cancel');

    if (isGoal) {
      if (isHome) homeGoalsInc++;
      else awayGoalsInc++;
      if (firstHalf) { if (isHome) h1Goals++; else a1Goals++; }
      else { if (isHome) h2Goals++; else a2Goals++; }
      if (detail.includes('penalty') || inc.is_penalty) {
        if (isHome) { homePens++; homePenGoals++; }
        else { awayPens++; awayPenGoals++; }
      }
    }
    if (isSecondYellow || isRed) {
      if (isHome) homeRed++;
      else awayRed++;
      if (firstHalf) { if (isHome) h1R++; else a1R++; }
      else { if (isHome) h2R++; else a2R++; }
    } else if (isYellow) {
      if (isHome) homeYellow++;
      else awayYellow++;
      if (firstHalf) { if (isHome) h1Y++; else a1Y++; }
      else { if (isHome) h2Y++; else a2Y++; }
    }
    if (type.includes('corner') || detail.includes('corner')) {
      if (isHome) homeCorners++;
      else awayCorners++;
    }
    if (type.includes('offside') || detail.includes('offside')) {
      if (isHome) homeOffsides++;
      else awayOffsides++;
    }
  }

  /* 3) Goals dari event score */
  const evHomeScore = parseStatNum(event?.home_score);
  const evAwayScore = parseStatNum(event?.away_score);
  if (evHomeScore != null || evAwayScore != null) {
    addItem('goals', evHomeScore ?? homeGoalsInc, evAwayScore ?? awayGoalsInc, {
      overwriteZero: true,
      estimated: evHomeScore == null || evAwayScore == null,
    });
  } else if (homeGoalsInc || awayGoalsInc) {
    addItem('goals', homeGoalsInc, awayGoalsInc, { overwriteZero: true });
  }

  if (homeYellow || awayYellow) replaceItem('yellow_cards', homeYellow, awayYellow);
  if (homeRed || awayRed) replaceItem('red_cards', homeRed, awayRed);
  if (homeCorners || awayCorners) replaceIfHigher('corners', homeCorners, awayCorners);
  if (homeOffsides || awayOffsides) replaceIfHigher('offsides', homeOffsides, awayOffsides);
  if (homePens || awayPens) replaceItem('penalties', homePens, awayPens);
  if (homePenGoals || awayPenGoals) replaceItem('penalty_goals', homePenGoals, awayPenGoals);

  /* 4) Derivasi & estimasi */
  const shots = getPair('shots');
  const sot = getPair('shots_on_target');
  const soff = getPair('shots_off_target');
  const sblk = getPair('shots_blocked');

  if ((!shots || (shots.home === 0 && shots.away === 0)) && (sot || soff || sblk)) {
    const h = (sot?.home ?? 0) + (soff?.home ?? 0) + (sblk?.home ?? 0);
    const a = (sot?.away ?? 0) + (soff?.away ?? 0) + (sblk?.away ?? 0);
    if (h || a) addItem('shots', h, a, { overwriteZero: true, estimated: true });
  }

  const shotsNow = getPair('shots');
  const sotNow = getPair('shots_on_target');
  const goalsNow = getPair('goals');

  if (shotsNow && sotNow) {
    const h = shotsNow.home > 0 ? (sotNow.home / shotsNow.home) * 100 : 0;
    const a = shotsNow.away > 0 ? (sotNow.away / shotsNow.away) * 100 : 0;
    addItem('shot_accuracy', Math.round(h * 10) / 10, Math.round(a * 10) / 10, { estimated: true });
  }

  const passes = getPair('passes');
  const acc = getPair('accurate_passes');
  const pacc = getPair('pass_accuracy');
  if (passes && acc && !pacc) {
    const h = passes.home > 0 ? (acc.home / passes.home) * 100 : 0;
    const a = passes.away > 0 ? (acc.away / passes.away) * 100 : 0;
    addItem('pass_accuracy', Math.round(h * 10) / 10, Math.round(a * 10) / 10, { estimated: true });
  }
  if (passes && pacc && !acc) {
    const h = Math.round((passes.home * pacc.home) / 100);
    const a = Math.round((passes.away * pacc.away) / 100);
    addItem('accurate_passes', h, a, { estimated: true });
  }

  if (goalsNow && shotsNow) {
    const h = shotsNow.home > 0 ? (goalsNow.home / shotsNow.home) * 100 : 0;
    const a = shotsNow.away > 0 ? (goalsNow.away / shotsNow.away) * 100 : 0;
    addItem('conversion_rate', Math.round(h * 10) / 10, Math.round(a * 10) / 10, { estimated: true });
  }

  const fouls = getPair('fouls');
  if (fouls) addItem('free_kicks', fouls.away, fouls.home, { estimated: true });

  if (sotNow && goalsNow) {
    const hSaves = Math.max(0, sotNow.away - goalsNow.away);
    const aSaves = Math.max(0, sotNow.home - goalsNow.home);
    addItem('saves', hSaves, aSaves, { overwriteZero: true, estimated: true });
  }

  const bc = getPair('big_chances');
  if (shotsNow || sotNow) {
    const hxg = Math.max(0, 0.08 * (shotsNow?.home ?? 0) + 0.12 * (sotNow?.home ?? 0) + 0.25 * (bc?.home ?? 0));
    const axg = Math.max(0, 0.08 * (shotsNow?.away ?? 0) + 0.12 * (sotNow?.away ?? 0) + 0.25 * (bc?.away ?? 0));
    addItem('xg', Math.round(hxg * 100) / 100, Math.round(axg * 100) / 100, { estimated: true });
  }

  const da = getPair('dangerous_attacks');
  const cornersPair = getPair('corners');
  if (!cornersPair || (cornersPair.home === 0 && cornersPair.away === 0)) {
    if (da) {
      const h = Math.round(da.home * 0.12);
      const a = Math.round(da.away * 0.12);
      if (h || a) addItem('corners', h, a, { overwriteZero: true, estimated: true });
    } else if (shotsNow) {
      const h = Math.round(shotsNow.home * 0.35);
      const a = Math.round(shotsNow.away * 0.35);
      if (h || a) addItem('corners', h, a, { overwriteZero: true, estimated: true });
    }
  }

  const poss = getPair('possession');
  if (!poss || (poss.home === 0 && poss.away === 0)) {
    const derive = (pair?: { home: number; away: number } | null) => {
      if (!pair) return null;
      const h = pair.home ?? 0;
      const a = pair.away ?? 0;
      if (h + a <= 0) return null;
      return {
        home: Math.round((h / (h + a)) * 1000) / 10,
        away: Math.round((a / (h + a)) * 1000) / 10,
      };
    };
    const est = derive(passes) || derive(shotsNow) || derive(da) || derive(getPair('attacks'));
    if (est) addItem('possession', est.home, est.away, { overwriteZero: true, estimated: true });
  }

  /* 5) Bentuk hybrid plain object */
  const hybrid: any = {
    ...extraProps,
    items,
    results: items,
    stats: items,
    data: items,
    rows: items,
  };

  if (incList.length > 0) {
    const hf = {
      goals: { home: h1Goals, away: a1Goals },
      yellow_cards: { home: h1Y, away: a1Y },
      red_cards: { home: h1R, away: a1R },
    };
    const sh = {
      goals: { home: h2Goals, away: a2Goals },
      yellow_cards: { home: h2Y, away: a2Y },
      red_cards: { home: h2R, away: a2R },
    };
    const existingHf = hybrid.first_half;
    if (existingHf && typeof existingHf === 'object') {
      if (!existingHf.goals && (h1Goals || a1Goals)) existingHf.goals = hf.goals;
      if (!existingHf.yellow_cards && (h1Y || a1Y)) existingHf.yellow_cards = hf.yellow_cards;
      if (!existingHf.red_cards && (h1R || a1R)) existingHf.red_cards = hf.red_cards;
    } else {
      hybrid.first_half = hf;
    }

    const existingSh = hybrid.second_half;
    if (existingSh && typeof existingSh === 'object') {
      if (!existingSh.goals && (h2Goals || a2Goals)) existingSh.goals = sh.goals;
      if (!existingSh.yellow_cards && (h2Y || a2Y)) existingSh.yellow_cards = sh.yellow_cards;
      if (!existingSh.red_cards && (h2R || a2R)) existingSh.red_cards = sh.red_cards;
    } else {
      hybrid.second_half = sh;
    }
  }

  return hybrid;
}

/* ------------------------------ Standings ------------------------------ */

function looksLikeStandingsRows(arr: any): boolean {
  if (!Array.isArray(arr) || arr.length === 0) return false;
  const first = arr[0];
  if (!first || typeof first !== 'object') return false;
  const hasTeam =
    first.team !== undefined || first.team_name !== undefined ||
    first.teamName !== undefined || first.name !== undefined ||
    first.club !== undefined || first.participant !== undefined;
  const hasRankOrPoints =
    first.position !== undefined || first.rank !== undefined ||
    first.place !== undefined || first.pos !== undefined ||
    first.points !== undefined || first.pts !== undefined ||
    first.played !== undefined || first.matches_played !== undefined ||
    first.all !== undefined || first.overall !== undefined;
  return hasTeam && hasRankOrPoints;
}

function findStandingsDeep(obj: any, depth = 0, visited = new Set<any>()): any | null {
  if (!obj || depth > 8) return null;
  if (typeof obj !== 'object') return null;
  if (visited.has(obj)) return null;
  visited.add(obj);

  if (Array.isArray(obj)) {
    if (looksLikeStandingsRows(obj)) return obj;
    const groupTables: any[] = [];
    for (const item of obj) {
      if (!item || typeof item !== 'object') continue;
      const found =
        findStandingsDeep(item, depth + 1, visited) ||
        (item.standings ? findStandingsDeep(item.standings, depth + 1, visited) : null) ||
        (item.table ? findStandingsDeep(item.table, depth + 1, visited) : null) ||
        (item.rows ? findStandingsDeep(item.rows, depth + 1, visited) : null) ||
        (item.entries ? findStandingsDeep(item.entries, depth + 1, visited) : null);
      if (found && looksLikeStandingsRows(Array.isArray(found) ? found : found?.rows || [])) {
        groupTables.push({
          name: item.name || item.group || item.title || `Grup ${groupTables.length + 1}`,
          rows: Array.isArray(found) ? found : found.rows || found.standings || found.table,
        });
      }
    }
    if (groupTables.length > 0) return groupTables;
    return null;
  }

  const priorityKeys = [
    'standings', 'table', 'league_table', 'leagueTable', 'classification',
    'rankings', 'ranking', 'groups', 'tables', 'rows', 'entries', 'results',
    'data', 'league', 'competition', 'tournament', 'stage', 'stages', 'response',
  ];
  for (const k of priorityKeys) {
    if (obj[k] !== undefined && obj[k] !== null) {
      if (['results', 'data'].includes(k)) {
        if (looksLikeStandingsRows(obj[k])) return obj[k];
        const found = findStandingsDeep(obj[k], depth + 1, visited);
        if (found) return found;
      } else {
        const val = obj[k];
        if (looksLikeStandingsRows(val)) return val;
        const found = findStandingsDeep(val, depth + 1, visited);
        if (found) return found;
      }
    }
  }
  for (const k of Object.keys(obj)) {
    if (priorityKeys.includes(k)) continue;
    const val = obj[k];
    if (!val || typeof val !== 'object') continue;
    if (looksLikeStandingsRows(val)) return val;
    const found = findStandingsDeep(val, depth + 1, visited);
    if (found) return found;
  }
  return null;
}

export async function getLeagueStandings(
  leagueId: string | number,
  opts?: { season?: string | number; eventId?: string | number }
): Promise<any | null> {
  const id = String(leagueId ?? '').trim();
  if (!id) return null;
  const seasonQuery =
    opts?.season != null && String(opts.season).trim().length > 0
      ? `?season=${encodeURIComponent(String(opts.season))}`
      : '';

  const candidates: string[] = [];
  if (opts?.eventId != null) {
    candidates.push(
      `/events/${opts.eventId}/standings/`,
      `/events/${opts.eventId}/table/`,
      `/events/${opts.eventId}/league_table/`,
      `/events/${opts.eventId}/classification/`
    );
  }
  candidates.push(
    `/leagues/${id}/standings/${seasonQuery}`,
    `/leagues/${id}/table/${seasonQuery}`,
    `/leagues/${id}/classification/${seasonQuery}`,
    `/leagues/${id}/league_table/${seasonQuery}`,
    `/leagues/${id}/standings/`,
    `/leagues/${id}/table/`,
    `/leagues/${id}/`,
    `/standings/?league_id=${encodeURIComponent(id)}${seasonQuery ? `&${seasonQuery.slice(1)}` : ''}`,
    `/standings/?league=${encodeURIComponent(id)}${seasonQuery ? `&${seasonQuery.slice(1)}` : ''}`,
    `/standings/${id}/`,
    `/tables/?league_id=${encodeURIComponent(id)}`
  );

  for (const path of candidates) {
    const json = await fetchJson(path, { revalidate: 600 });
    if (!json) continue;
    const found = findStandingsDeep(json);
    if (found && (Array.isArray(found) ? found.length > 0 : true)) return found;
  }
  return null;
}

export async function getEventStandings(
  eventId: string | number,
  event?: BzzoiroEvent | null
): Promise<any | null> {
  if (event) {
    const embedded = findStandingsDeep(event);
    if (embedded && (Array.isArray(embedded) ? embedded.length > 0 : true)) return embedded;
  }
  const directPaths = [
    `/events/${eventId}/standings/`,
    `/events/${eventId}/table/`,
    `/events/${eventId}/league_table/`,
    `/events/${eventId}/classification/`,
  ];
  for (const path of directPaths) {
    const json = await fetchJson(path, { revalidate: 300 });
    if (!json) continue;
    const found = findStandingsDeep(json);
    if (found && (Array.isArray(found) ? found.length > 0 : true)) return found;
  }
  const detail = await fetchJson(`/events/${eventId}/`, { revalidate: 300 });
  if (detail) {
    const found = findStandingsDeep(detail);
    if (found && (Array.isArray(found) ? found.length > 0 : true)) return found;
    const inner = detail.event || detail.data || detail;
    const leagueId =
      extractLeagueId(inner) || extractLeagueId(detail) ||
      (event ? extractLeagueId(event) : '');
    if (leagueId) return getLeagueStandings(leagueId, { eventId });
  }
  const fallbackLeagueId = event ? extractLeagueId(event) : '';
  if (fallbackLeagueId) return getLeagueStandings(fallbackLeagueId, { eventId });
  return null;
}
/* ---------------- Pelatih, kapten, dan man of the match ---------------- */

export type MatchInfo = {
  homeCoach: string | null;
  awayCoach: string | null;
  homeCoachId: string | number | null;
  awayCoachId: string | number | null;
  homeCaptain: string | null;
  awayCaptain: string | null;
  // Dihitung dari rating tertinggi, bukan penghargaan resmi
  manOfTheMatch: { id: string | number | null; name: string; rating: number; isHome: boolean | null } | null;
};

function coachNameOf(c: any): string | null {
  if (!c) return null;
  if (typeof c === 'string') return c.trim() || null;
  return c.name || c.short_name || null;
}

function captainNameOf(side: any, depth = 0): string | null {
  if (!side || typeof side !== 'object' || depth > 4) return null;
  if (side.captain === true || side.is_captain === true) return pickPlayerNameOf(side) || null;
  for (const v of Object.values(side)) {
    const found = captainNameOf(v, depth + 1);
    if (found) return found;
  }
  return null;
}

// Cari ID pemain di lineup berdasarkan nama (untuk foto)
function playerIdByName(node: any, name: string, depth = 0): string | number | null {
  if (!node || typeof node !== 'object' || depth > 6) return null;
  if (!Array.isArray(node) && pickPlayerNameOf(node) === name) {
    const id = node.player_id ?? node.player?.id ?? node.id;
    if (id != null) return id;
  }
  for (const v of Object.values(node)) {
    const found = playerIdByName(v, name, depth + 1);
    if (found != null) return found;
  }
  return null;
}

export async function getEventMatchInfo(id: string | number): Promise<MatchInfo> {
  const [event, lineups, stats] = await Promise.all([
    getEventDetail(id),
    getEventLineups(id),
    getEventPlayerStats(id),
  ]);

  // Man of the match hanya ditentukan setelah pertandingan selesai
  let manOfTheMatch: MatchInfo['manOfTheMatch'] = null;
  if (/finished|ended|^ft$|full.?time|aet|pen/i.test(String(event?.status ?? ''))) {
    const best = [...((stats?.items as any[]) ?? [])]
      .filter((p) => Number(p.rating) > 0 && Number(p.minutes) > 0)
      .sort(
        (a, b) =>
          Number(b.rating) - Number(a.rating) ||
          Number(b.goals || 0) - Number(a.goals || 0) ||
          Number(b.assists || 0) - Number(a.assists || 0)
      )[0];
    if (best) {
      const bestName = pickPlayerNameOf(best) || best.name;
      manOfTheMatch = {
        id: best.player_id ?? best.player?.id ?? playerIdByName(lineups, bestName),
        name: bestName,
        rating: Number(best.rating),
        isHome: best.is_home ?? null,
      };
    }
  }

  return {
    homeCoach: coachNameOf(event?.home_coach ?? event?.home_manager),
    awayCoach: coachNameOf(event?.away_coach ?? event?.away_manager),
    homeCoachId: event?.home_coach?.id ?? event?.home_manager?.id ?? event?.home_coach_id ?? event?.home_manager_id ?? null,
    awayCoachId: event?.away_coach?.id ?? event?.away_manager?.id ?? event?.away_coach_id ?? event?.away_manager_id ?? null,
    homeCaptain: captainNameOf(lineups?.lineups?.home),
    awayCaptain: captainNameOf(lineups?.lineups?.away),
    manOfTheMatch,
  };
}


/* === Compatibility type exports untuk components === */
export type BsdIncident = any;
export type BsdLineup = any;
export type BsdPlayerStat = any;
export type BsdPlayerStatsResponse = any;
export type BsdMatchStats = any;
export type BsdTeamStats = any;
export type BsdShot = any;
export type BsdMomentum = any;
export type BsdXgPerMinute = any;