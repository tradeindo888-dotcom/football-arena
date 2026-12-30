'use client';
import { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';

type Supporter = {
  id: number;
  display_name: string | null;
  message: string;
  created_at: string;
  profile_pic: string | null; // Tambahan untuk foto
};

export default function SupporterCarousel({ supporters }: { supporters: Supporter[] }) {
  const [rotation, setRotation] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [selectedSupporter, setSelectedSupporter] = useState<Supporter | null>(null);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStartX = useRef(0);
  const currentRotation = useRef(0);

  // Pastikan hanya mengambil maksimal 10 item
  const items = supporters.slice(0, 10);
  const totalItems = items.length;
  const angle = totalItems > 0 ? 360 / totalItems : 0;
  
  // Radius diperbesar agar 10 kartu tidak saling tumpang tindih parah
  const radius = 450; 

  useEffect(() => {
    if (isDragging || isHovered || totalItems === 0 || selectedSupporter) return;
    
    const interval = setInterval(() => {
      setRotation(prev => prev + 0.3);
    }, 50);

    return () => clearInterval(interval);
  }, [isDragging, isHovered, totalItems, selectedSupporter]);

  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    dragStartX.current = e.clientX;
    currentRotation.current = rotation;
    if (containerRef.current) containerRef.current.style.cursor = 'grabbing';
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const deltaX = e.clientX - dragStartX.current;
    setRotation(currentRotation.current + deltaX * 0.5); 
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    if (containerRef.current) containerRef.current.style.cursor = 'grab';
  };

  if (totalItems === 0) {
    return (
      <div className="text-center py-20 text-gray-500">
        Belum ada suporter yang terverifikasi.
      </div>
    );
  }

  return (
    <div 
      className="relative w-full h-[380px] flex items-center justify-center overflow-hidden"
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{ cursor: 'grab', perspective: '1500px' }} // Perspective lebih lebar
    >
      <div 
        className="relative w-[200px] h-[120px] transition-transform duration-75 ease-linear"
        style={{ 
          transformStyle: 'preserve-3d',
          transform: `translateZ(-${radius}px) rotateY(${rotation}deg)` 
        }}
      >
        {items.map((s, i) => (
          <div
            key={s.id}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedSupporter(s);
            }}
            className="absolute top-0 left-0 w-full h-full flex items-center justify-center backface-hidden group cursor-pointer"
            style={{
              transform: `rotateY(${i * angle}deg) translateZ(${radius}px)`
            }}
          >
            <div className="bg-pitch-800/90 border border-gold-500/40 backdrop-blur-md px-4 py-3 rounded-2xl shadow-[0_0_15px_rgba(234,179,8,0.2)] text-center w-[200px] h-[120px] flex flex-col justify-center transition-all duration-300 group-hover:border-gold-500 group-hover:shadow-[0_0_30px_rgba(234,179,8,0.6)] group-hover:-translate-y-2">
              
              {/* FOTO PROFIL ATAU INISIAL */}
              <div className="w-10 h-10 mx-auto rounded-full bg-gold-500/20 flex items-center justify-center text-gold-400 font-black mb-2 text-sm overflow-hidden border border-gold-500/30">
                {s.profile_pic ? (
                  <img src={s.profile_pic} alt={s.display_name || 'User'} className="w-full h-full object-cover" />
                ) : (
                  s.display_name ? s.display_name.charAt(0).toUpperCase() : 'A'
                )}
              </div>
              
              <p className="text-sm font-bold text-white truncate w-full px-1">
                {s.display_name || 'Anonymous'}
              </p>
              
              <p className="text-[10px] text-gray-300 italic line-clamp-2 mt-1 leading-tight px-1">
                "{s.message}"
              </p>

            </div>
          </div>
        ))}
      </div>

      <div className="absolute bottom-2 text-center w-full pointer-events-none opacity-50 text-[10px] text-gray-400 animate-pulse">
        Geser untuk memutar
      </div>

      {/* Pop-up Detail */}
      {selectedSupporter && (
        <div 
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in"
          onClick={() => setSelectedSupporter(null)}
        >
          <div 
            className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-gold-500/40 bg-gradient-to-b from-pitch-800 to-pitch-950 p-8 text-center shadow-[0_0_50px_rgba(234,179,8,0.2)] animate-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={() => setSelectedSupporter(null)} className="absolute top-4 right-4 text-gray-400 hover:text-white">
              <X size={20} />
            </button>
            
            {/* Foto Besar di Pop-up */}
            <div className="w-20 h-20 mx-auto rounded-full bg-gold-500/20 border border-gold-500/50 flex items-center justify-center text-3xl font-black text-gold-400 mb-4 shadow-[0_0_20px_rgba(234,179,8,0.4)] overflow-hidden">
              {selectedSupporter.profile_pic ? (
                <img src={selectedSupporter.profile_pic} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                selectedSupporter.display_name ? selectedSupporter.display_name.charAt(0).toUpperCase() : 'A'
              )}
            </div>
            
            <h2 className="text-2xl font-black text-white">{selectedSupporter.display_name || 'Anonymous'}</h2>
            <p className="text-xs font-bold text-gold-400 uppercase tracking-widest mt-1 mb-4">Proud Supporter</p>
            <p className="text-gray-300 italic text-sm">"{selectedSupporter.message}"</p>
            <p className="text-xs text-gray-500 mt-6">
              Bergabung: {new Date(selectedSupporter.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}