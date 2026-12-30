// lib/data/mock.ts

export const mockArticles = [
  {
    id: '1',
    slug: 'manchester-united-cari-striker',
    title: 'Manchester United Mencari Striker Baru',
    excerpt: 'Man United dikabarkan sedang membidik striker top Eropa untuk bursa transfer musim panas ini.',
    cover: 'https://images.unsplash.com/photo-1518091043644-c1d4457512c6?q=80&w=1631&auto=format&fit=crop',
    category: 'Transfer Center',
    date: '09 Nov 2026'
  },
  {
    id: '2',
    slug: 'el-clasico-preview',
    title: 'Real Madrid vs Barcelona: El Clasico',
    excerpt: 'Preview pertandingan paling ditunggu akhir pekan ini. Siapa yang akan keluar sebagai pemenang?',
    cover: 'https://images.unsplash.com/photo-1574629810360-7efbb6e6d2f8?q=80&w=2070&auto=format&fit=crop',
    category: 'Analysis',
    date: '08 Nov 2026'
  },
  {
    id: '3',
    slug: 'timnas-indonesia',
    title: 'Persiapan Timnas Indonesia Menuju Piala Asia',
    excerpt: 'Pelatih sedang melakukan pemusatan latihan intensif untuk persiapan turnamen mendatang.',
    cover: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=2070&auto=format&fit=crop',
    category: 'Club News',
    date: '07 Nov 2026'
  }
];

export const mockPolls = [
  {
    id: 'p1',
    question: 'Siapa striker terbaik dunia saat ini?',
    options: [
      { id: 'o1', label: 'Erling Haaland' },
      { id: 'o2', label: 'Kylian Mbappe' },
      { id: 'o3', label: 'Harry Kane' }
    ],
    votes: { o1: 150, o2: 200, o3: 50 } 
  },
  {
    id: 'p2',
    question: 'Klub mana yang paling kuat di Eropa saat ini?',
    options: [
      { id: 'o4', label: 'Real Madrid' },
      { id: 'o5', label: 'Manchester City' },
      { id: 'o6', label: 'Bayern Munich' }
    ],
    votes: { o4: 300, o5: 250, o6: 100 }
  }
];

export const mockDebates = [
  {
    id: 'd1',
    slug: 'messi-vs-ronaldo',
    topic: 'Messi vs Ronaldo: Siapa GOAT?',
    description: 'Debat abadi antara dua legenda sepak bola modern yang tak pernah ada habisnya.',
    sides: [{ id: 's1', side_label: 'Messi' }, { id: 's2', side_label: 'Ronaldo' }]
  },
  {
    id: 'd2',
    slug: 'var-merusak-sepakbola',
    topic: 'Apakah VAR Merusak Sepak Bola?',
    description: 'Teknologi garis gawang memang membantu, tapi bagaimana dengan kontroversi VAR?',
    sides: [{ id: 's3', side_label: 'Ya, merusak' }, { id: 's4', side_label: 'Tidak, membantu' }]
  }
];

export const mockMatches = [
  {
    id: 1,
    homeTeam: 'Manchester United',
    awayTeam: 'Chelsea',
    homeScore: 2,
    awayScore: 1,
    status: 'LIVE',
    kickoff: new Date().toISOString(),
    league: 'Premier League'
  },
  {
    id: 2,
    homeTeam: 'Real Madrid',
    awayTeam: 'Barcelona',
    homeScore: null,
    awayScore: null,
    status: 'SCHEDULED',
    kickoff: new Date(Date.now() + 86400000).toISOString(),
    league: 'La Liga'
  },
  {
    id: 3,
    homeTeam: 'Persija Jakarta',
    awayTeam: 'Persib Bandung',
    homeScore: 0,
    awayScore: 0,
    status: 'FINISHED',
    kickoff: new Date(Date.now() - 86400000).toISOString(),
    league: 'Liga 1 Indonesia'
  }
];

export const mockSupporters = [
  { id: '1', display_name: 'Andi', message: 'Terus berkembang Football Arena! Situsnya keren banget.' },
  { id: '2', display_name: 'Budi', message: 'Semangat untuk komunitas sepak bola Indonesia!' },
  { id: '3', display_name: 'Anonymous', message: 'Support Football Arena! Keren desainnya.' }
];