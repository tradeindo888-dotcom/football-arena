import { ImageResponse } from 'next/og';
import { getEventDetail } from '@/lib/bzzoiro';
import { matchSummary } from '@/lib/match';

export const dynamic = 'force-dynamic';

// Gambar pratinjau berisi skor untuk Facebook, WhatsApp, dll.
// Logo dijadikan data URI. Jika tidak ada atau bukan PNG/JPEG, gambar dibuat tanpa logo.
async function logo(id: unknown): Promise<string | null> {
  if (id == null || id === '') return null;
  try {
    const res = await fetch(`https://sports.bzzoiro.com/img/team/${encodeURIComponent(String(id))}/?bg=transparent`, {
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    });
    const type = res.headers.get('content-type') ?? '';
    if (res.status !== 200 || !/^image\/(png|jpeg)/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
  } catch {
    return null;
  }
}

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const event = /^\d+$/.test(params.slug) ? await getEventDetail(params.slug) : null;
  if (!event) return new Response('Not found', { status: 404 });
  const m = matchSummary(event);
  const [homeLogo, awayLogo] = await Promise.all([logo(event.home_team_id), logo(event.away_team_id)]);

  const team = { display: 'flex', flexDirection: 'column' as const, alignItems: 'center' as const, width: 390, textAlign: 'center' as const, fontSize: 48 };

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#07150f', color: '#ffffff' }}>
        <div style={{ display: 'flex', fontSize: 40, color: '#facc15' }}>FOOTBALL ARENA</div>
        <div style={{ display: 'flex', fontSize: 30, color: '#9ca3af', marginTop: 20 }}>{m.label}</div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 40, marginBottom: 40 }}>
          <div style={team}>
            {homeLogo && <img src={homeLogo} width={160} height={160} style={{ objectFit: 'contain', marginBottom: 20 }} />}
            <div style={{ display: 'flex', justifyContent: 'center' }}>{m.home}</div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', width: 340, fontSize: 110, color: '#facc15' }}>{m.score}</div>
          <div style={team}>
            {awayLogo && <img src={awayLogo} width={160} height={160} style={{ objectFit: 'contain', marginBottom: 20 }} />}
            <div style={{ display: 'flex', justifyContent: 'center' }}>{m.away}</div>
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 30, color: '#9ca3af' }}>{m.kickoff}</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=300' } }
  );
}
