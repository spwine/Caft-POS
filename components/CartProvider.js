'use client';

import { createContext, useContext, useEffect, useState } from 'react';

const Ctx = createContext(null);
export const useCart = () => useContext(Ctx);

// storage key เปลี่ยนเป็น v2 เพราะโครงสร้างรายการเปลี่ยน (ตะกร้าเก่าจะถูกทิ้ง)
const KEY = 'caft_cart_v2';

export default function CartProvider({ children }) {
  const [lines, setLines] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (Array.isArray(saved)) setLines(saved);
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {}
  }, [lines, loaded]);

  // item = { id, name, price (ราคาฐาน) }, choices = [{ id, group, name, extra }]
  const add = (item, choices = [], qty = 1, note = '') => {
    note = String(note || '').trim().slice(0, 100);
    const ids = choices.map((c) => c.id).sort((a, b) => a - b);
    const key = `${item.id}|${ids.join(',')}|${note}`;
    const unit = Number(item.price) + choices.reduce((s, c) => s + Number(c.extra || 0), 0);
    setLines((ls) => {
      const i = ls.findIndex((l) => l.key === key);
      if (i >= 0) {
        const c = [...ls];
        c[i] = { ...c[i], qty: Math.min(20, c[i].qty + qty), unit };
        return c;
      }
      return [...ls, { key, item_id: item.id, name: item.name, choices, unit, qty, note }];
    });
  };
  const setQty = (key, qty) =>
    setLines((ls) => (qty <= 0 ? ls.filter((l) => l.key !== key) : ls.map((l) => (l.key === key ? { ...l, qty } : l))));
  const clear = () => setLines([]);

  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * l.unit, 0);

  return <Ctx.Provider value={{ lines, add, setQty, clear, count, total }}>{children}</Ctx.Provider>;
}
