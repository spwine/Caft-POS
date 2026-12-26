'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useLiff } from '@/components/LiffProvider';

const Ctx = createContext(null);
export const useProfile = () => useContext(Ctx);

export default function ProfileProvider({ children }) {
  const { ready, user, api } = useLiff();
  const pathname = usePathname();
  const [state, setState] = useState({ loaded: false, profile: null, buildings: ['ตึก A', 'ตึก B'] });
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!ready || !user) return;
    api('/api/profile')
      .then((d) => setState({ loaded: true, profile: d.profile, buildings: d.buildings }))
      .catch(() => setState((s) => ({ ...s, loaded: true })));
  }, [ready, user, api]);

  const save = useCallback(
    async (form) => {
      const d = await api('/api/profile', { method: 'PUT', body: form });
      setState((s) => ({ ...s, profile: d.profile }));
      setEditing(false);
    },
    [api]
  );

  // หน้าสั่งแบบกลุ่ม (/g/...) ส่งไปที่ทำงานตามที่แอดมินกำหนด จึงไม่ต้องถามที่อยู่
  const skip = pathname.startsWith('/g/');
  const mustFill = state.loaded && !state.profile && !skip;

  return (
    <Ctx.Provider value={{ ...state, edit: () => setEditing(true) }}>
      {children}
      {(mustFill || editing) && (
        <ProfileModal
          initial={state.profile}
          fallbackName={user?.displayName || ''}
          buildings={state.buildings}
          required={mustFill}
          onClose={() => setEditing(false)}
          onSave={save}
        />
      )}
    </Ctx.Provider>
  );
}

function ProfileModal({ initial, fallbackName, buildings, required, onClose, onSave }) {
  const [name, setName] = useState(initial?.name || fallbackName);
  const [building, setBuilding] = useState(initial?.building || '');
  const [room, setRoom] = useState(initial?.room || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!initial && !name && fallbackName) setName(fallbackName);
  }, [fallbackName]); // eslint-disable-line

  async function submit(e) {
    e.preventDefault();
    if (!building) return setErr('กรุณาเลือกตึก');
    setBusy(true);
    setErr('');
    try {
      await onSave({ name, building, room });
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end bg-black/50" onClick={required ? undefined : onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="mx-auto w-full max-w-md space-y-4 rounded-t-3xl bg-cream p-5 pb-8"
      >
        <div>
          <h3 className="font-display text-xl font-bold">{required ? 'ให้ส่งที่ไหนดี? 🐾' : 'ที่อยู่จัดส่ง'}</h3>
          <p className="text-sm text-mocha">ตั้งครั้งเดียว ครั้งหน้าไม่ต้องกรอกใหม่</p>
        </div>

        <div>
          <label className="label">ตึก</label>
          <div className="flex flex-wrap gap-2">
            {buildings.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBuilding(b)}
                className={`flex-1 rounded-xl px-4 py-3 text-base font-bold ring-1 ${
                  building === b ? 'bg-espresso text-cream ring-espresso' : 'bg-white ring-latte'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label">ชั้น / ห้อง</label>
          <input className="input" value={room} onChange={(e) => setRoom(e.target.value)} placeholder="เช่น ชั้น 5 ห้อง 512" maxLength={60} required />
        </div>

        <div>
          <label className="label">ชื่อที่ใช้เรียก</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} required />
        </div>

        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex gap-2">
          {!required && (
            <button type="button" className="btn btn-ghost flex-1" onClick={onClose}>
              ยกเลิก
            </button>
          )}
          <button className="btn btn-primary flex-1 py-3" disabled={busy}>
            {busy ? 'กำลังบันทึก…' : 'บันทึก'}
          </button>
        </div>
      </form>
    </div>
  );
}
