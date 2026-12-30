// lib/transfers.ts — data transfer pemain dari BSD (hanya dipakai di server)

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

const PAGE_SIZE = 100; // API mengirim paling banyak 100 baris per permintaan
const MAX_PAGES = 20; // maksimal 2000 transfer per tampilan

export type TransferType = 'permanen' | 'pinjaman' | 'gratis' | 'akhir-pinjaman' | 'lainnya';

export type Transfer = {
  id: string;
  player: string;
  position: string;
  from: string;
  to: string;
  fee: number | null; // EUR
  type: TransferType;
  date: string;
};

export type TransferResult = {
  transfers: Transfer[];
  truncated: boolean;
  error: string | null;
};

// Kode 3 terlihat dari data API. Arti kode 1 dan 2 masih perkiraan.
// Kode 6 dan 7 belum diketahui, jadi tampil sebagai "Lainnya".
const TYPE_CODE: Record<number, string> = { 1: 'loan', 2: 'end of loan', 3: 'transfer' };

// Nama bisa berupa string atau objek { name }
function nameOf(v: any): string {
  if (!v) return '';
  if (typeof v === 'string') return v;
  return v.name || v.short_name || v.team_name || v.player_name || '';
}

function toType(raw: string, fee: number | null): TransferType {
  const t = raw.toLowerCase().replace(/[_-]+/g, ' ');
  if (/(end of|return|back from).*loan|loan.*(end|return)/.test(t)) return 'akhir-pinjaman';
  if (t.includes('loan')) return 'pinjaman';
  if (t.includes('free')) return 'gratis';
  if ((fee ?? 0) > 0 || /transfer|permanent|paid/.test(t)) return 'permanen';
  return 'lainnya';
}

export function normalizeTransfer(r: any, index = 0): Transfer | null {
  if (!r || typeof r !== 'object') return null;
  const player = nameOf(r.player) || r.player_name || '';
  if (!player) return null;

  const rawFee = r.fee_eur ?? r.fee ?? r.transfer_fee ?? r.fee_amount;
  const n = Number(rawFee);
  const fee = rawFee != null && rawFee !== '' && Number.isFinite(n) && n > 0 ? n : null;

  return {
    id: String(r.id ?? `${player}-${index}`),
    player,
    position: String(r.player?.position ?? r.position ?? r.player_position ?? ''),
    from: nameOf(r.from_team) || nameOf(r.team_from) || nameOf(r.from) || r.from_team_name || 'Tanpa klub',
    to: nameOf(r.to_team) || nameOf(r.team_to) || nameOf(r.to) || r.to_team_name || 'Tanpa klub',
    fee,
    // fee_description "Free" diutamakan, sisanya dari kode transfer_type
    type: toType(`${r.fee_description ?? ''} ${TYPE_CODE[r.transfer_type] ?? ''}`, fee),
    date: String(r.date ?? r.transfer_date ?? r.announced_at ?? ''),
  };
}

export async function getTransfers(days: number, sort: 'terbaru' | 'termahal'): Promise<TransferResult> {
  const from = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
  const rows: any[] = [];
  let truncated = false;

  try {
    for (let page = 0; page < MAX_PAGES; page++) {
      const params = new URLSearchParams({
        date_from: from,
        date_to: new Date().toISOString().slice(0, 10), // tanpa transfer bertanggal masa depan
        limit: String(PAGE_SIZE),
        offset: String(rows.length),
      });
      if (sort === 'termahal') {
        params.set('ordering', '-fee');
        params.set('has_fee', 'true');
      }

      const res = await fetch(`${BASE_URL}/transfers/?${params}`, {
        headers: {
          Accept: 'application/json',
          ...(API_TOKEN ? { Authorization: `Token ${API_TOKEN}` } : {}),
        },
        signal: AbortSignal.timeout(12_000),
        next: { revalidate: 600 },
      } as RequestInit);

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: any = await res.json();
      const items: any[] = Array.isArray(json) ? json : json.results ?? json.transfers ?? json.data ?? [];
      rows.push(...items);

      const more = !Array.isArray(json) && (json.next || (json.count ?? 0) > rows.length);
      if (!more || items.length === 0) break;
      if (page === MAX_PAGES - 1) truncated = true;
    }
  } catch (err: any) {
    console.warn('[transfers]', err?.message || err);
    if (rows.length === 0) {
      return { transfers: [], truncated: false, error: err?.message || 'Gagal mengambil data' };
    }
    truncated = true;
  }

  const transfers = rows
    .map((r, i) => normalizeTransfer(r, i))
    .filter((t): t is Transfer => t !== null);

  // Data ada tetapi tidak terbaca: tampilkan nama field di terminal untuk diperbaiki
  if (rows.length > 0 && transfers.length === 0) {
    console.warn('[transfers] format tidak dikenal:', JSON.stringify(rows[0]).slice(0, 500));
    return { transfers, truncated, error: 'Format data tidak dikenali' };
  }

  transfers.sort((a, b) =>
    sort === 'termahal' ? (b.fee ?? 0) - (a.fee ?? 0) : b.date.localeCompare(a.date)
  );
  return { transfers, truncated, error: null };
}