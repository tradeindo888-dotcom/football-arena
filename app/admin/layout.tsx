import Link from 'next/link';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-7xl mx-auto p-4">
      {/* Menu Navigasi Admin */}
      <nav className="mb-8 flex gap-4 border-b border-pitch-800 pb-4">
        <Link href="/admin/voting" className="text-gold-400 font-bold hover:text-white transition-colors">
          🗳️ Manajemen Voting
        </Link>
        <Link href="/" className="text-gray-400 hover:text-white transition-colors">
          ⬅️ Kembali ke Website
        </Link>
      </nav>
      {/* Konten Halaman Admin */}
      <div>{children}</div>
    </div>
  );
}