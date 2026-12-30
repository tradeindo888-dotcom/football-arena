'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

type TickerProps = {
  latestNews?: { title: string; slug: string };
  latestPoll?: { question: string };
  latestDebate?: { topic: string; slug: string };
};

export default function HeroTicker({ latestNews, latestPoll, latestDebate }: TickerProps) {
  const [index, setIndex] = useState(0);

  const tickerItems = [
    latestNews && {
      text: `Sorotan Utama: ${latestNews.title}`,
      href: `/news/${latestNews.slug}`
    },
    latestPoll && {
      text: `Voting Trending: ${latestPoll.question}`,
      href: `/voting`
    },
    latestDebate && {
      text: `Debat Panas: ${latestDebate.topic}`,
      href: `/debate/${latestDebate.slug}`
    }
  ].filter(Boolean) as { text: string; href: string }[];

  if (tickerItems.length === 0) {
    return (
      <div className="h-12 flex items-center">
        <p className="text-sm font-bold text-gold-400">Selamat datang di Football Arena.</p>
      </div>
    );
  }

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % tickerItems.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [tickerItems.length]);

  return (
    <div className="relative h-12 w-full overflow-hidden flex items-center">
      {tickerItems.map((item, i) => (
        <div
          key={i}
          className={`absolute inset-0 flex items-center transition-all duration-700 ease-in-out ${
            i === index 
              ? 'opacity-100 translate-y-0 z-10' 
              : 'opacity-0 translate-y-8 pointer-events-none z-0'
          }`}
        >
          <Link 
            href={item.href}
            className="inline-flex items-center rounded-full border border-gold-500/30 bg-gold-500/10 px-4 py-2 backdrop-blur-md transition-all duration-300 hover:bg-gold-500/20 hover:border-gold-500/80 hover:shadow-[0_0_30px_rgba(234,179,8,0.6)] group cursor-pointer"
          >
            {/* EFEK GLOW PADA TEKS */}
            <p className="text-sm font-bold text-gold-300 tracking-wide group-hover:text-white transition-colors max-w-[280px] md:max-w-lg truncate drop-shadow-[0_0_8px_rgba(250,204,21,0.8)] group-hover:drop-shadow-[0_0_12px_rgba(255,255,255,0.9)]">
              {item.text}
            </p>
          </Link>
        </div>
      ))}
    </div>
  );
}