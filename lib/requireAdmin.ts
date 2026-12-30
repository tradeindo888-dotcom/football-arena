import { cookies } from 'next/headers';
import { pool } from '@/lib/db';

// true hanya jika yang login adalah akun dengan email ADMIN_EMAIL
export async function isAdmin() {
  const sid = cookies().get('fa_auth')?.value;
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!sid || !adminEmail) return false;

  const res = await pool.query(
    `SELECT 1 FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id = $1 AND s.expires_at > NOW() AND u.email = $2`,
    [sid, adminEmail]
  );
  return res.rows.length > 0;
}
