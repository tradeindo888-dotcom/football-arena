export default function AdminSettings() {
  return (
    <div className="space-y-4">
      <h1 className="section-title">Website Settings</h1>
      <div className="card text-sm text-gray-400">
        <p>Konfigurasi logo, banner, warna, dan menu dikelola melalui environment variable
        dan halaman ini di iterasi berikutnya.</p>
        <ul className="mt-2 list-disc pl-5">
          <li>Logo & Nama: `NEXT_PUBLIC_SITE_URL` dan aset Cloudinary</li>
          <li>QRIS: `NEXT_PUBLIC_QRIS_IMAGE_URL`</li>
          <li>Warna: `tailwind.config.ts`</li>
          <li>Kebijakan & Ketentuan: halaman statis</li>
        </ul>
      </div>
    </div>
  );
}