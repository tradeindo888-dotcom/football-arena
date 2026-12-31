import type { MetadataRoute } from 'next';
import { pool } from '@/lib/db';
import { siteUrl } from '@/lib/share';

export const dynamic = 'force-dynamic';

// Daftar halaman untuk Google, otomatis bertambah saat ada berita, voting, atau debat baru
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages: MetadataRoute.Sitemap = ['', '/news', '/voting', '/debate', '/prediction'].map((p) => ({
    url: `${base}${p}`,
  }));

  const sources = [
    ['news', 'SELECT slug, created_at FROM articles WHERE is_published IS NOT FALSE ORDER BY created_at DESC'],
    ['voting', 'SELECT slug, created_at FROM polls WHERE is_active = true ORDER BY created_at DESC'],
    ['debate', 'SELECT slug, created_at FROM debates WHERE is_active = true ORDER BY created_at DESC'],
  ];

  for (const [path, sql] of sources) {
    try {
      const res = await pool.query(sql);
      for (const row of res.rows) {
        pages.push({
          url: `${base}/${path}/${encodeURIComponent(row.slug)}`,
          lastModified: row.created_at ?? undefined,
        });
      }
    } catch (e) {
      console.error(`sitemap ${path}:`, e);
    }
  }

  return pages;
}
