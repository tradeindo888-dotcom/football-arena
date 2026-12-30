import { NextRequest, NextResponse } from 'next/server';

// Cache in-memory sederhana untuk mengurangi request ke TheSportsDB
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 1000 * 60 * 60; // 1 jam

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q');

  // Jika query kosong atau kurang dari 3 karakter, jangan panggil API
  if (!query || query.trim().length < 3) {
    return NextResponse.json({ teams: [] });
  }

  const cacheKey = query.toLowerCase().trim();
  
  // Cek cache
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return NextResponse.json({ teams: cached.data });
  }

  try {
    // Panggil TheSportsDB (API key publik '3')
    const res = await fetch(
      `https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=${encodeURIComponent(query)}`,
      { next: { revalidate: 3600 } } // Next.js fetch cache
    );

    if (!res.ok) throw new Error('Failed to fetch from TheSportsDB');

    const data = await res.json();
    const teams = (data.teams || []).filter(
      (team: any) => team.strSport === 'Soccer'
    );

    // Simpan ke cache
    cache.set(cacheKey, { data: teams, timestamp: Date.now() });

    return NextResponse.json({ teams });
  } catch (error) {
    console.error('Club search error:', error);
    return NextResponse.json({ error: 'Gagal mencari klub' }, { status: 500 });
  }
}   