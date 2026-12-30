import { CheckCircle2, Quote } from 'lucide-react';

export default function SupporterHomeCard({ name, message, profile_pic }: { name: string; message: string; profile_pic?: string | null }) {
  return (
    <div className="card group relative overflow-hidden p-6 border-white/5 transition-all duration-300 ease-out hover:-translate-y-2 hover:border-gold-500/60 hover:shadow-[0_0_30px_rgba(250,204,21,0.4)]">
      {/* Ornamen Kutipan di Belakang */}
      <Quote className="absolute -top-2 -right-2 text-white/5 w-24 h-24 rotate-12 transition-transform duration-500 group-hover:scale-110 group-hover:text-gold-500/10" />
      
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          
          {/* FOTO PROFIL / INISIAL */}
          <div className="w-10 h-10 rounded-full bg-gold-500/20 border border-gold-500/30 flex items-center justify-center text-gold-400 font-black uppercase transition-colors group-hover:bg-gold-500 group-hover:text-pitch-950 overflow-hidden">
            {profile_pic ? (
              <img src={profile_pic} alt={name} className="w-full h-full object-cover" />
            ) : (
              name.charAt(0)
            )}
          </div>
          
          <div>
            <h3 className="font-bold text-white flex items-center gap-1.5">
              {name}
              <CheckCircle2 size={14} className="text-gold-500" />
            </h3>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">Verified Supporter</p>
          </div>
        </div>
        
        <p className="text-sm text-gray-300 italic leading-relaxed">
          "{message}"
        </p>
      </div>
    </div>
  );
}