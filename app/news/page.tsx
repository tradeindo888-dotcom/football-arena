import NewsCard from '@/components/NewsCard';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

async function getNews() {
  try {
    const res = await fetch(`http://localhost:${process.env.PORT || 3000}/api/news`, { cache: 'no-store' });
    if (!res.ok) return [];
    return res.json();
  } catch { return []; }
}

export default async function NewsPage() {
  const articles = await getNews();

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="section-title">Football News</h1>
      <div className="grid gap-6 md:grid-cols-3">
        {articles.map((a: any) => (
          <NewsCard 
            key={a.id} 
            slug={a.slug} 
            title={a.title} 
            excerpt={a.excerpt} 
            cover={a.cover_image} 
            category={a.category} 
            date={formatDate(a.created_at)} 
          />
        ))}
      </div>
      {articles.length === 0 && <p className="text-gray-400">Belum ada berita.</p>}
    </div>
  );
}