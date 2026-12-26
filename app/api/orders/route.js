import { db } from '@/lib/supabase';
import { getLineUser } from '@/lib/auth';
import { priceLines } from '@/lib/shop';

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

  // ที่อยู่จัดส่งมาจากโปรไฟล์ในฐานข้อมูล
  const { data: profile } = await sb.from('customers').select('name,building,room').eq('line_user_id', user.id).maybeSingle();
  if (!profile?.building) return bad('กรุณาตั้งค่าที่อยู่จัดส่งก่อนสั่ง');

  const items = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
  if (items.length === 0) return bad('ยังไม่ได้เลือกเมนู');

  const priced = await priceLines(
    sb,
    items.map((i) => ({ item_id: i.item_id, choices: i.choices, qty: i.qty }))
  );
  if (priced.error) return bad(priced.error);
  const total = priced.lines.reduce((s, l) => s + l.unit_price * l.qty, 0);

  const { data: order, error } = await sb
    .from('orders')
    .insert({
      line_user_id: user.id,
      customer_name: profile.name || user.name || 'ลูกค้า',
      location: `${profile.building} ${profile.room}`.trim(),
      note: String(body.note || '').slice(0, 200),
      total,
    })
    .select('id')
    .single();
  if (error) return bad('สร้างออเดอร์ไม่สำเร็จ', 500);

  const { error: e2 } = await sb
    .from('order_items')
    .insert(priced.lines.map((l) => ({ ...l, option: null, order_id: order.id })));
  if (e2) {
    await sb.from('orders').delete().eq('id', order.id);
    return bad('สร้างออเดอร์ไม่สำเร็จ', 500);
  }
  return Response.json({ id: order.id });
}
