import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { pool } from '@/lib/db';

export function isAdminEmail(email?: string | null) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim();
  return !!adminEmail && email === adminEmail;
}

// true hanya jika yang login adalah akun dengan email ADMIN_EMAIL
export async function isAdmin() {
  const sid = cookies().get('fa_auth')?.value;
  if (!sid) return false;

  try {
    const res = await pool.query(
      `SELECT u.email FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.id = $1 AND s.expires_at > NOW()`,
      [sid]
    );
    return isAdminEmail(res.rows[0]?.email);
  } catch {
    return false;
  }
}

// Dipakai di halaman admin: selain admin dialihkan ke halaman login
export async function requireAdminPage() {
  if (!(await isAdmin())) redirect('/login');
}
