'use client';

import { useState } from 'react';
import { ChevronDown, Plus, Minus } from 'lucide-react';
import MatchCard from '@/components/MatchCard';

export type LeagueMatchGroup = {
  league: string;
  flag: string;
  matches: any[];
};

export default function LeagueMatchList({ groups }: { groups: LeagueMatchGroup[] }) {
  const [openIds, setOpenIds] = useState<Set<string>>(() => {
    if (groups.length <= 3) return new Set(groups.map((g) => g.league));
    return new Set([groups[0].league]);
  });

  const toggle = (league: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(league)) next.delete(league);
      else next.add(league);
      return next;
    });
  };

  const allOpen = groups.length > 0 && openIds.size === groups.length;
  const toggleAll = () => {
    if (allOpen) setOpenIds(new Set());
    else setOpenIds(new Set(groups.map((g) => g.league)));
  };

  return (
    <div className="space-y-3">
      {groups.length > 1 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={toggleAll}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gold-400 hover:text-white px-3 py-1.5 rounded-lg border border-gold-500/30 bg-gold-500/5 hover:bg-gold-500/10 transition-colors"
          >
            {allOpen ? <Minus size={14} /> : <Plus size={14} />}
            {allOpen ? 'Tutup Semua' : 'Buka Semua'}
          </button>
        </div>
      )}

      {groups.map((group) => {
        const isOpen = openIds.has(group.league);
        return (
          <div
            key={group.league}
            className={`rounded-2xl border overflow-hidden shadow-lg transition-all ${
              isOpen
                ? 'border-gold-500/40 bg-gradient-to-br from-pitch-800 to-pitch-950'
                : 'border-white/5 bg-pitch-900/60'
            }`}
          >
            {/* Combobox: klik untuk buka/tutup */}
            <button
              type="button"
              onClick={() => toggle(group.league)}
              aria-expanded={isOpen}
              className="w-full flex items-center justify-between gap-3 px-5 py-4 hover:bg-pitch-800/60 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border text-lg ${
                    isOpen
                      ? 'bg-gold-500/20 border-gold-500/50'
                      : 'bg-pitch-950 border-white/10'
                  }`}
                >
                  {group.flag}
                </div>
                <div className="min-w-0 text-left">
                  <p className="text-sm md:text-base font-black text-white truncate">
                    {group.league}
                  </p>
                  <p className="text-xs text-gray-400">
                    {group.matches.length} pertandingan
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 text-gold-400">
                <span className="hidden md:inline text-xs font-bold">
                  {isOpen ? 'Tutup' : 'Lihat Pertandingan'}
                </span>
                <ChevronDown
                  size={18}
                  className={`transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>

            {/* Isi: semua pertandingan liga ini */}
            {isOpen && (
              <div className="border-t border-white/5 p-4 space-y-3">
                {group.matches.map((m) => (
                  <MatchCard key={m.id} m={m} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}