import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  // Membuat session token untuk pengunjung (agar bisa voting tanpa login)
  if (!request.cookies.get('fa_session')) {
    const token = crypto.randomUUID();
    response.cookies.set('fa_session', token, {
      httpOnly: false,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 365,
      path: '/'
    });
  }

  return response;
}