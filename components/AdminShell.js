'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/Icons';

const TABS = [
  { href: '/admin', label: 'ภาพรวม', icon: 'Home' },
  { href: '/admin/orders', label: 'ออเดอร์', icon: 'Orders' },
  { href: '/admin/menu', label: 'เมนู', icon: 'Menu' },
  { href: '/admin/finance', label: 'บัญชี', icon: 'Money' },
  { href: '/admin/settings', label: 'ตั้งค่า', icon: 'Settings' },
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
                aria-current={active ? 'page' : undefined}
                className="flex flex-1 flex-col items-center gap-0.5 py-1.5 text-xs font-semibold text-mocha"
              >
                <span className={`flex h-8 w-14 items-center justify-center transition ${active ? 'text-caramel' : ''}`}>
                  <Icon name={t.icon} solid={active} className="h-6 w-6" />
                </span>
                <span className={active ? 'text-caramel' : ''}>{t.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
