import { pool } from '@/lib/db';

const TZ = 'Asia/Jakarta';

export type View = 'jam' | 'hari' | 'bulan' | 'tahun';
export type Row = { label: string; kunjungan: number; unik: number };

// Waktu sekarang menurut WIB
export function nowWIB() {
  const s = new Date().toLocaleString('sv-SE', { timeZone: TZ }); // "2026-12-30 16:31:00"
  return { date: s.slice(0, 10), month: s.slice(0, 7), year: s.slice(0, 4) };
}

const CONFIG: Record<View, { unit: string; step: string; format: string }> = {
  jam: { unit: 'hour', step: '1 hour', format: 'HH24:00' },
  hari: { unit: 'day', step: '1 day', format: 'DD' },
  bulan: { unit: 'month', step: '1 month', format: 'MM' },
  tahun: { unit: 'year', step: '1 year', format: 'YYYY' },
};

// Rentang waktu [awal, akhir) dalam WIB
function range(view: View, value: string, firstYear: string) {
  if (view === 'jam') {
    const d = new Date(`${value}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    return [`${value} 00:00`, `${d.toISOString().slice(0, 10)} 00:00`];
  }
  if (view === 'hari') {
    const d = new Date(`${value}-01T00:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() + 1);
    return [`${value}-01 00:00`, `${d.toISOString().slice(0, 10)} 00:00`];
  }
  if (view === 'bulan') return [`${value}-01-01 00:00`, `${Number(value) + 1}-01-01 00:00`];
  return [`${firstYear}-01-01 00:00`, `${Number(nowWIB().year) + 1}-01-01 00:00`];
}

export async function getSeries(view: View, value: string): Promise<Row[]> {
  const { unit, step, format } = CONFIG[view];
  const first = await pool.query(
    `SELECT to_char(COALESCE(MIN(clicked_at), NOW()) AT TIME ZONE $1, 'YYYY') AS y FROM attendance_clicks`,
    [TZ]
  );
  const [start, end] = range(view, value, first.rows[0].y);

  const res = await pool.query(
    `WITH bucket AS (
       SELECT generate_series($1::timestamp, $2::timestamp - $3::interval, $3::interval) AS t
     ), data AS (
       SELECT date_trunc($4, clicked_at AT TIME ZONE $5) AS t,
              COUNT(*)::int AS kunjungan,
              COUNT(DISTINCT session_token)::int AS unik
       FROM attendance_clicks
       WHERE clicked_at >= $1::timestamp AT TIME ZONE $5
         AND clicked_at <  $2::timestamp AT TIME ZONE $5
       GROUP BY 1
     )
     SELECT to_char(bucket.t, $6) AS label,
            COALESCE(data.kunjungan, 0) AS kunjungan,
            COALESCE(data.unik, 0) AS unik
     FROM bucket LEFT JOIN data USING (t)
     ORDER BY bucket.t`,
    [start, end, step, unit, TZ, format]
  );
  return res.rows;
}

export async function getSummary() {
  const res = await pool.query(
    `WITH v AS (
       SELECT clicked_at AT TIME ZONE $1 AS t, session_token FROM attendance_clicks
     ), n AS (SELECT NOW() AT TIME ZONE $1 AS now)
     SELECT
       COUNT(*) FILTER (WHERE date_trunc('hour', t) = date_trunc('hour', now))::int AS jam_ini,
       COUNT(*) FILTER (WHERE t::date = now::date)::int AS hari_ini,
       COUNT(*) FILTER (WHERE t::date = now::date - 1)::int AS kemarin,
       COUNT(*) FILTER (WHERE date_trunc('month', t) = date_trunc('month', now))::int AS bulan_ini,
       COUNT(*) FILTER (WHERE date_trunc('year', t) = date_trunc('year', now))::int AS tahun_ini,
       COUNT(*)::int AS total,
       COUNT(DISTINCT session_token)::int AS pengunjung_unik
     FROM v CROSS JOIN n`,
    [TZ]
  );
  return res.rows[0];
}

export async function getContentStats() {
  const res = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM articles)::int AS berita,
       (SELECT COUNT(*) FROM polls)::int AS voting,
       (SELECT COUNT(*) FROM poll_votes)::int AS suara,
       (SELECT COUNT(*) FROM debates)::int AS debat,
       (SELECT COUNT(*) FROM supporter_messages WHERE status = 'pending')::int AS menunggu,
       (SELECT COUNT(*) FROM users)::int AS pengguna`
  );
  return res.rows[0];
}
