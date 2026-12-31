import Link from 'next/link';
import { getEventsByDate, getLeagueName, getLeagueCountry } from '@/lib/bzzoiro';
import DateFilter from '@/components/DateFilter';
import ApiImage from '@/components/ApiImage';
import { Activity, ChevronDown, Clock, CalendarOff } from 'lucide-react';
import { Suspense } from 'react';

export const dynamic = 'force-dynamic';

export default async function PredictionPage({
  searchParams
}: {
  searchParams: { date?: string; league?: string }
}) {
  const todayWIB = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  const selectedDate = searchParams.date || todayWIB;
  const rawEvents = await getEventsByDate(selectedDate);

  // Kelompokkan pertandingan per liga
  const leagueMap = new Map<string, {
    id: string;
    name: string;
    country: string;
    events: typeof rawEvents;
  }>();

  rawEvents.forEach((event) => {
    const key = event.league_id.toString();
    if (!leagueMap.has(key)) {
      leagueMap.set(key, {
        id: key,
        name: getLeagueName(event.league_id, event.league_name),
        country: getLeagueCountry(event.league_id) || '',
        events: [],
      });
    }
    leagueMap.get(key)!.events.push(event);
  });

  const leagueGroups = Array.from(leagueMap.values()).sort((a, b) => {
    if (a.country !== b.country) return a.country.localeCompare(b.country);
    return a.name.localeCompare(b.name);
  });

  const selectedLeague = searchParams.league || 'all';
  const filteredGroups = selectedLeague === 'all'
    ? leagueGroups
    : leagueGroups.filter(g => g.id === selectedLeague);

  const totalMatches = filteredGroups.reduce((sum, g) => sum + g.events.length, 0);

  const formattedDate = new Date(selectedDate).toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) + ' WIB';
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-black text-white tracking-tight mb-2">
          Prediction <span className="text-gold-500">Arena</span>
        </h1>
        <p className="text-gray-400 text-lg">Analisis taktik, susunan pemain, dan prediksi skor dari model canggih BSD.</p>
      </div>

      <Suspense fallback={<div className="h-14 mb-10 animate-pulse bg-pitch-900 rounded-xl max-w-xs mx-auto" />}>
        <DateFilter defaultDate={selectedDate} />
      </Suspense>

      <div className="flex items-center justify-between mb-6 border-b border-white/10 pb-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Activity size={20} className="text-gold-500" />
          Jadwal: <span className="text-gray-400 font-normal">{formattedDate}</span>
        </h2>
        <span className="text-sm font-bold text-gold-400 bg-gold-500/10 px-3 py-1 rounded-full border border-gold-500/20">
          {totalMatches} Pertandingan · {filteredGroups.length} Liga
        </span>
      </div>

      {filteredGroups.length === 0 ? (
        <div className="card text-center py-20 border-dashed border-white/10">
          <CalendarOff size={48} className="mx-auto text-gray-600 mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">Tidak Ada Pertandingan</h3>
          <p className="text-gray-400">Belum ada jadwal pada kriteria filter ini.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredGroups.map((group, groupIndex) => {
            const shouldOpen = selectedLeague !== 'all'
              ? group.id === selectedLeague
              : groupIndex === 0;

            return (
              <details
                key={group.id}
                open={shouldOpen}
                className="group rounded-2xl border border-white/10 bg-gradient-to-br from-pitch-800 to-pitch-950 overflow-hidden transition-all hover:border-gold-500/40 open:border-gold-500/50 open:shadow-[0_0_30px_rgba(250,204,21,0.15)]"
              >
                {/* Combobox liga: klik untuk buka/tutup semua pertandingan liga ini */}
                <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer select-none flex items-center justify-between gap-4 px-5 py-4 hover:bg-white/5 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-pitch-950 border border-gold-500/30 flex items-center justify-center text-gold-400 shrink-0">
                      <Activity size={18} />
                    </div>
                    <div className="min-w-0 text-left">
                      <p className="font-black text-white text-base md:text-lg truncate">
                        {group.name}
                        {group.country && (
                          <span className="ml-2 text-xs font-normal text-gray-400">• {group.country}</span>
                        )}
                      </p>
                      <p className="text-xs text-gray-400">
                        {group.events.length} pertandingan
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-gold-400">
                    <span className="hidden md:inline text-xs font-bold">
                      Lihat Pertandingan
                    </span>
                    <ChevronDown
                      size={18}
                      className="transition-transform duration-200 group-open:rotate-180"
                    />
                  </div>
                </summary>

                {/* Isi: semua pertandingan liga ini */}
                <div className="border-t border-white/10 p-4 grid gap-4 md:grid-cols-2">
                  {group.events.map((event) => {
                    const leagueName = getLeagueName(event.league_id, event.league_name);
                    const leagueCountry = getLeagueCountry(event.league_id);
                    return (
                      <Link
                        key={event.id}
                        href={`/prediction/${event.id}`}
                        className="group/card relative flex flex-col overflow-hidden rounded-2xl border border-white/5 bg-gradient-to-br from-pitch-800 to-pitch-950 p-5 transition-all duration-300 ease-out hover:-translate-y-2 hover:border-gold-500/60 hover:shadow-[0_0_40px_rgba(250,204,21,0.4)]"
                      >
                        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-gold-500/5 via-transparent to-transparent opacity-0 group-hover/card:opacity-100 transition-opacity duration-500" />
                        <div className="relative z-10 flex flex-col h-full">
                          <div className="flex items-center justify-between text-xs font-bold mb-3">
                            <span className="flex items-center gap-1.5 text-gold-400">
                              <Activity size={14} />
                              <span>{leagueName}</span>
                              {leagueCountry && <span className="text-gray-500 font-normal">• {leagueCountry}</span>}
                            </span>
                            <span className="flex items-center gap-1.5 bg-pitch-900 px-2 py-1 rounded-md border border-white/5 text-gray-400">
                              <Clock size={14} /> {formatTime(event.event_date)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between my-4">
                            <div className="flex-1 min-w-0 text-center">
                              <ApiImage kind="team" id={event.home_team_id} alt="" className="mx-auto mb-2 h-12 w-12 object-contain" />
                              <p className="font-black text-white text-lg truncate">{event.home_team}</p>
                            </div>
                            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-pitch-950 border border-white/10 text-gold-400 font-black text-sm mx-2 shadow-inner group-hover/card:border-gold-500/50 group-hover/card:shadow-[0_0_15px_rgba(234,179,8,0.3)] transition-all">
                              VS
                            </div>
                            <div className="flex-1 min-w-0 text-center">
                              <ApiImage kind="team" id={event.away_team_id} alt="" className="mx-auto mb-2 h-12 w-12 object-contain" />
                              <p className="font-black text-white text-lg truncate">{event.away_team}</p>
                            </div>
                          </div>
                          <div className="mt-auto flex items-center justify-between pt-4 border-t border-white/10">
                            <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold border ${
                              event.status === 'upcoming' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-gray-500/10 text-gray-400 border-gray-500/20'
                            }`}>
                              {event.status === 'upcoming' ? 'Akan Datang' : event.status}
                            </span>
                            <span className="flex items-center gap-1 text-sm font-bold text-gold-400 group-hover/card:text-white transition-colors">
                              Lihat Analisis
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </details>
            );
          })}
        </div>
      )}
    </div>
  );
}