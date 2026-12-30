import Link from 'next/link';
import { requireAdminPage } from '@/lib/requireAdmin';
import { getContentStats, getSeries, getSummary, nowWIB, type View } from '@/lib/visits';
import DashboardTools from './DashboardTools';

export const dynamic = 'force-dynamic';

const TABS: { id: View; label: string }[] = [
  { id: 'jam', label: 'Per Jam' },
  { id: 'hari', label: 'Per Hari' },
  { id: 'bulan', label: 'Per Bulan' },
  { id: 'tahun', label: 'Per Tahun' },
];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const fmt = (n: number) => n.toLocaleString('id-ID');

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: { view?: string; tgl?: string; bln?: string; thn?: string };
}) {
  await requireAdminPage();

  const now = nowWIB();
  const view: View = TABS.some(t => t.id === searchParams.view) ? (searchParams.view as View) : 'jam';
  const tgl = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(searchParams.tgl ?? '') ? searchParams.tgl! : now.date;
  const bln = /^20\d\d-(0[1-9]|1[0-2])$/.test(searchParams.bln ?? '') ? searchParams.bln! : now.month;
  const thn = /^20\d\d$/.test(searchParams.thn ?? '') ? searchParams.thn! : now.year;
  const value = view === 'jam' ? tgl : view === 'hari' ? bln : thn;

  const [summary, content, series] = await Promise.all([getSummary(), getContentStats(), getSeries(view, value)]);

  const rows = view === 'bulan' ? series.map(r => ({ ...r, label: BULAN[Number(r.label) - 1] })) : series;
  const total = rows.reduce((a, r) => a + r.kunjungan, 0);
  const max = Math.max(1, ...rows.map(r => r.kunjungan));
  const peak = rows.find(r => r.kunjungan === max);
  const selisih = summary.hari_ini - summary.kemarin;

  const cards = [
    { label: 'Jam Ini', value: summary.jam_ini },
    {
      label: 'Hari Ini',
      value: summary.hari_ini,
      note: `${selisih >= 0 ? '▲' : '▼'} ${fmt(Math.abs(selisih))} dari kemarin`,
    },
    { label: 'Bulan Ini', value: summary.bulan_ini },
    { label: 'Tahun Ini', value: summary.tahun_ini },
    { label: 'Total Kunjungan', value: summary.total },
    { label: 'Pengunjung Unik', value: summary.pengunjung_unik, note: 'berdasarkan browser' },
  ];

  const contentCards = [
    { label: 'Berita', value: content.berita, href: '/admin/news' },
    { label: 'Voting', value: content.voting, href: '/admin/voting', note: `${fmt(content.suara)} suara` },
    { label: 'Debat', value: content.debat, href: '/admin/debate' },
    { label: 'Menunggu Disetujui', value: content.menunggu, href: '/admin/supporters', note: 'pesan supporter' },
    { label: 'Pengguna', value: content.pengguna },
  ];

  const inputStyle = 'rounded-lg border border-pitch-700 bg-pitch-950 px-3 py-2 text-sm text-white [color-scheme:dark]';

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="section-title mb-1">Dashboard Kunjungan</h1>
          <p className="text-xs text-gray-400">Klik tombol SELAMAT DATANG, waktu WIB. Diperbarui otomatis tiap 60 detik.</p>
        </div>
        <DashboardTools rows={rows} filename={`kunjungan-${view}-${view === 'tahun' ? 'semua' : value}.csv`} />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {cards.map(c => (
          <div key={c.label} className="card p-4">
            <p className="text-xs text-gray-400">{c.label}</p>
            <p className="text-3xl font-black text-gold-400">{fmt(c.value)}</p>
            {c.note && <p className="mt-1 text-[10px] text-gray-500">{c.note}</p>}
          </div>
        ))}
      </div>

      <section className="card p-4 md:p-6">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {TABS.map(t => (
              <Link
                key={t.id}
                href={`/admin?view=${t.id}`}
                className={`rounded-lg px-4 py-2 text-sm font-bold ${
                  view === t.id ? 'bg-gold-500 text-black' : 'border border-white/10 text-gray-300 hover:text-gold-400'
                }`}
              >
                {t.label}
              </Link>
            ))}
          </div>

          {view !== 'tahun' && (
            <form className="flex items-center gap-2" action="/admin">
              <input type="hidden" name="view" value={view} />
              {view === 'jam' && <input key={value} type="date" name="tgl" defaultValue={tgl} className={inputStyle} />}
              {view === 'hari' && <input key={value} type="month" name="bln" defaultValue={bln} className={inputStyle} />}
              {view === 'bulan' && (
                <input key={value} type="number" name="thn" min="2000" max="2099" defaultValue={thn} className={`${inputStyle} w-28`} />
              )}
              <button className="btn-primary text-sm">Tampilkan</button>
            </form>
          )}
        </div>

        <p className="mb-6 text-sm text-gray-400">
          Total periode ini: <b className="text-white">{fmt(total)}</b>
          {total > 0 && peak && (
            <> · Paling ramai: <b className="text-gold-400">{peak.label}</b> ({fmt(max)})</>
          )}
        </p>

        <div className="overflow-x-auto pb-2">
          <div className="flex h-64 min-w-full items-end gap-1" style={{ minWidth: rows.length * 28 }}>
            {rows.map(r => (
              <div key={r.label} className="flex h-full flex-1 flex-col items-center justify-end" title={`${r.label}: ${r.kunjungan} kunjungan, ${r.unik} unik`}>
                <span className="mb-1 text-[10px] text-gray-300">{r.kunjungan > 0 ? fmt(r.kunjungan) : ''}</span>
                <div
                  className={`w-full max-w-[48px] rounded-t ${r.kunjungan === max ? 'bg-gold-400' : 'bg-gold-600/60'}`}
                  style={{ height: r.kunjungan > 0 ? `${(r.kunjungan / max) * 80}%` : 2 }}
                />
                <span className="mt-2 text-[9px] text-gray-500">{view === 'jam' ? r.label.slice(0, 2) : r.label}</span>
              </div>
            ))}
          </div>
        </div>

        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-bold text-gold-400">Lihat tabel rincian</summary>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-gray-400">
              <tr><th className="py-2">Periode</th><th className="text-right">Kunjungan</th><th className="text-right">Unik</th></tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.label} className="border-t border-white/5">
                  <td className="py-1.5">{r.label}</td>
                  <td className="text-right">{fmt(r.kunjungan)}</td>
                  <td className="text-right">{fmt(r.unik)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {contentCards.map(c => {
          const body = (
            <>
              <p className="text-xs text-gray-400">{c.label}</p>
              <p className="text-2xl font-black text-white">{fmt(c.value)}</p>
              {c.note && <p className="mt-1 text-[10px] text-gray-500">{c.note}</p>}
            </>
          );
          return c.href ? (
            <Link key={c.label} href={c.href} className="card p-4 hover:border-gold-500">{body}</Link>
          ) : (
            <div key={c.label} className="card p-4">{body}</div>
          );
        })}
      </div>
    </div>
  );
}
