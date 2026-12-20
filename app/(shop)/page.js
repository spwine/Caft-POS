'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/components/CartProvider';
import ItemSheet from '@/components/ItemSheet';
import { baht } from '@/lib/util';

export default function MenuPage() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [picked, setPicked] = useState(null);
  const { count, total } = useCart();

  useEffect(() => {
    fetch('/api/menu')
      .then((r) => r.json())
      .then((d) => (d.error ? setErr(d.error) : setData(d)))
      .catch(() => setErr('โหลดเมนูไม่สำเร็จ ลองใหม่อีกครั้งนะ'));
  }, []);

  if (err) return <p className="p-6 text-center text-red-600">{err}</p>;
  if (!data) return <p className="p-6 text-center text-mocha">กำลังโหลดเมนู…</p>;

  const open = data.settings.is_open;

  return (
    <>
      <header className="bg-espresso px-5 pb-6 pt-8 text-cream">
        <h1 className="font-display text-3xl font-bold tracking-tight">{data.settings.shop_name} 🐾</h1>
        <p className="mt-1 text-sm opacity-80">Sip. Purr. Repeat.</p>
        <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-bold ${open ? 'bg-emerald-400 text-emerald-950' : 'bg-latte text-espresso'}`}>
          {open ? 'เปิดรับออเดอร์' : 'ร้านปิดอยู่'}
        </span>
      </header>

      {!open && <p className="bg-latte/70 px-5 py-3 text-sm">{data.settings.closed_message}</p>}

      <nav className="sticky top-0 z-10 flex gap-2 overflow-x-auto bg-cream/95 px-4 py-3 backdrop-blur">
        {data.categories.map((c) => (
          <a key={c.id} href={`#cat-${c.id}`} className="whitespace-nowrap rounded-full bg-white px-4 py-1.5 text-sm font-semibold ring-1 ring-latte">
            {c.name}
          </a>
        ))}
      </nav>

      <main className="space-y-6 px-4 pt-2">
        {data.categories.map((c) => (
          <section key={c.id} id={`cat-${c.id}`} className="scroll-mt-16">
            <h2 className="mb-2 font-display text-lg font-bold">{c.name}</h2>
            <div className="space-y-2">
              {c.items.map((it) => {
                const sold = !it.is_available;
                const disabled = sold || !open;
                return (
                  <button
                    key={it.id}
                    disabled={disabled}
                    onClick={() => setPicked(it)}
                    className="card flex w-full items-center gap-3 text-left disabled:opacity-50"
                  >
                    {it.image_url && <img src={it.image_url} alt="" className="h-16 w-16 rounded-xl object-cover" />}
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{it.name}</p>
                      {it.description && <p className="truncate text-xs text-mocha">{it.description}</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{baht(it.price)}</p>
                      {sold && <p className="text-xs font-semibold text-red-600">หมด</p>}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </main>

      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md p-4">
          <Link href="/cart" className="btn btn-accent w-full justify-between py-4 text-base shadow-lg">
            <span>🛒 ตะกร้า ({count})</span>
            <span>{baht(total)}</span>
          </Link>
        </div>
      )}

      {picked && <ItemSheet item={picked} onClose={() => setPicked(null)} />}
    </>
  );
}
