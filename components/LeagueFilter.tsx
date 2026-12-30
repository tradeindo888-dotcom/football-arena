'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Shield } from 'lucide-react';

type League = {
  id: string;
  name: string;
};

export default function LeagueFilter({ leagues }: { leagues: League[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentLeague = searchParams.get('league') || 'all';

  const handleSelect = (leagueId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (leagueId === 'all') {
      params.delete('league');
    } else {
      params.set('league', leagueId);
    }
    
    router.push(`/prediction?${params.toString()}`);
  };

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-4 custom-scrollbar mb-6">
      {/* Tombol "Semua Liga" */}
      <button
        onClick={() => handleSelect('all')}
        className={`flex items-center gap-2 whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold transition-all duration-300 border ${
          currentLeague === 'all'
            ? 'bg-gold-500 text-pitch-950 border-gold-500 shadow-[0_0_15px_rgba(234,179,8,0.4)]'
            : 'bg-pitch-900 text-gray-400 border-pitch-700 hover:border-gold-500/50 hover:text-white'
        }`}
      >
        <Shield size={14} /> Semua Liga
      </button>

      {/* Looping Liga yang tersedia */}
      {leagues.map((league) => (
        <button
          key={league.id}
          onClick={() => handleSelect(league.id)}
          className={`flex items-center gap-2 whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold transition-all duration-300 border ${
            currentLeague === league.id
              ? 'bg-gold-500 text-pitch-950 border-gold-500 shadow-[0_0_15px_rgba(234,179,8,0.4)]'
              : 'bg-pitch-900 text-gray-400 border-pitch-700 hover:border-gold-500/50 hover:text-white'
          }`}
        >
          {/* Jika ada logo liga, tampilkan. Jika tidak, pakai ikon Shield */}
          {league.name} 
        </button>
      ))}
    </div>
  );
}