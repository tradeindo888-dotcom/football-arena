import type { Metadata } from 'next';
import { cache } from 'react';
import MatchAnalysisClient from '@/components/MatchAnalysisClient';
import ShareButtons from '@/components/ShareButtons';
import { goalTeaser, matchSummary } from '@/lib/match';
import { siteUrl } from '@/lib/share';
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

// Dipakai judul pratinjau dan halaman, cukup sekali ambil data
const loadEvent = cache((id: string) => getEventDetail(id));
const loadIncidents = cache((id: string) => getEventIncidents(id));

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const event = await loadEvent(params.id);
  if (!event) return {};
  const { title, description, version } = matchSummary(event);
  const teaserText = goalTeaser(await loadIncidents(params.id)) + description;
  const url = `${siteUrl()}/prediction/${params.id}`;
  const image = `${siteUrl()}/og/match/${params.id}?v=${version}`;
  return {
    title: `${title} — Football Arena`,
    description: teaserText,
    openGraph: { title, description: teaserText, url, siteName: 'Football Arena', type: 'article', images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', title, description: teaserText, images: [image] },
  };
}

export default async function Page({ params }: { params: { id: string } }) {
  const event = await loadEvent(params.id);
  const [rawStats, rawPlayerStats, lineups, incidents, standings] = await Promise.all([
    getEventStats(params.id),
    getEventPlayerStats(params.id),
    getEventLineups(params.id),
    loadIncidents(params.id),
    getEventStandings(params.id, event),
  ]);

  // Dipanggil setelah yang lain agar permintaan ke API tidak menumpuk
  const info = await getEventMatchInfo(params.id);

  const stats = enrichMatchStats(rawStats, rawPlayerStats, incidents, lineups, event);
  const playerStats = enrichPlayerStats(rawPlayerStats, lineups, incidents, event);
  return (
    <>
      {event && (
        <div className="mb-4">
          <ShareButtons path={`/prediction/${params.id}`} title={matchSummary(event).title}
            text={goalTeaser(incidents) + matchSummary(event).description}
          />
        </div>
      )}
    <MatchAnalysisClient
      event={event}
      stats={stats}
      playerStats={playerStats}
      lineups={lineups}
      incidents={incidents}
      standings={standings}
      info={info}
    />
    </>
  );
}
