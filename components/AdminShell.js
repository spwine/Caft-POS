'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/admin', label: 'ภาพรวม', icon: '🏠' },
  { href: '/admin/orders', label: 'ออเดอร์', icon: '🧾' },
  { href: '/admin/menu', label: 'เมนู', icon: '☕' },
  { href: '/admin/finance', label: 'บัญชี', icon: '💰' },
  { href: '/admin/settings', label: 'ตั้งค่า', icon: '⚙️' },
];

export default function AdminShell({ children }) {
  const path = usePathname();
  if (path === '/admin/login') return <div className="mx-auto min-h-dvh max-w-md">{children}</div>;

  return (
    <div className="mx-auto min-h-dvh max-w-3xl pb-24">
      <header className="sticky top-0 z-30 bg-espresso px-4 py-3 text-cream">
        <span className="font-display text-lg font-bold">CAFT POS 🐾</span>
      </header>
      <main className="p-4">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-latte bg-white">
        <div className="mx-auto flex max-w-3xl">
          {TABS.map((t) => {
            const active = t.href === '/admin' ? path === '/admin' : path.startsWith(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-semibold ${active ? 'text-caramel' : 'text-mocha'}`}
              >
                <span className="text-xl leading-none">{t.icon}</span>
                {t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
