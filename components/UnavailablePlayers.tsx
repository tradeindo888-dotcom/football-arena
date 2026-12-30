import { BsdLineup } from '@/lib/bzzoiro';
import { AlertTriangle, ShieldAlert, UserX } from 'lucide-react';

export default function UnavailablePlayers({ 
  lineups, 
  homeTeamName, 
  awayTeamName 
}: { 
  lineups: BsdLineup | null; 
  homeTeamName: string; 
  awayTeamName: string;
}) {
  const home = lineups?.unavailable_players?.home || [];
  const away = lineups?.unavailable_players?.away || [];

  if (home.length === 0 && away.length === 0) return null;

  const renderList = (players: any[], teamName: string) => (
    <div>
      <p className="text-sm font-bold text-gray-400 mb-2">{teamName}</p>
      {players.length === 0 ? (
        <p className="text-xs text-gray-600 italic bg-pitch-950 p-3 rounded border border-dashed border-white/5">
          Tidak ada pemain absen
        </p>
      ) : (
        <ul className="space-y-1.5">
          {players.map((p, idx) => (
            <li 
              key={idx} 
              className="flex items-center gap-2 text-xs text-gray-300 bg-pitch-950 p-2 rounded border border-white/5"
            >
              {p.status === 'injured' ? (
                <ShieldAlert size={14} className="text-red-400 shrink-0" />
              ) : (
                <UserX size={14} className="text-orange-400 shrink-0" />
              )}
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-white truncate">{p.name}</span>
                <span className="text-[10px] text-gray-500">
                  {p.status === 'injured' ? 'Cedera' : 'Skorsing'} • {p.reason || 'Tidak diketahui'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="card border-red-500/20">
      <h2 className="flex items-center gap-2 text-lg font-bold text-white mb-4">
        <AlertTriangle size={18} className="text-red-400" /> Pemain Absen (Cedera & Skorsing)
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {renderList(home, homeTeamName)}
        {renderList(away, awayTeamName)}
      </div>
    </div>
  );
}