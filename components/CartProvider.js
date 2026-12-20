'use client';

import { createContext, useContext, useEffect, useState } from 'react';

const Ctx = createContext(null);
export const useCart = () => useContext(Ctx);

export default function CartProvider({ children }) {
  const [lines, setLines] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      setLines(JSON.parse(localStorage.getItem('caft_cart') || '[]'));
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem('caft_cart', JSON.stringify(lines));
    } catch {}
  }, [lines, loaded]);

  const add = (item, option, qty = 1) => {
    const key = `${item.id}|${option?.name || ''}`;
    setLines((ls) => {
      const i = ls.findIndex((l) => l.key === key);
      if (i >= 0) {
        const c = [...ls];
        c[i] = { ...c[i], qty: c[i].qty + qty };
        return c;
      }
      return [
        ...ls,
        { key, item_id: item.id, name: item.name, option: option?.name || null, unit: Number(item.price) + Number(option?.extra || 0), qty },
      ];
    });
  };
  const setQty = (key, qty) =>
    setLines((ls) => (qty <= 0 ? ls.filter((l) => l.key !== key) : ls.map((l) => (l.key === key ? { ...l, qty } : l))));
  const clear = () => setLines([]);

  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * l.unit, 0);

  return <Ctx.Provider value={{ lines, add, setQty, clear, count, total }}>{children}</Ctx.Provider>;
}
