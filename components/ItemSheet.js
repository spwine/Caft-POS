'use client';

import { useState } from 'react';
import { useCart } from '@/components/CartProvider';
import { baht } from '@/lib/util';

export default function ItemSheet({ item, onClose }) {
  const { add } = useCart();
  const options = item.options || [];
  const [optIdx, setOptIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const opt = options[optIdx] || null;
  const unit = Number(item.price) + Number(opt?.extra || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={onClose}>
      <div
        className="mx-auto w-full max-w-md rounded-t-3xl bg-cream p-5 pb-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold">{item.name}</h3>
            {item.description && <p className="mt-1 text-sm text-mocha">{item.description}</p>}
          </div>
          <button onClick={onClose} className="text-2xl leading-none text-mocha" aria-label="ปิด">×</button>
        </div>

        {options.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {options.map((o, i) => (
              <button
                key={o.name}
                onClick={() => setOptIdx(i)}
                className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 ${
                  i === optIdx ? 'bg-espresso text-cream ring-espresso' : 'bg-white ring-latte'
                }`}
              >
                {o.name}
                {Number(o.extra) > 0 && <span className="ml-1 opacity-70">+{o.extra}</span>}
              </button>
            ))}
          </div>
        )}

        <div className="mt-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button className="btn btn-ghost h-10 w-10 !p-0 text-lg" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
            <span className="w-6 text-center font-bold">{qty}</span>
            <button className="btn btn-ghost h-10 w-10 !p-0 text-lg" onClick={() => setQty((q) => Math.min(20, q + 1))}>+</button>
          </div>
          <button
            className="btn btn-primary px-6"
            onClick={() => {
              add(item, opt, qty);
              onClose();
            }}
          >
            เพิ่มลงตะกร้า · {baht(unit * qty)}
          </button>
        </div>
      </div>
    </div>
  );
}
