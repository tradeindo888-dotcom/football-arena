'use client';
import { useEffect, useState } from 'react';
import { Trash2, ImagePlus, Edit, X } from 'lucide-react';

type Option = { id?: string | number; label: string; photo_url: string };

export default function AdminVoting() {
  const [polls, setPolls] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null); // Menyimpan ID yang sedang diedit
  
  const [question, setQuestion] = useState('');
  const [slug, setSlug] = useState('');
  const [options, setOptions] = useState<Option[]>([{ label: '', photo_url: '' }, { label: '', photo_url: '' }]);
  const [loading, setLoading] = useState(false);

  async function load() {
    const res = await fetch('/api/admin/voting');
    const data = await res.json();
    if (Array.isArray(data)) setPolls(data);
  }

  useEffect(() => { load(); }, []);

  // Fungsi Upload Foto
  const handleImageUpload = (index: number, file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const copy = [...options];
      copy[index].photo_url = reader.result as string;
      setOptions(copy);
    };
    reader.readAsDataURL(file);
  };

  const removeOption = (index: number) => {
    if (options.length <= 2) return alert('Minimal harus ada 2 pilihan!');
    const copy = options.filter((_, i) => i !== index);
    setOptions(copy);
  };

  // Fungsi untuk masuk ke mode Edit
  const handleEdit = (poll: any) => {
    setEditingId(poll.id);
    setQuestion(poll.question);
    setSlug(poll.slug);
    // Pastikan formatnya sesuai dengan state options kita
    setOptions(poll.options.length > 0 ? poll.options : [{ label: '', photo_url: '' }, { label: '', photo_url: '' }]);
    window.scrollTo({ top: 0, behavior: 'smooth' }); // Scroll ke atas
  };

  // Fungsi untuk membatalkan Edit
  const cancelEdit = () => {
    setEditingId(null);
    setQuestion('');
    setSlug('');
    setOptions([{ label: '', photo_url: '' }, { label: '', photo_url: '' }]);
  };

  // Simpan (Create) atau Update
  async function handleSubmit() {
    if (!question.trim() || options.filter(o => o.label.trim()).length < 2) {
      return alert('Isi pertanyaan & minimal 2 nama pilihan!');
    }

    setLoading(true);
    const payload = {
      id: editingId,
      question,
      slug: slug || question.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      options: options.filter(o => o.label.trim())
    };

    const url = '/api/admin/voting';
    const method = editingId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    setLoading(false);

    if (data.error) {
      alert('Gagal: ' + data.error);
    } else {
      alert(editingId ? 'Voting berhasil diperbarui!' : 'Voting berhasil dibuat!');
      cancelEdit(); // Reset form
      load(); // Reload list
    }
  }

  async function deleteVoting(id: string) {
    if (!confirm('Yakin ingin menghapus voting ini secara permanen?')) return;
    const res = await fetch(`/api/admin/voting?id=${id}`, { method: 'DELETE' });
    if (res.ok) load();
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <h1 className="section-title">Admin: Manajemen Voting</h1>

      {/* FORM BUAT / EDIT VOTING */}
      <div className={`card space-y-4 border ${editingId ? 'border-blue-500/50 shadow-[0_0_20px_rgba(59,130,246,0.2)]' : 'border-gold-500/30'}`}>
        
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xl font-bold text-white">
            {editingId ? '✏️ Edit Voting' : 'Buat Voting Baru'}
          </h2>
          {editingId && (
            <button onClick={cancelEdit} className="text-sm text-red-400 hover:text-white flex items-center gap-1">
              <X size={16} /> Batal Edit
            </button>
          )}
        </div>
        
        <div>
          <label className="text-sm text-gray-400">Pertanyaan Voting</label>
          <input
            className="mt-1 w-full rounded-lg border border-pitch-700 bg-pitch-950 p-3 text-sm text-white focus:border-gold-500 focus:outline-none"
            placeholder="Contoh: Siapa pemain terbaik minggu ini?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
        </div>

        <div>
          <label className="text-sm text-gray-400">Slug (Opsional)</label>
          <input
            className="mt-1 w-full rounded-lg border border-pitch-700 bg-pitch-950 p-3 text-sm text-white focus:border-gold-500 focus:outline-none"
            placeholder="pemain-terbaik-minggu-ini"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
          />
        </div>

        <div>
          <label className="text-sm text-gray-400 block mb-2">Pilihan Pemain</label>
          {options.map((opt, i) => (
            <div key={i} className="flex items-center gap-3 mb-3">
              <input
                className="flex-1 rounded-lg border border-pitch-700 bg-pitch-950 p-3 text-sm text-white focus:border-gold-500 focus:outline-none"
                placeholder={`Nama Pemain ${i + 1}`}
                value={opt.label}
                onChange={(e) => {
                  const copy = [...options];
                  copy[i].label = e.target.value;
                  setOptions(copy);
                }}
              />

              <label className="cursor-pointer flex items-center justify-center w-12 h-12 rounded-lg border border-pitch-700 bg-pitch-800 hover:border-gold-500 transition-colors overflow-hidden relative">
                {opt.photo_url ? (
                  <img src={opt.photo_url} alt="Preview" className="w-full h-full object-cover" />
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
                onClick={() => removeOption(i)}
                className="w-12 h-12 flex items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-colors"
                title="Hapus pilihan ini"
              >
                <Trash2 size={20} />
              </button>
            </div>
          ))}
          
          {/* TOMBOL TAMBAH PILIHAN & BATAL EDIT */}
          <div className="mt-3 flex items-center gap-6">
            <button
              onClick={() => setOptions([...options, { label: '', photo_url: '' }])}
              className="text-sm font-bold text-gold-400 hover:text-white flex items-center gap-1 transition-colors"
            >
              + Tambah Pilihan
            </button>

            {editingId && (
              <button
                onClick={cancelEdit}
                className="text-sm font-bold text-red-400 hover:text-white flex items-center gap-1 transition-colors"
              >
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
          {loading ? 'Menyimpan...' : (editingId ? 'Update Voting' : 'Simpan Voting ke PostgreSQL')}
        </button>
      </div>

      {/* DAFTAR VOTING */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-white">Daftar Voting (Lokal)</h2>
        {polls.map((p) => (
          <div key={p.id} className={`card flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${editingId === p.id ? 'border-blue-500/50 bg-blue-900/10' : ''}`}>
            <div>
              <p className="font-bold text-white text-lg mb-2">{p.question}</p>
              <div className="flex flex-wrap gap-2">
                {p.options?.map((o: any) => (
                  <div key={o.id} className="flex items-center gap-2 bg-pitch-950 border border-pitch-800 p-1.5 rounded-lg pr-3">
                    {o.photo_url && (
                      <img src={o.photo_url} alt={o.label} className="w-6 h-6 rounded-full object-cover" />
                    )}
                    <span className="text-xs text-gray-300">{o.label}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${p.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                {p.is_active ? 'AKTIF' : 'NONAKTIF'}
              </span>
              
              {/* TOMBOL EDIT */}
              <button
                onClick={() => handleEdit(p)}
                className="p-2 rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white transition-colors"
                title="Edit Voting"
              >
                <Edit size={18} />
              </button>

              {/* TOMBOL HAPUS */}
              <button
                onClick={() => deleteVoting(p.id)}
                className="p-2 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-colors"
                title="Hapus Voting"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
        {polls.length === 0 && <p className="text-gray-500">Belum ada voting di database lokal.</p>}
      </div>
    </div>
  );
}