'use client';
import { useEffect, useState } from 'react';
import { Trash2, PlusCircle, ImagePlus, Edit, X } from 'lucide-react';

type Side = { id?: string | number; side_label: string; photo_url: string };

export default function AdminDebate() {
  const [debates, setDebates] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null); // State untuk Edit
  
  const [topic, setTopic] = useState('');
  const [description, setDescription] = useState('');
  const [sides, setSides] = useState<Side[]>([{ side_label: '', photo_url: '' }, { side_label: '', photo_url: '' }]);
  const [loading, setLoading] = useState(false);

  async function load() {
    const res = await fetch('/api/admin/debate');
    const data = await res.json();
    if (Array.isArray(data)) setDebates(data);
  }

  useEffect(() => { load(); }, []);

  // Upload Foto Sisi
  const handleImageUpload = (index: number, file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const copy = [...sides];
      copy[index].photo_url = reader.result as string;
      setSides(copy);
    };
    reader.readAsDataURL(file);
  };

  const removeSide = (index: number) => {
    if (sides.length <= 2) return alert('Minimal harus ada 2 sisi!');
    setSides(sides.filter((_, i) => i !== index));
  };

  // Masuk ke Mode Edit
  const handleEdit = (debate: any) => {
    setEditingId(debate.id);
    setTopic(debate.topic);
    setDescription(debate.description || '');
    setSides(debate.sides.length > 0 ? debate.sides : [{ side_label: '', photo_url: '' }, { side_label: '', photo_url: '' }]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Batal Edit
  const cancelEdit = () => {
    setEditingId(null);
    setTopic('');
    setDescription('');
    setSides([{ side_label: '', photo_url: '' }, { side_label: '', photo_url: '' }]);
  };

  // Simpan (Create) atau Update
  async function handleSubmit() {
    if (!topic.trim() || sides.filter(s => s.side_label.trim()).length < 2) {
      return alert('Isi topik debat & minimal 2 sisi!');
    }

    setLoading(true);
    const payload = {
      id: editingId,
      topic,
      description,
      slug: topic.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      sides: sides.filter(s => s.side_label.trim())
    };

    const url = '/api/admin/debate';
    const method = editingId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    setLoading(false);
    if (res.ok) {
      alert(editingId ? 'Debat berhasil diperbarui!' : 'Debat berhasil dibuat!');
      cancelEdit();
      load();
    } else {
      alert('Gagal menyimpan debat.');
    }
  }

  async function remove(id: string) {
    if (!confirm('Hapus debat ini secara permanen?')) return;
    const res = await fetch(`/api/admin/debate?id=${id}`, { method: 'DELETE' });
    if (res.ok) load();
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <h1 className="section-title">Admin: Manajemen Debat</h1>

      <div className={`card space-y-4 border ${editingId ? 'border-blue-500/50 shadow-[0_0_20px_rgba(59,130,246,0.2)]' : 'border-gold-500/30'}`}>
        
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xl font-bold text-white">
            {editingId ? '✏️ Edit Topik Debat' : 'Buat Topik Debat Baru'}
          </h2>
          {editingId && (
            <button onClick={cancelEdit} className="text-sm text-red-400 hover:text-white flex items-center gap-1">
              <X size={16} /> Batal Edit
            </button>
          )}
        </div>
        
        <div>
          <label className="text-sm text-gray-400">Topik Debat</label>
          <input
            className="mt-1 w-full rounded-lg border border-pitch-700 bg-pitch-950 p-3 text-sm text-white focus:border-gold-500 outline-none"
            placeholder="Contoh: Messi vs Ronaldo: Siapa GOAT?"
            value={topic} onChange={(e) => setTopic(e.target.value)}
          />
        </div>

        <div>
          <label className="text-sm text-gray-400">Deskripsi Singkat</label>
          <textarea
            className="mt-1 w-full rounded-lg border border-pitch-700 bg-pitch-950 p-3 text-sm text-white focus:border-gold-500 outline-none"
            rows={2} placeholder="Jelaskan konteks debatnya..."
            value={description} onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <label className="text-sm text-gray-400 block mb-2">Pilihan Sisi (Minimal 2)</label>
          {sides.map((side, i) => (
            <div key={i} className="flex items-center gap-3 mb-3">
              <input
                className="flex-1 rounded-lg border border-pitch-700 bg-pitch-950 p-3 text-sm text-white focus:border-gold-500 outline-none"
                placeholder={`Sisi ${i + 1} (cth: Messi)`}
                value={side.side_label}
                onChange={(e) => {
                  const copy = [...sides]; copy[i].side_label = e.target.value; setSides(copy);
                }}
              />
              
              <label className="cursor-pointer flex items-center justify-center w-12 h-12 rounded-lg border border-pitch-700 bg-pitch-800 hover:border-gold-500 transition-colors overflow-hidden relative">
                {side.photo_url ? (
                  <img src={side.photo_url} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <ImagePlus size={20} className="text-gray-400" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleImageUpload(i, e.target.files[0]);
                  }}
                />
              </label>

              <button 
                onClick={() => removeSide(i)} 
                className="w-12 h-12 flex items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-colors"
              >
                <Trash2 size={20} />
              </button>
            </div>
          ))}
          
          <div className="flex items-center gap-6 mt-2">
            <button onClick={() => setSides([...sides, { side_label: '', photo_url: '' }])} className="text-sm font-bold text-gold-400 hover:text-white transition-colors">
              + Tambah Sisi
            </button>
            {editingId && (
              <button onClick={cancelEdit} className="text-sm font-bold text-red-400 hover:text-white flex items-center gap-1 transition-colors">
                <X size={16} /> Batal Edit
              </button>
            )}
          </div>
        </div>

        <button 
          onClick={handleSubmit} 
          disabled={loading} 
          className={`w-full mt-4 ${editingId ? 'btn bg-blue-600 hover:bg-blue-500 text-white' : 'btn-primary'}`}
        >
          {loading ? 'Menyimpan...' : (editingId ? 'Update Debat' : <><PlusCircle size={18} /> Simpan Debat</>)}
        </button>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold text-white">Daftar Debat</h2>
        {debates.map((d) => (
          <div key={d.id} className={`card flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${editingId === d.id ? 'border-blue-500/50 bg-blue-900/10' : ''}`}>
            <div>
              <p className="font-bold text-white">{d.topic}</p>
              <div className="flex flex-wrap gap-3 mt-3">
                {d.sides.map((s: any) => (
                  <div key={s.id} className="flex items-center gap-2 bg-pitch-950 border border-pitch-800 p-1.5 rounded-lg pr-3">
                    {s.photo_url && (
                      <img src={s.photo_url} alt={s.side_label} className="w-6 h-6 rounded-full object-cover" />
                    )}
                    <span className="text-xs text-gray-300">{s.side_label}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${d.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                {d.is_active ? 'AKTIF' : 'NONAKTIF'}
              </span>
              
              {/* Tombol Edit */}
              <button onClick={() => handleEdit(d)} className="p-2 rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white transition-colors" title="Edit Debat">
                <Edit size={18} />
              </button>

              {/* Tombol Hapus */}
              <button onClick={() => remove(d.id)} className="p-2 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-colors" title="Hapus Debat">
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}