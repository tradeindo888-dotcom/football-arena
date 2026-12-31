// Ringkasan pertandingan untuk pratinjau saat dibagikan
export function matchSummary(event: any) {
  const status = String(event?.status ?? '').toLowerCase();
  const hasScore = event?.home_score != null && event?.away_score != null;
  const finished =
    status.includes('finish') || status.includes('full') ||
    ['ft', 'ended', 'complete', 'completed', 'aet', 'pen'].includes(status);
  const live =
    !finished &&
    (/live|progress|1st|2nd|half/.test(status) || ['1h', '2h', 'ht'].includes(status));

  const date = new Date(event?.event_date);
  const kickoff = Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
        timeZone: 'Asia/Jakarta',
      }) + ' WIB';

  const home = String(event?.home_team ?? 'Home');
  const away = String(event?.away_team ?? 'Away');
  const showScore = hasScore && (finished || live);
  const score = showScore ? `${event.home_score} - ${event.away_score}` : 'VS';
  const label = finished ? 'Hasil Akhir' : live ? 'Sedang Berlangsung' : 'Jadwal Pertandingan';

  return {
    home,
    away,
    score,
    label,
    kickoff,
    title: showScore ? `${home} ${score} ${away} (${label})` : `${home} vs ${away}`,
    description: `${label}${kickoff ? ` · ${kickoff}` : ''}. Lihat lineup, statistik, dan analisisnya di Football Arena.`,
    // Berubah jika skor berubah, supaya gambar lama tidak dipakai lagi
    version: encodeURIComponent(showScore ? `${event.home_score}-${event.away_score}` : 'vs'),
  };
}
