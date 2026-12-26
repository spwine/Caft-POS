'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const Ctx = createContext(null);
export const useLiff = () => useContext(Ctx);

const MOCK = process.env.NEXT_PUBLIC_LIFF_MOCK === 'true';

export default function LiffProvider({ children }) {
  const [state, setState] = useState({ ready: false, error: null, user: null, liff: null });
  const ref = useRef(state);
  ref.current = state;

  useEffect(() => {
    (async () => {
      try {
        if (MOCK) {
          setState({ ready: true, error: null, user: { userId: 'dev-user-1', displayName: 'ลูกค้าทดสอบ' }, liff: null });
          return;
        }
        const { default: liff } = await import('@line/liff');
        await liff.init({ liffId: process.env.NEXT_PUBLIC_LIFF_ID });
        if (!liff.isLoggedIn()) {
          liff.login({ redirectUri: window.location.href });
          return;
        }
        const user = await liff.getProfile();
        setState({ ready: true, error: null, user, liff });
      } catch (e) {
        setState((s) => ({ ...s, ready: true, error: String(e?.message || e) }));
      }
    })();
  }, []);

  // เรียก API ที่ต้องยืนยันตัวตนด้วย LINE ID token
  const api = useCallback(async (url, opts = {}) => {
    const { liff } = ref.current;
    const isForm = opts.body instanceof FormData;
    const auth = MOCK ? { 'x-dev-user': 'dev-user-1' } : liff?.getIDToken() ? { Authorization: `Bearer ${liff.getIDToken()}` } : {};
    const res = await fetch(url, {
      ...opts,
      headers: { ...(isForm ? {} : { 'Content-Type': 'application/json' }), ...auth, ...opts.headers },
      body: opts.body && !isForm && typeof opts.body !== 'string' ? JSON.stringify(opts.body) : opts.body,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && liff) liff.login({ redirectUri: window.location.href }); // token หมดอายุ
      throw new Error(data.error || 'เกิดข้อผิดพลาด');
    }
    return data;
  }, []);

  return <Ctx.Provider value={{ ...state, api }}>{children}</Ctx.Provider>;
}
