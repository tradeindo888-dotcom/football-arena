'use client';
import { useState } from 'react';
import { Facebook, Instagram, Link2, MessageCircle } from 'lucide-react';

export default function ShareButtons({ path, title, text = '' }: { path: string; title: string; text?: string }) {
  const [info, setInfo] = useState('');
  const link = () => window.location.origin + path;
  const open = (url: string) => window.open(url, '_blank', 'noopener,noreferrer,width=600,height=600');

  async function copy(message: string) {
    try {
      await navigator.clipboard.writeText(link());
      setInfo(message);
    } catch {
      setInfo(link());
    }
  }

  // Instagram tidak menerima tautan langsung dari web
  async function instagram() {
    if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
      try {
        await navigator.share({ title, text: [title, text].filter(Boolean).join('\n\n'), url: link() });
      } catch {}
      return;
    }
    await copy('Tautan disalin. Tempel di Story (stiker Link), DM, atau bio Instagram.');
  }

  const style = 'flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-gray-300 transition-colors hover:border-gold-500 hover:text-gold-400';

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-gray-500">Bagikan:</span>
        <button type="button" className={style} onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link())}`)}>
          <Facebook size={14} /> Facebook
        </button>
        <button type="button" className={style} onClick={instagram}>
          <Instagram size={14} /> Instagram
        </button>
        <button type="button" className={style} onClick={() => open(`https://wa.me/?text=${encodeURIComponent([`*${title}*`, text, `Selengkapnya: ${link()}`].filter(Boolean).join('\n\n'))}`)}>
          <MessageCircle size={14} /> WhatsApp
        </button>
        <button type="button" className={style} onClick={() => copy('Tautan disalin.')}>
          <Link2 size={14} /> Salin Tautan
        </button>
      </div>
      {info && <p className="mt-2 text-xs text-gold-400 break-all">{info}</p>}
    </div>
  );
}
