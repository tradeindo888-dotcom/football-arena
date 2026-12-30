import { formatDateTime } from '@/lib/utils';

export default function MatchCard({ m }: { m: any }) {
  const live = m.status === 'LIVE' || m.status === 'IN_PLAY';
  
  return (
    <div className="group relative flex items-center justify-between overflow-hidden rounded-xl border border-white/5 bg-gradient-to-r from-pitch-900 to-pitch-800 p-4 transition-all hover:border-gold-500/30 hover:shadow-lg">
      {/* Aksen kiri */}
      <div className={`absolute left-0 top-0 h-full w-1 ${live ? 'bg-red-500' : 'bg-gold-500'}`} />
      
      {/* Liga */}
      <div className="flex w-24 flex-col">
        <span className="text-xs font-bold text-gray-400 uppercase">{m.league}</span>
        <span className="text-[10px] text-gray-500">{live ? 'Sedang Berlangsung' : formatDateTime(m.kickoff)}</span>
      </div>

      {/* Tim & Skor */}
      <div className="flex flex-1 items-center justify-center gap-4 md:gap-8">
        <span className="w-24 text-right text-sm font-bold text-white truncate">{m.homeTeam}</span>
        
        <div className={`flex h-10 min-w-[70px] items-center justify-center rounded-lg px-3 text-xl font-black ${live ? 'bg-red-500/20 text-red-400' : 'bg-pitch-950 text-white'}`}>
          {m.homeScore ?? '-'} <span className="mx-2 text-gray-500 text-sm">:</span> {m.awayScore ?? '-'}
        </div>
        
        <span className="w-24 text-left text-sm font-bold text-white truncate">{m.awayTeam}</span>
      </div>

      {/* Status Kanan */}
      <div className="w-24 text-right">
        <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
          live ? 'bg-red-500/20 text-red-400 animate-pulse' : 
          m.status === 'FINISHED' ? 'bg-gray-500/20 text-gray-400' : 
          'bg-gold-500/20 text-gold-400'
        }`}>
          {m.status}
        </span>
      </div>
    </div>
  );
}