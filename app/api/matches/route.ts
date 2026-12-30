import { NextResponse } from 'next/server';
import { getTodayMatches } from '@/lib/football-api';

export const revalidate = 60;

export async function GET() {
  const matches = await getTodayMatches();
  return NextResponse.json({ matches });
}