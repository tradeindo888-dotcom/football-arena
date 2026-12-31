import type { Metadata } from 'next';

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://football-arena-kjeh.onrender.com').trim().replace(/[/.]+$/, '');
}

// Cuplikan pendek untuk pratinjau tautan (bukan isi lengkap)
export function teaser(text: string | null | undefined, max = 140) {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max).replace(/\s+\S*$/, '')}… Baca selengkapnya di Football Arena.`;
}

export function shareMetadata(type: 'news' | 'voting' | 'debate', slug: string, title: string, description: string): Metadata {
  const url = `${siteUrl()}/${type}/${slug}`;
  const image = `${siteUrl()}/og/${type}/${slug}`;
  return {
    title: `${title} — Football Arena`,
    description,
    openGraph: { title, description, url, siteName: 'Football Arena', type: 'article', images: [{ url: image }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export function pollTeaser(labels: string[]) {
  const list = labels.filter(Boolean).slice(0, 4).join(', ');
  return `${list ? `Pilihan: ${list}. ` : ''}Siapa pilihanmu? Ikut voting di Football Arena.`;
}
