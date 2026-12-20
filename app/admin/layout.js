import AdminShell from '@/components/AdminShell';

export const metadata = { title: 'CAFT POS', robots: { index: false } };

export default function AdminLayout({ children }) {
  return <AdminShell>{children}</AdminShell>;
}
