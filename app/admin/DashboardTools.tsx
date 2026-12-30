'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Download, RefreshCw } from 'lucide-react';

type Row = { label: string; kunjungan: number; unik: number };

export default function DashboardTools({ rows, filename }: { rows: Row[]; filename: string }) {
  const router = useRouter();

  // Perbarui angka otomatis setiap 60 detik
  useEffect(() => {
    const id = setInterval(() => router.refresh(), 60000);
    return () => clearInterval(id);
  }, [router]);

  function download() {
    const csv = ['Periode,Kunjungan,Pengunjung Unik', ...rows.map(r => `${r.label},${r.kunjungan},${r.unik}`)].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  const style = 'flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-gray-300 hover:border-gold-500 hover:text-gold-400';

  return (
    <div className="flex gap-2">
      <button onClick={() => router.refresh()} className={style}><RefreshCw size={14} /> Perbarui</button>
      <button onClick={download} className={style}><Download size={14} /> Unduh CSV</button>
    </div>
  );
}
