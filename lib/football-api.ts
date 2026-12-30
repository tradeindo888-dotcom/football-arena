const BASE = process.env.FOOTBALL_API_BASE ?? 'https://api.football-data.org/v4';
const KEY = process.env.FOOTBALL_API_KEY ?? '';

export async function fdFetch<T = any>(path: string): Promise<T | null> {
  if (!KEY) return null;
  try {
    const r = await fetch(`${BASE}${path}`, {
      headers: { 'X-Auth-Token': KEY },
      next: { revalidate: 60 } // caching
    });
    if (!r.ok) return null;
    return (await r.json()) as T;
  } catch {
    return null;
  }
}

export async function getTodayMatches() {
  const data = await fdFetch<{ matches: any[] }>('/matches');
  return data?.matches ?? [];
}