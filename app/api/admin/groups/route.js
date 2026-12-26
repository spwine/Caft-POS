import crypto from 'crypto';
import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // ตัดตัวที่สับสน (i l o 0 1)
const newCode = () =>
  Array.from(crypto.randomBytes(8), (b) => ALPHABET[b % ALPHABET.length]).join('');

export async function GET() {
  const deny = await requireAdmin();
  if (deny) return deny;
  const sb = db();
  const { data: groups, error } = await sb
    .from('group_orders')
    .select('id,code,title,location,note,status,order_id,created_at')
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const ids = (groups || []).map((g) => g.id);
  const { data: items } = ids.length
    ? await sb.from('group_order_items').select('group_id,line_user_id,unit_price,qty').in('group_id', ids)
    : { data: [] };
  const out = (groups || []).map((g) => {
    const rows = (items || []).filter((i) => i.group_id === g.id);
    return {
      ...g,
      lines: rows.length,
      cups: rows.reduce((s, i) => s + i.qty, 0),
      members: new Set(rows.map((i) => i.line_user_id)).size,
      total: rows.reduce((s, i) => s + Number(i.unit_price) * i.qty, 0),
    };
  });
  return Response.json({ groups: out });
}

export async function POST(req) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const b = await req.json();
  const title = String(b.title || '').trim().slice(0, 60);
  if (!title) return Response.json({ error: 'กรุณาตั้งชื่อออเดอร์กลุ่ม' }, { status: 400 });
  const sb = db();
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await sb
      .from('group_orders')
      .insert({
        code: newCode(),
        title,
        location: String(b.location || '').trim().slice(0, 120),
        note: String(b.note || '').trim().slice(0, 200),
      })
      .select('id,code')
      .single();
    if (!error) return Response.json({ group: data });
    if (error.code !== '23505') return Response.json({ error: error.message }, { status: 500 }); // ชนกันค่อยสุ่มใหม่
  }
  return Response.json({ error: 'สร้างรหัสไม่สำเร็จ ลองใหม่อีกครั้ง' }, { status: 500 });
}
