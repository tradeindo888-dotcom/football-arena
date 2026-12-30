import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-pitch-800 bg-pitch-950 py-8 text-sm text-gray-400">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 md:grid-cols-3">
        <div>
          <p className="text-lg font-black text-gold-400">FOOTBALL ARENA</p>
          <p>The Home of Football Fans</p>
          <p className="mt-2">Read. Watch. Vote. Debate. Belong.</p>
        </div>
        <div>
          <p className="font-bold text-gray-200">Navigasi</p>
          <ul className="mt-2 space-y-1">
            <li><Link href="/news">News</Link></li>
            <li><Link href="/Transfer">Transfer</Link></li>
            <li><Link href="/voting">Voting Arena</Link></li>
            <li><Link href="/debate">Debate Arena</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-bold text-gray-200">Info</p>
          <ul className="mt-2 space-y-1">
            <li>Kebijakan Privasi</li>
            <li>Ketentuan Penggunaan</li>
            <li>© Football Arena. All Rights Reserved.</li>
          </ul>
        </div>
      </div>
      <p className="mt-8 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} Football Arena. Seluruh konten editorial adalah milik Football Arena atau digunakan dengan izin.
      </p>
    </footer>
  );
}