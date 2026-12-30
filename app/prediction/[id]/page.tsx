import MatchAnalysisClient from '@/components/MatchAnalysisClient';
import {
  getEventDetail,
  getEventStats,
  getEventPlayerStats,
  getEventLineups,
  getEventIncidents,
  getEventStandings,
  getEventMatchInfo,
  enrichMatchStats,
  enrichPlayerStats,
} from '@/lib/bzzoiro';

export default async function Page({ params }: { params: { id: string } }) {
  const event = await getEventDetail(params.id);
  const [rawStats, rawPlayerStats, lineups, incidents, standings] = await Promise.all([
    getEventStats(params.id),
    getEventPlayerStats(params.id),
    getEventLineups(params.id),
    getEventIncidents(params.id),
    getEventStandings(params.id, event),
  ]);

  // Dipanggil setelah yang lain agar permintaan ke API tidak menumpuk
  const info = await getEventMatchInfo(params.id);

  const stats = enrichMatchStats(rawStats, rawPlayerStats, incidents, lineups, event);
  const playerStats = enrichPlayerStats(rawPlayerStats, lineups, incidents, event);
  return (
    <MatchAnalysisClient
      event={event}
      stats={stats}
      playerStats={playerStats}
      lineups={lineups}
      incidents={incidents}
      standings={standings}
      info={info}
    />
  );
}