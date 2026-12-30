// lib/db.ts
import { Pool } from 'pg';

// Ini mencegah Next.js membuat koneksi baru terus-menerus setiap kali halaman di-refresh
const globalForPg = global as unknown as { pool: Pool };

export const pool = globalForPg.pool || new Pool({
  // Mengambil URL database dari file .env.local
  connectionString: process.env.DATABASE_URL,
});

if (process.env.NODE_ENV !== 'production') globalForPg.pool = pool;