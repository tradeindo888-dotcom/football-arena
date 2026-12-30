import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { getTransfers, type TransferType } from '@/lib/transfers';

export const dynamic = 'force-dynamic';

const PER_PAGE = 30;

const TYPE_LABEL: Record<TransferType, string> = {
  permanen: 'Permanen',
  pinjaman: 'Pinjaman',
  gratis: 'Bebas transfer',
  'akhir-pinjaman': 'Akhir pinjaman',
  lainnya: 'Lainnya',
};

const PERIODS = [
  { value: 30, label: '30 hari' },
  { value: 90, label: '3 bulan' },
  { value: 180, label: '6 bulan' },
  { value: 365, label: '1 tahun' },
];

function formatFee(fee: number | null) {
  if (fee == null) return '-';
  if (fee >= 1_000_000) return `€${+(fee / 1_000_000).toFixed(1)} jt`;
  return `€${Math.round(fee / 1000)} rb`;
}

function formatDate(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta',
  });
}

type Params = { q?: string; tipe?: string; periode?: string; urut?: string; hal?: string };

export default async function TransferPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const q = String(sp.q ?? '').trim();
  const tipe = String(sp.tipe ?? '');
  const periode = PERIODS.some((p) => p.value === Number(sp.periode)) ? Number(sp.periode) : 180;
  const urut = sp.urut === 'termahal' ? 'termahal' : 'terbaru';

  const { transfers, truncated, error } = await getTransfers(periode, urut);

  const needle = q.toLowerCase();
  const filtered = transfers.filter(
    (t) =>
      (!tipe || t.type === tipe) &&
      (!needle || `${t.player} ${t.from} ${t.to}`.toLowerCase().includes(needle))
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(Math.max(1, Math.floor(Number(sp.hal)) || 1), totalPages);
  const shown = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  const pageHref = (hal: number) =>
    `/Transfer?${new URLSearchParams({ q, tipe, periode: String(periode), urut, hal: String(hal) })}`;

  const field = 'rounded-lg border border-white/10 bg-pitch-900 px-3 py-2 text-sm text-white';

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="section-title">Transfer Pemain</h1>
      <p className="text-gray-400 mb-6">Perpindahan pemain terbaru: klub asal, klub tujuan, biaya, dan tanggal.</p>

      <form action="/Transfer" className="mb-6 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Cari pemain atau klub..." className={`${field} flex-1 min-w-[200px]`} />
        <select name="tipe" defaultValue={tipe} className={field}>
          <option value="">Semua tipe</option>
          {Object.entries(TYPE_LABEL).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <select name="periode" defaultValue={periode} className={field}>
          {PERIODS.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
        <select name="urut" defaultValue={urut} className={field}>
          <option value="terbaru">Terbaru</option>
          <option value="termahal">Termahal</option>
        </select>
        <button type="submit" className="btn-primary text-sm flex items-center gap-2">
          <Search size={16} /> Cari
        </button>
      </form>

      {error ? (
        <div className="card text-center py-12 text-gray-400">Data transfer belum bisa dimuat ({error}).</div>
      ) : (
        <>
          <p className="mb-3 text-sm font-bold text-gold-400">
          </p>

          {shown.length === 0 ? (
            <div className="card text-center py-12 text-gray-400">Tidak ada transfer yang cocok.</div>
          ) : (
            <ul className="space-y-2">
              {shown.map((t) => (
                <li key={t.id} className="card flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-white">
                      {t.player} <span className="text-xs font-normal text-gray-500">{t.position}</span>
                    </p>
                    <p className="flex flex-wrap items-center gap-2 text-sm text-gray-400">
                      {t.from} <ArrowRight size={14} className="text-gold-500" /> <span className="text-white">{t.to}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-gold-400">{formatFee(t.fee)}</p>
                    <p className="text-xs text-gray-500">{TYPE_LABEL[t.type]} · {formatDate(t.date)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-4 text-sm">
              {current > 1 && <Link href={pageHref(current - 1)} className="btn-ghost">Sebelumnya</Link>}
              <span className="text-gray-400">Halaman {current} dari {totalPages}</span>
              {current < totalPages && <Link href={pageHref(current + 1)} className="btn-ghost">Berikutnya</Link>}
            </div>
          )}
        </>
      )}
    </div>
  );
}