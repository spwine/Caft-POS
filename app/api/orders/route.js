import { db } from '@/lib/supabase';
import { getLineUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => Response.json({ error }, { status });

export async function POST(req) {
  const user = await getLineUser(req);
  if (!user) return bad('กรุณาเข้าสู่ระบบผ่าน LINE', 401);

  let body;
  try {
    body = await req.json();
  } catch {
    return bad('ข้อมูลไม่ถูกต้อง');
  }
  const sb = db();

  const { data: settings } = await sb.from('settings').select('is_open,closed_message').eq('id', 1).single();
  if (!settings?.is_open) return bad(settings?.closed_message || 'ร้านปิดอยู่ตอนนี้');

  const items = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
  if (items.length === 0) return bad('ยังไม่ได้เลือกเมนู');

  const ids = [...new Set(items.map((i) => Number(i.item_id)).filter(Boolean))];
  const { data: menu } = await sb.from('menu_items').select('*').in('id', ids);
  const byId = new Map((menu || []).map((m) => [m.id, m]));

  // คำนวณราคาจากฐานข้อมูลเสมอ ไม่เชื่อราคาจากฝั่งลูกค้า
  const lines = [];
  for (const it of items) {
    const m = byId.get(Number(it.item_id));
    if (!m) return bad('ไม่พบเมนูบางรายการ');
    if (!m.is_available) return bad(`${m.name} หมดชั่วคราว`);
    const qty = Math.min(20, Math.max(1, parseInt(it.qty, 10) || 1));
    let opt = null;
    if (it.option) {
      opt = (m.options || []).find((o) => o.name === it.option);
      if (!opt) return bad(`ตัวเลือกของ ${m.name} ไม่ถูกต้อง`);
    }
    lines.push({
      item_id: m.id,
      name: m.name,
      option: opt?.name || null,
      unit_price: Number(m.price) + Number(opt?.extra || 0),
      qty,
    });
  }
  const total = lines.reduce((s, l) => s + l.unit_price * l.qty, 0);

  const { data: order, error } = await sb
    .from('orders')
    .insert({
      line_user_id: user.id,
      customer_name: String(body.name || user.name || 'ลูกค้า').slice(0, 50),
      location: String(body.location || '').slice(0, 100),
      note: String(body.note || '').slice(0, 200),
      total,
    })
    .select('id')
    .single();
  if (error) return bad('สร้างออเดอร์ไม่สำเร็จ', 500);

  const { error: e2 } = await sb.from('order_items').insert(lines.map((l) => ({ ...l, order_id: order.id })));
  if (e2) {
    await sb.from('orders').delete().eq('id', order.id);
    return bad('สร้างออเดอร์ไม่สำเร็จ', 500);
  }
  return Response.json({ id: order.id });
}
