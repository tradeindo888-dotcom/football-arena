'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  { href: '/admin', label: '📊 Dashboard' },
  { href: '/admin/news', label: '📰 Berita' },
  { href: '/admin/debate', label: '💬 Debat' },
  { href: '/admin/voting', label: '🗳️ Voting' },
  { href: '/admin/supporters', label: '✅ Approve Supporter' },
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav className="mb-8 flex flex-wrap gap-2 border-b border-pitch-800 pb-4">
      {items.map(i => (
        <Link
          key={i.href}
          href={i.href}
          className={`rounded-lg px-4 py-2 text-sm font-bold ${
            path === i.href ? 'bg-gold-500 text-black' : 'text-gray-300 hover:bg-gold-500/10 hover:text-gold-400'
          }`}
        >
          {i.label}
        </Link>
      ))}
      <Link href="/" className="ml-auto px-4 py-2 text-sm text-gray-400 hover:text-white">⬅️ Kembali ke Website</Link>
    </nav>
  );
}
