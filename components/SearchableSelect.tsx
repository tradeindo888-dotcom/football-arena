'use client';
import { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';

type Team = {
  idTeam: string;
  strTeam: string;
  strTeamBadge: string;
};

type Props = {
  value: string;
  onChange: (team: Team | null) => void;
  placeholder?: string;
};

export default function SearchableSelect({ value, onChange, placeholder = 'Cari klub...' }: Props) {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<Team[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Debounce pencarian
  useEffect(() => {
    if (query.trim().length < 3) {
      setResults([]);
      return;
    }

    setLoading(true);
    const timer = setTimeout(() => {
      fetch(`/api/clubs/search?q=${encodeURIComponent(query)}`)
        .then(res => res.json())
        .then(data => {
          setResults(data.teams || []);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }, 500); // Jeda 500ms setelah user berhenti mengetik

    return () => clearTimeout(timer);
  }, [query]);

  // Tutup dropdown jika klik di luar
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (team: Team) => {
    setQuery(team.strTeam);
    setIsOpen(false);
    onChange(team);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    onChange(null);
  };

  return (
    <div className="relative" ref={wrapperRef}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
        <input
          type="text"
          className="w-full rounded-xl border border-pitch-700 bg-pitch-950 p-3 pl-10 pr-10 text-sm text-white focus:border-gold-500 outline-none"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
        />
        {query && (
          <button
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {isOpen && (query.trim().length >= 3 || loading) && (
        <div className="absolute z-50 mt-1 w-full max-h-60 overflow-y-auto rounded-xl border border-pitch-700 bg-pitch-900 shadow-2xl">
          {loading ? (
            <div className="p-4 text-center text-sm text-gray-400">Mencari...</div>
          ) : results.length > 0 ? (
            <ul>
              {results.map((team) => (
                <li
                  key={team.idTeam}
                  onClick={() => handleSelect(team)}
                  className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-pitch-800 transition-colors"
                >
                  {team.strTeamBadge && (
                    <img
                      src={team.strTeamBadge}
                      alt={team.strTeam}
                      className="h-6 w-6 object-contain"
                    />
                  )}
                  <span className="text-sm text-white">{team.strTeam}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4 text-center text-sm text-gray-400">
              Klub tidak ditemukan. Coba kata kunci lain.
            </div>
          )}
        </div>
      )}
    </div>
  );
}