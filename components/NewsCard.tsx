import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

type Props = {
  slug: string;
  title: string;
  excerpt?: string | null;
  cover?: string | null;
  category?: string | null;
  date?: string | null;
};

export default function NewsCard({ slug, title, excerpt, cover, category, date }: Props) {
  return (
    <Link 
      href={`/news/${slug}`} 
      className="group relative flex h-[420px] w-full flex-col overflow-hidden rounded-2xl border border-white/5 bg-pitch-900/50 transition-all duration-300 ease-out hover:-translate-y-3 hover:border-gold-500/60 hover:shadow-[0_0_40px_rgba(250,204,21,0.6)] hover:z-10"
    >
      <div className="relative h-48 w-full shrink-0 overflow-hidden">
        {cover ? (
          <img src={cover} alt={title} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-pitch-800 text-sm text-gray-500">No Image</div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-pitch-950 to-transparent opacity-80" />
        
        {category && (
          <span className="absolute left-4 top-4 rounded-md bg-black/60 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gold-400 backdrop-blur-md border border-white/10">
            {category}
          </span>
        )}
      </div>
      
      <div className="relative flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 text-lg font-bold leading-tight text-white transition-colors group-hover:text-gold-400">
          {title}
        </h3>
        {excerpt && <p className="mt-2 line-clamp-3 text-sm text-gray-400">{excerpt}</p>}
        
        <div className="mt-auto flex items-center justify-between pt-4 border-t border-white/5">
          <p className="text-xs font-medium text-gray-500">{date}</p>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-gold-400 transition-colors group-hover:bg-gold-500 group-hover:text-black">
            <ArrowRight size={16} />
          </span>
        </div>
      </div>
    </Link>
  );
}