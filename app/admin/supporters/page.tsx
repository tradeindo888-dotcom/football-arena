'use client';
import { useEffect, useState } from 'react';
import { Check, X, Trash2, ShieldCheck, Clock } from 'lucide-react';

export default function AdminSupporters() {
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch('/api/admin/supporters');
    const data = await res.json();
    if (Array.isArray(data)) setMessages(data);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  // Update Status
  async function updateStatus(id: number, status: string) {
    const res = await fetch('/api/admin/supporters', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status })
    });
    if (res.ok) load();
  }

  // Hapus Pesan
  async function deleteMessage(id: number) {
    if (!confirm('Yakin ingin menghapus pesan ini secara permanen?')) return;
    const res = await fetch(`/api/admin/supporters?id=${id}`, { method: 'DELETE' });
    if (res.ok) load();
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="section-title mb-0">Admin: Moderasi Supporter</h1>
        <span className="text-sm text-gray-400">Total: {messages.length} pesan</span>
      </div>

      {loading ? (
        <div className="text-center py-20 text-gray-400">Memuat pesan...</div>
      ) : (
        <div className="space-y-4">
          {messages.map((m) => (
            <div key={m.id} className={`card transition-colors ${
              m.status === 'approved' ? 'border-green-500/30 bg-green-900/10' : 
              m.status === 'rejected' ? 'border-red-500/30 bg-red-900/10' : 
              'border-gold-500/30'
            }`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                
                {/* Info Pesan */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <p className="font-bold text-white text-lg">{m.display_name || 'Anonymous'}</p>
                    
                    {/* Badge Status */}
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      m.status === 'approved' ? 'bg-green-500/20 text-green-400' : 
                      m.status === 'rejected' ? 'bg-red-500/20 text-red-400' : 
                      'bg-gold-500/20 text-gold-400'
                    }`}>
                      {m.status === 'approved' ? <ShieldCheck size={12}/> : <Clock size={12}/>}
                      {m.status}
                    </span>
                  </div>
                  <p className="text-gray-300 italic text-sm">"{m.message}"</p>
                  <p className="text-xs text-gray-500 mt-2">
                    Dikirim: {new Date(m.created_at).toLocaleString('id-ID')}
                  </p>
                </div>

                {/* Tombol Aksi */}
                <div className="flex items-center gap-2 shrink-0">
                  {m.status !== 'approved' && (
                    <button 
                      onClick={() => updateStatus(m.id, 'approved')}
                      className="flex items-center gap-1 px-3 py-2 rounded-lg bg-green-500/10 text-green-400 border border-green-500/30 hover:bg-green-500 hover:text-white transition-colors text-xs font-bold"
                    >
                      <Check size={16} /> Approve
                    </button>
                  )}
                  
                  {m.status !== 'rejected' && (
                    <button 
                      onClick={() => updateStatus(m.id, 'rejected')}
                      className="flex items-center gap-1 px-3 py-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500 hover:text-white transition-colors text-xs font-bold"
                    >
                      <X size={16} /> Reject
                    </button>
                  )}

                  <button 
                    onClick={() => deleteMessage(m.id)}
                    className="p-2 rounded-lg bg-pitch-800 text-gray-400 border border-white/5 hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/30 transition-colors ml-2"
                    title="Hapus"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>

              </div>
            </div>
          ))}

          {messages.length === 0 && (
            <div className="text-center py-12 card border-dashed border-white/10">
              <p className="text-gray-400">Belum ada pesan dari supporter.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}