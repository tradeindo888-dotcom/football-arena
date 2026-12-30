import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { isAdmin } from '@/lib/requireAdmin';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const supabase = createAdminClient();

  try {
    // 1. Cek & Buat Kategori (Jika belum ada)
    const categories = [
      { slug: 'transfer-center', name: 'Transfer Center' },
      { slug: 'analysis-predictions', name: 'Analysis & Predictions' }
    ];
    
    for (const cat of categories) {
      await supabase.from('categories').upsert(cat, { onConflict: 'slug' });
    }

    // Ambil ID Kategori
    const { data: catData } = await supabase.from('categories').select('id, slug');
    const transferId = catData?.find((c: { slug: string }) => c.slug === 'transfer-center')?.id;
    const analysisId = catData?.find((c: { slug: string }) => c.slug === 'analysis-predictions')?.id;

    // 2. Masukkan Berita (Hapus data lama dengan slug yang sama agar tidak duplikat)
    await supabase.from('articles').delete().in('slug', ['manchester-united-cari-striker-1', 'el-clasico-preview']);
    
    await supabase.from('articles').insert([
      {
        slug: 'manchester-united-cari-striker-1',
        title: 'Manchester United Mencari Striker Baru',
        excerpt: 'Man United dikabarkan sedang membidik striker top Eropa untuk bursa transfer musim panas ini.',
        content: 'Manchester United dilaporkan tengah mempertimbangkan beberapa nama striker...',
        cover_image: 'https://images.unsplash.com/photo-1518091043644-c1d4457512c6?q=80&w=1631&auto=format&fit=crop',
        category_id: transferId,
        is_published: true,
        is_featured: true
      },
      {
        slug: 'el-clasico-preview',
        title: 'Real Madrid vs Barcelona: El Clasico',
        excerpt: 'Preview pertandingan paling ditunggu akhir pekan ini.',
        content: 'El Clasico selalu menyajikan drama...',
        cover_image: 'https://images.unsplash.com/photo-1574629810360-7efbb6e6d2f8?q=80&w=2070&auto=format&fit=crop',
        category_id: analysisId,
        is_published: true,
        is_featured: false
      }
    ]);

    // 3. Masukkan Voting
    await supabase.from('polls').delete().eq('slug', 'striker-terbaik-dunia');
    const { data: poll } = await supabase.from('polls').insert({
      slug: 'striker-terbaik-dunia',
      question: 'Siapa striker terbaik dunia saat ini?',
      is_active: true
    }).select('id').single();

    if (poll) {
      await supabase.from('poll_options').insert([
        { poll_id: poll.id, label: 'Erling Haaland', position: 0 },
        { poll_id: poll.id, label: 'Kylian Mbappe', position: 1 },
        { poll_id: poll.id, label: 'Harry Kane', position: 2 }
      ]);
    }

    // 4. Masukkan Debat
    await supabase.from('debates').delete().eq('slug', 'messi-vs-ronaldo');
    const { data: debate } = await supabase.from('debates').insert({
      slug: 'messi-vs-ronaldo',
      topic: 'Messi vs Ronaldo: Siapa GOAT?',
      description: 'Debat abadi antara dua legenda sepak bola modern.',
      is_active: true
    }).select('id').single();

    if (debate) {
      await supabase.from('debate_options').insert([
        { debate_id: debate.id, side_label: 'Messi', position: 0 },
        { debate_id: debate.id, side_label: 'Ronaldo', position: 1 }
      ]);
    }

    // 5. Masukkan Supporter
    await supabase.from('supporter_messages').delete().in('display_name', ['Andi', 'Budi']);
    await supabase.from('supporter_messages').insert([
      { display_name: 'Andi', message: 'Terus berkembang Football Arena!', status: 'approved', is_featured_home: true },
      { display_name: 'Budi', message: 'Semangat untuk komunitas sepak bola Indonesia!', status: 'approved', is_featured_home: true }
    ]);

    return NextResponse.json({ success: true, message: 'Data dummy berhasil dimasukkan ke database!' });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}