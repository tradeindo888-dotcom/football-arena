'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';

type Kind = 'team' | 'player' | 'manager';

export function apiImageUrl(kind: Kind, id: string | number) {
  return `https://sports.bzzoiro.com/img/${kind}/${encodeURIComponent(String(id))}/${kind === 'team' ? '?bg=transparent' : ''}`;
}

type Props = { kind: Kind; id?: string | number | null; alt: string; className?: string; badge?: ReactNode };

// Logo atau foto dari penyedia data. Tidak tampil jika ID kosong atau gambarnya tidak ada.
export default function ApiImage(props: Props) {
  if (props.id == null || props.id === '') return null;
  return <Loaded key={`${props.kind}-${props.id}`} {...props} id={props.id} />;
}

function Loaded({ kind, id, alt, className, badge }: Props & { id: string | number }) {
  const ref = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);

  // Gambar bisa sudah gagal sebelum halaman aktif, jadi diperiksa ulang di sini
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed) return null;
  return (
    <>
      <img ref={ref} src={apiImageUrl(kind, id)} alt={alt} loading="lazy" className={className} onError={() => setFailed(true)} />
      {badge}
    </>
  );
}
