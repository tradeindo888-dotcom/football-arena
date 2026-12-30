'use client';
import { useRef, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import NewsCard from './NewsCard';
import { formatDate } from '@/lib/utils';

export default function NewsCarousel({ articles }: { articles: any[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // Duplikasi data 3 kali untuk menciptakan efek putaran tanpa batas
  const displayArticles = articles && articles.length > 0 ? [...articles, ...articles, ...articles] : [];

  useEffect(() => {
    if (!scrollRef.current || isHovered || isPaused || displayArticles.length === 0) return;

    let animationFrameId: number;
    let lastTime = performance.now();
    const speed = 40; // Kecepatan putaran (pixel per detik)

    const scrollLoop = (time: number) => {
      if (scrollRef.current) {
        const delta = (time - lastTime) / 1000;
        lastTime = time;
        
        const current = scrollRef.current;
        current.scrollLeft += speed * delta;

        // Menghitung lebar 1 set berita (karena diduplikasi 3 kali)
        const oneSetWidth = current.scrollWidth / 3;
        
        // Jika sudah melewati batas 1 set, potong dan kembalikan secara instan
        // (Karena isinya sama persis, mata pengunjung tidak akan menyadari lompatannya)
        if (current.scrollLeft >= oneSetWidth) {
          current.scrollLeft -= oneSetWidth;
        }
      }
      animationFrameId = requestAnimationFrame(scrollLoop);
    };
    
    animationFrameId = requestAnimationFrame(scrollLoop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isHovered, isPaused, displayArticles.length]);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      setIsPaused(true); // Pause animasi otomatis saat tombol diklik
      const { current } = scrollRef;
      const scrollAmount = 374; // Lebar kartu (350px) + Gap (24px)
      
      current.scrollBy({ 
        left: direction === 'left' ? -scrollAmount : scrollAmount, 
        behavior: 'smooth' 
      });
      
      // Lanjutkan putaran otomatis setelah 800ms
      setTimeout(() => setIsPaused(false), 800);
    }
  };

  if (!articles || articles.length === 0) {
    return (
      <div className="card text-center py-12 border-dashed border-white/10">
        <p className="text-gray-400">Belum ada berita terbaru saat ini.</p>
      </div>
    );
  }

  return (
    <div 
      className="relative group/carousel overflow-hidden"
      onMouseEnter={() => setIsHovered(true)} // Berhenti saat mouse diarahkan (agar bisa dibaca)
      onMouseLeave={() => setIsHovered(false)} // Lanjut saat mouse dijauhkan
    >
      {/* Tombol Panah Kiri */}
      <button
        onClick={() => scroll('left')}
        className="absolute left-0 top-0 bottom-0 z-30 w-16 flex items-center justify-center bg-gradient-to-r from-pitch-950/90 to-transparent opacity-0 group-hover/carousel:opacity-100 transition-opacity duration-300 text-white hover:text-gold-400"
        aria-label="Previous"
      >
        <ChevronLeft size={48} />
      </button>

      {/* Wadah Berita (Tanpa efek snap agar putaran mulus) */}
      <div
        ref={scrollRef}
        className="flex items-center gap-6 overflow-x-auto scrollbar-hide py-8 px-1"
      >
        {displayArticles.map((a, index) => (
          <div key={`${a.id}-${index}`} className="w-[85vw] md:w-[350px] shrink-0">
            <NewsCard
              slug={a.slug}
              title={a.title}
              excerpt={a.excerpt}
              cover={a.cover_image}
              category={a.category}
              date={formatDate(a.created_at)}
            />
          </div>
        ))}
      </div>

      {/* Tombol Panah Kanan */}
      <button
        onClick={() => scroll('right')}
        className="absolute right-0 top-0 bottom-0 z-30 w-16 flex items-center justify-center bg-gradient-to-l from-pitch-950/90 to-transparent opacity-0 group-hover/carousel:opacity-100 transition-opacity duration-300 text-white hover:text-gold-400"
        aria-label="Next"
      >
        <ChevronRight size={48} />
      </button>
    </div>
  );
}