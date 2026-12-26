'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { jfetch } from '@/lib/client';

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await jfetch('/api/admin/login', { method: 'POST', body: { password } });
      router.replace('/admin');
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex min-h-dvh flex-col justify-center gap-4 p-8">
      <h1 className="text-center font-display text-3xl font-bold">CAFT POS 🐾</h1>
      <p className="text-center text-sm text-mocha">เข้าสู่ระบบหลังบ้าน</p>
      <input
        type="password"
        className="input"
        placeholder="รหัสผ่าน"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoFocus
      />
      {err && <p className="text-center text-sm text-red-600">{err}</p>}
      <button className="btn btn-primary py-3" disabled={busy || !password}>
        {busy ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ'}
      </button>
    </form>
  );
}
