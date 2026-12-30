import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import StadiumWelcome from '@/components/StadiumWelcome';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata = {
  title: 'Football Arena — The Home of Football Fans',
  description: 'Berita, pertandingan, voting, debat, dan komunitas sepak bola.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable}`}>
      <body className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-pitch-800 via-pitch-950 to-black text-gray-200 antialiased selection:bg-gold-500 selection:text-black">
        <Header />
        <StadiumWelcome />
        <main className="mx-auto max-w-7xl px-4 py-8 md:py-12 min-h-[80vh]">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}