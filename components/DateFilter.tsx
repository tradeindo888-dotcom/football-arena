'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Calendar } from 'lucide-react';

export default function DateFilter({ defaultDate }: { defaultDate: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = e.target.value;
    const params = new URLSearchParams(searchParams.toString());
    
    if (newDate) {
      params.set('date', newDate);
    } else {
      params.delete('date');
    }
    
    // Mengarahkan ke halaman yang sama dengan parameter tanggal baru
    router.push(`/prediction?${params.toString()}`);
  };

  return (
    <div className="flex justify-center mb-10">
      <div className="relative flex items-center bg-pitch-900 border border-pitch-700 rounded-xl px-5 py-3 shadow-lg hover:border-gold-500/50 transition-colors group cursor-pointer">
        <Calendar className="text-gold-500 mr-3 group-hover:scale-110 transition-transform" size={20} />
        <input
          type="date"
          defaultValue={defaultDate}
          onChange={handleDateChange}
          className="bg-transparent text-white font-bold text-sm outline-none cursor-pointer [color-scheme:dark]"
        />
      </div>
    </div>
  );
}