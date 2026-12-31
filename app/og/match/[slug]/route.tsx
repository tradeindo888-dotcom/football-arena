import { ImageResponse } from 'next/og';
import { getEventDetail } from '@/lib/bzzoiro';
import { matchSummary } from '@/lib/match';

export const dynamic = 'force-dynamic';

// Gambar pratinjau berisi skor untuk Facebook, WhatsApp, dll.
export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const event = /^\d+$/.test(params.slug) ? await getEventDetail(params.slug) : null;
  if (!event) return new Response('Not found', { status: 404 });
  const m = matchSummary(event);

  const team = { display: 'flex', width: 390, justifyContent: 'center', textAlign: 'center' as const, fontSize: 52 };

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#07150f', color: '#ffffff' }}>
        <div style={{ display: 'flex', fontSize: 40, color: '#facc15' }}>FOOTBALL ARENA</div>
        <div style={{ display: 'flex', fontSize: 30, color: '#9ca3af', marginTop: 20 }}>{m.label}</div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 40, marginBottom: 40 }}>
          <div style={team}>{m.home}</div>
          <div style={{ display: 'flex', justifyContent: 'center', width: 340, fontSize: 110, color: '#facc15' }}>{m.score}</div>
          <div style={team}>{m.away}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 30, color: '#9ca3af' }}>{m.kickoff}</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=300' } }
  );
}
