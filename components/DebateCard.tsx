import Link from 'next/link';
import { Swords } from 'lucide-react';

type Side = { id: string | number; side_label: string; photo_url?: string; vote_count?: number };
type Props = {
  slug: string;
  topic: string;
  description?: string | null;
  sides: Side[];
};

export default function DebateCard({ slug, topic, description, sides }: Props) {
  const leftSide = sides[0];
  const rightSide = sides[1];

  const leftVotes = leftSide?.vote_count || 0;
  const rightVotes = rightSide?.vote_count || 0;
  const totalVotes = leftVotes + rightVotes;
  
  const leftPct = totalVotes > 0 ? Math.round((leftVotes / totalVotes) * 100) : 0;
  const rightPct = totalVotes > 0 ? Math.round((rightVotes / totalVotes) * 100) : 0;

  return (
    <Link 
      href={`/debate/${slug}`} 
      className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/5 bg-gradient-to-b from-pitch-900 to-pitch-950 p-6 transition-all duration-300 ease-out hover:-translate-y-4 hover:border-gold-500/60 hover:shadow-[0_0_50px_rgba(250,204,21,0.6)] z-10 hover:z-20"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-gold-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      
      <div className="relative z-10 flex flex-col h-full">
        <div className="text-center mb-6">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-gold-500/20 bg-gold-500/10 px-3 py-1">
            <Swords size={14} className="text-gold-400" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-gold-400">Live Debate</span>
          </div>
          <h3 className="text-xl font-black text-white group-hover:text-gold-400 transition-colors line-clamp-2">
            {topic}
          </h3>
          {description && <p className="mt-2 text-xs text-gray-400 line-clamp-2">{description}</p>}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2">
          
          {/* Sisi Kiri */}
          <div className="flex flex-col items-center flex-1 w-1/3">
            {/* FOTO PROFIL / INISIAL DENGAN EFEK GLOW */}
            <div className="relative w-20 h-20 md:w-24 md:h-24 rounded-full border-2 border-white/10 group-hover:border-gold-400 transition-all duration-500 overflow-hidden bg-pitch-800 shadow-xl z-10 group-hover:scale-110 group-hover:shadow-[0_0_30px_rgba(250,204,21,0.8)]">
              {leftSide?.photo_url ? (
                <img src={leftSide.photo_url} alt={leftSide.side_label} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-pitch-800 to-pitch-950 border border-gold-500/20 group-hover:border-gold-400 transition-colors">
                  <span className="text-3xl font-black text-gold-500/70 group-hover:text-gold-400 transition-colors">
                    {leftSide?.side_label?.charAt(0).toUpperCase() || 'A'}
                  </span>
                </div>
              )}
            </div>
            <span className="mt-3 text-sm font-bold text-gray-300 text-center line-clamp-1 group-hover:text-white transition-colors">{leftSide?.side_label}</span>
            <div className="mt-1 flex flex-col items-center">
              <span className="text-lg font-black text-gold-400">{leftPct}%</span>
              <span className="text-[10px] text-gray-500 font-bold">{leftVotes} suara</span>
            </div>
          </div>

          {/* Tengah: VS */}
          <div className="flex flex-col items-center justify-center shrink-0 w-8">
            <div className="h-10 w-10 rounded-full bg-gold-500 text-pitch-950 flex items-center justify-center font-black text-sm italic shadow-[0_0_15px_rgba(234,179,8,0.5)] z-20 group-hover:scale-110 transition-transform group-hover:shadow-[0_0_25px_rgba(234,179,8,0.8)]">
              VS
            </div>
            <div className="text-[10px] text-gray-500 font-bold mt-2">{totalVotes} vote</div>
          </div>

          {/* Sisi Kanan */}
          <div className="flex flex-col items-center flex-1 w-1/3">
            {/* FOTO PROFIL / INISIAL DENGAN EFEK GLOW */}
            <div className="relative w-20 h-20 md:w-24 md:h-24 rounded-full border-2 border-white/10 group-hover:border-gold-400 transition-all duration-500 overflow-hidden bg-pitch-800 shadow-xl z-10 group-hover:scale-110 group-hover:shadow-[0_0_30px_rgba(250,204,21,0.8)]">
              {rightSide?.photo_url ? (
                <img src={rightSide.photo_url} alt={rightSide.side_label} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-pitch-800 to-pitch-950 border border-gold-500/20 group-hover:border-gold-400 transition-colors">
                  <span className="text-3xl font-black text-gold-500/70 group-hover:text-gold-400 transition-colors">
                    {rightSide?.side_label?.charAt(0).toUpperCase() || 'B'}
                  </span>
                </div>
              )}
            </div>
            <span className="mt-3 text-sm font-bold text-gray-300 text-center line-clamp-1 group-hover:text-white transition-colors">{rightSide?.side_label}</span>
            <div className="mt-1 flex flex-col items-center">
              <span className="text-lg font-black text-gold-400">{rightPct}%</span>
              <span className="text-[10px] text-gray-500 font-bold">{rightVotes} suara</span>
            </div>
          </div>

        </div>
      </div>
    </Link>
  );
}