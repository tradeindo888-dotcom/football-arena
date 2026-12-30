import { requireAdminPage } from '@/lib/requireAdmin';
import AdminNav from './AdminNav';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();

  return (
    <div className="max-w-7xl mx-auto p-4">
      <AdminNav />
      <div>{children}</div>
    </div>
  );
}
