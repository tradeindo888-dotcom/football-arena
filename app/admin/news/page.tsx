'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Trash2, PlusCircle, Image as ImageIcon, Edit, X, Plus } from 'lucide-react';

type Section = {
  image: string;
  caption: string;
  lead: string;
  paragraph: string;
};

const emptySection = (): Section => ({ image: '', caption: '', lead: '', paragraph: '' });

const createEmptyForm = () => ({
  title: '',
  category: 'Transfer Center',
  cover_image: '',
  image_caption: '',
  // Awal halaman: langsung ada Paragraf 1 (lead + isi)
  sections: [emptySection()] as Section[],
});

const inputBase =
  'w-full bg-transparent outline-none border-0 border-b border-white/15 focus:border-gold-500 transition-colors placeholder:text-gray-600';

export default function AdminNewsPage() {
  const [news, setNews] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(createEmptyForm());
  const [loading, setLoading] = useState(false);
  const [today, setToday] = useState('');

  async function loadNews() {
    try {
      const res = await fetch('/api/news');
      const data = await res.json();
      if (Array.isArray(data)) setNews(data);
    } catch {
      /* abaikan */
    }
  }

  useEffect(() => {
    loadNews();
    setToday(
      new Date().toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    );
  }, []);

  const handleInputChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const addSection = () => {
    setForm((prev) => ({ ...prev, sections: [...prev.sections, emptySection()] }));
  };

  const removeSection = (secIndex: number) => {
    setForm((prev) => ({
      ...prev,
      sections: prev.sections.filter((_, i) => i !== secIndex),
    }));
  };

  const handleSectionChange = (secIndex: number, field: keyof Section, value: string) => {
    setForm((prev) => {
      const newSections = [...prev.sections];
      newSections[secIndex] = { ...newSections[secIndex], [field]: value };
      return { ...prev, sections: newSections };
    });
  };

  const readFile = (file: File, cb: (result: string) => void) => {
    const reader = new FileReader();
    reader.onloadend = () => cb(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSectionImageUpload = (secIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readFile(file, (r) => handleSectionChange(secIndex, 'image', r));
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readFile(file, (r) => handleInputChange('cover_image', r));
  };

  const handleEdit = (article: any) => {
    setEditingId(article.id);
    let sections: Section[] = [];
    try {
      const parsed = JSON.parse(article.content);
      if (!Array.isArray(parsed) || parsed.length === 0 || !parsed[0].hasOwnProperty('paragraph')) {
        sections = [{ ...emptySection(), paragraph: article.content }];
      } else {
        sections = parsed.map((s: any) => ({
          image: s.image || '',
          caption: s.caption || '',
          lead: s.lead || '',
          paragraph: s.paragraph || '',
        }));
      }
    } catch {
      sections = [{ ...emptySection(), paragraph: article.content }];
    }

    setForm({
      title: article.title,
      category: article.category,
      cover_image: article.cover_image || '',
      image_caption: article.image_caption || '',
      sections,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(createEmptyForm());
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!form.title.trim()) {
      return alert('Judul berita wajib diisi!');
    }

    setLoading(true);
    const slug = form.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const method = editingId ? 'PUT' : 'POST';
    const payload = {
      title: form.title,
      category: form.category,
      cover_image: form.cover_image,
      image_caption: form.image_caption,
      content: form.sections, // <--- INI KUNCI PERBAIKANNYA
    };
    const bodyData = editingId ? { ...payload, slug, id: editingId } : { ...payload, slug };
    try {
      const res = await fetch('/api/news', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData),
      });

      if (res.ok) {
        alert(editingId ? 'Berita berhasil diperbarui!' : 'Berita berhasil ditambahkan!');
        cancelEdit();
        loadNews();
      } else {
        const data = await res.json().catch(() => ({}));
        alert('Gagal: ' + (data.error || 'Terjadi kesalahan'));
      }
    } catch {
      alert('Gagal: koneksi bermasalah');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Yakin ingin menghapus berita ini?')) return;
    const res = await fetch(`/api/news?id=${id}`, { method: 'DELETE' });
    if (res.ok) loadNews();
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <Link
        href="/admin"
        className="inline-flex items-center gap-2 text-sm font-bold text-gold-400 hover:text-white"
      >
        <ArrowLeft size={16} /> Kembali ke Dashboard
      </Link>

      {/* ===== MASTHEAD KORAN ===== */}
      <header className="text-center border-y-4 border-double border-white/30 py-4">
        <p className="text-[10px] tracking-[0.4em] text-gold-500 uppercase font-bold">
          Ruang Redaksi
        </p>
        <h1 className="font-serif text-4xl md:text-5xl font-black text-white tracking-tight">
          Manajemen Berita
        </h1>
        <div className="mt-2 flex items-center justify-center gap-4 text-xs text-gray-400 font-serif italic">
          <span className="hidden sm:block h-px w-16 bg-white/20" />
          <span>{today || '\u00A0'}</span>
          <span className="hidden sm:block h-px w-16 bg-white/20" />
        </div>
      </header>

      <div className="grid xl:grid-cols-[1fr_350px] gap-8">
        {/* ===== FORM ===== */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {editingId && (
            <div className="bg-blue-900/30 border border-blue-500/50 p-4 rounded-xl flex items-center justify-between">
              <p className="text-blue-400 font-bold text-sm">Mode Edit Aktif</p>
              <button
                type="button"
                onClick={cancelEdit}
                className="bg-red-500/20 text-red-400 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-500 hover:text-white transition-colors flex items-center gap-1"
              >
                <X size={14} /> Batal
              </button>
            </div>
          )}

          <article
            className={`card border-t-4 ${editingId ? 'border-t-blue-500' : 'border-t-gold-500'} p-6 md:p-10 space-y-8`}
          >
            {/* KATEGORI + JUDUL */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <select
                  className="bg-gold-500 text-pitch-950 text-xs font-black uppercase tracking-widest px-3 py-1.5 rounded-sm outline-none cursor-pointer"
                  value={form.category}
                  onChange={(e) => handleInputChange('category', e.target.value)}
                >
                  <option>Transfer Center</option>
                  <option>Match Results</option>
                  <option>Club News</option>
                  <option>Player News</option>
                  <option>Analysis & Predictions</option>
                  <option>Insight</option>
                </select>
                <span className="h-px flex-1 bg-white/15" />
              </div>

              <textarea
                rows={2}
                className={`${inputBase} font-serif text-3xl md:text-4xl font-black leading-tight text-white resize-none`}
                value={form.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                placeholder="Tulis judul berita di sini..."
              />
            </div>

            {/* FOTO COVER + CAPTION */}
            <figure className="space-y-2">
              <label className="relative block w-full aspect-[16/9] bg-pitch-950 border border-dashed border-pitch-600 hover:border-gold-500 cursor-pointer overflow-hidden group transition-colors">
                {form.cover_image ? (
                  <>
                    <img src={form.cover_image} className="w-full h-full object-cover" alt="Cover" />
                    <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-xs font-bold text-white">
                      Klik untuk ganti foto cover
                    </span>
                  </>
                ) : (
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-gray-500">
                    <ImageIcon size={28} />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Upload Foto Cover
                    </span>
                  </span>
                )}
                <input type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} />
              </label>
              <input
                className={`${inputBase} font-serif italic text-sm text-gray-400 py-1`}
                value={form.image_caption}
                onChange={(e) => handleInputChange('image_caption', e.target.value)}
                placeholder="Caption cover (miring), contoh: Pelatih Como, Cesc Fabregas (AFP)"
              />
            </figure>

            {/* ===== PARAGRAF-PARAGRAF ===== */}
            <div className="space-y-10">
              {form.sections.map((sec, secIndex) => (
                <section key={secIndex} className="space-y-5">
                  {/* Pembatas bagian */}
                  <div className="flex items-center gap-3">
                    <span className="h-px flex-1 bg-white/15" />
                    <span className="text-[11px] font-black uppercase tracking-[0.3em] text-gold-500">
                      Paragraf {secIndex + 1}
                    </span>
                    <span className="h-px flex-1 bg-white/15" />
                    {secIndex > 0 && (
                      <button
                        type="button"
                        onClick={() => removeSection(secIndex)}
                        className="text-red-400 hover:text-white bg-red-500/20 hover:bg-red-500 rounded-md p-1.5 transition-colors"
                        title="Hapus paragraf ini"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  {/* Foto + caption hanya untuk paragraf ke-2 dst (paragraf 1 memakai cover) */}
                  {secIndex > 0 && (
                    <figure className="space-y-2">
                      <label className="relative block w-full aspect-[16/9] bg-pitch-950 border border-dashed border-pitch-600 hover:border-gold-500 cursor-pointer overflow-hidden group transition-colors">
                        {sec.image ? (
                          <>
                            <img src={sec.image} className="w-full h-full object-cover" alt="" />
                            <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-xs font-bold text-white">
                              Klik untuk ganti foto
                            </span>
                          </>
                        ) : (
                          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-gray-500">
                            <ImageIcon size={26} />
                            <span className="text-xs font-bold uppercase tracking-wider">
                              Upload Foto
                            </span>
                          </span>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleSectionImageUpload(secIndex, e)}
                        />
                      </label>
                      <input
                        className={`${inputBase} font-serif italic text-sm text-gray-400 py-1`}
                        value={sec.caption}
                        onChange={(e) => handleSectionChange(secIndex, 'caption', e.target.value)}
                        placeholder="Caption foto (miring)..."
                      />
                    </figure>
                  )}

                  {/* LEAD: tebal + garis emas */}
                  <div className="border-l-4 border-gold-500 pl-4">
                    <textarea
                      rows={3}
                      className={`${inputBase} border-b-0 font-serif text-lg md:text-xl font-bold leading-snug text-gray-100 resize-none`}
                      value={sec.lead}
                      onChange={(e) => handleSectionChange(secIndex, 'lead', e.target.value)}
                      placeholder="Ringkasan lead (tebal)..."
                    />
                  </div>

                  {/* ISI PARAGRAF */}
                  <textarea
                    rows={7}
                    className={`${inputBase} border-b-0 font-serif text-base leading-relaxed text-gray-300 text-justify resize-y`}
                    value={sec.paragraph}
                    onChange={(e) => handleSectionChange(secIndex, 'paragraph', e.target.value)}
                    placeholder={`Tulis isi paragraf ${secIndex + 1} di sini...`}
                  />
                </section>
              ))}
            </div>

            {/* TOMBOL TAMBAH PARAGRAF */}
            <div className="flex items-center gap-3 pt-2">
              <span className="h-px flex-1 bg-white/15" />
              <button
                type="button"
                onClick={addSection}
                className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-pitch-950 bg-gold-500 hover:bg-gold-400 px-5 py-2.5 rounded-sm shadow-md transition-colors"
              >
                <Plus size={16} /> Tambah Paragraf
              </button>
              <span className="h-px flex-1 bg-white/15" />
            </div>
          </article>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-4 text-lg sticky bottom-4 shadow-2xl ${
              editingId ? 'btn bg-blue-600 hover:bg-blue-500 text-white' : 'btn-primary'
            }`}
          >
            {loading ? (
              'Menyimpan...'
            ) : editingId ? (
              'Update Berita'
            ) : (
              <>
                <PlusCircle size={20} /> Simpan Berita
              </>
            )}
          </button>
        </form>

        {/* ===== DAFTAR BERITA ===== */}
        <aside className="space-y-3">
          <h2 className="font-serif text-lg font-black text-white mb-4 sticky top-20 bg-pitch-950 py-2 z-10 border-y-2 border-double border-white/20 uppercase tracking-widest text-center">
            Berita Terbit
          </h2>
          <div className="space-y-3 max-h-[calc(100vh-180px)] overflow-y-auto pr-2 pb-10">
            {news.map((n) => (
              <div
                key={n.id}
                className={`card flex gap-3 items-center group transition-colors ${
                  editingId === n.id
                    ? 'border-blue-500/50 bg-blue-900/10'
                    : 'bg-pitch-900/80 hover:bg-pitch-800'
                }`}
              >
                {n.cover_image ? (
                  <img src={n.cover_image} className="w-16 h-16 rounded-sm object-cover shrink-0" alt="" />
                ) : (
                  <div className="w-16 h-16 rounded-sm bg-pitch-800 shrink-0 flex items-center justify-center text-xs text-gray-500">
                    No Img
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-gold-500 font-black uppercase tracking-wider truncate">
                    {n.category}
                  </p>
                  <p className="font-serif text-sm text-white font-bold leading-snug line-clamp-2">
                    {n.title}
                  </p>
                </div>

                <div className="flex gap-1 opacity-100 xl:opacity-0 xl:group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => handleEdit(n)}
                    className="p-2 text-blue-400 hover:bg-blue-500/20 rounded-lg transition-colors"
                    title="Edit Berita"
                  >
                    <Edit size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(n.id)}
                    className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                    title="Hapus Berita"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}