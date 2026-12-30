import { createClient } from '@/lib/supabase/server';
import NewsCard from '@/components/NewsCard';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function TransferCenter() {
  const supabase = createClient();
  const { data: cat } = await supabase
    .from('categories').select('id').eq('slug','transfer-center').single();

  const { data: articles } = await supabase
    .from('articles')
    .select('id,slug,title,excerpt,cover_image,published_at')
    .eq('is_published', true)
    .eq('category_id', cat?.id ?? -1)
    .order('published_at', { ascending: false });

  return (
    <div>
      <h1 className="section-title">Transfer Center</h1>
      <p className="mb-6 text-sm text-gray-400">
        Rumor, transfer resmi, target, dan analisis transfer.
      </p>
      <div className="grid gap-4 md:grid-cols-3">
        {(articles ?? []).map((a: any) => (
          <NewsCard
            key={a.id}
            slug={a.slug}
            title={a.title}
            excerpt={a.excerpt}
            cover={a.cover_image}
            category="Transfer Center"
            date={formatDate(a.published_at)}
          />
        ))}
        {(!articles || articles.length === 0) && (
          <p className="text-sm text-gray-500">Belum ada berita transfer.</p>
        )}
      </div>
    </div>
  );
}