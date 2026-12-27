import { db } from '@/lib/supabase';
import { getLineUser } from '@/lib/auth';
import { priceLines } from '@/lib/shop';

export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => Response.json({ error }, { status });

export async function POST(req, { params }) {
  const { code } = await params;
  const user = await getLineUser(req);
  if (!user) return bad('กรุณาเข้าสู่ระบบผ่าน LINE', 401);

  const sb = db();
  const { data: group } = await sb.from('group_orders').select('id,status').eq('code', code).maybeSingle();
  if (!group) return bad('ไม่พบออเดอร์กลุ่มนี้', 404);
  if (group.status !== 'open') return bad('ออเดอร์กลุ่มนี้ปิดรับเมนูแล้ว');

  const body = await req.json().catch(() => ({}));
  const priced = await priceLines(sb, [{ item_id: body.item_id, choices: body.choices, qty: body.qty, note: body.note }]);
  if (priced.error) return bad(priced.error);

  const { count: mine } = await sb
    .from('group_order_items')
    .select('id', { count: 'exact', head: true })
    .eq('group_id', group.id)
    .eq('line_user_id', user.id);
  if ((mine || 0) >= 15) return bad('เพิ่มได้คนละไม่เกิน 15 รายการ');
  const { count: all } = await sb
    .from('group_order_items')
    .select('id', { count: 'exact', head: true })
    .eq('group_id', group.id);
  if ((all || 0) >= 150) return bad('ออเดอร์กลุ่มนี้มีรายการครบแล้ว');

  const l = priced.lines[0];
  const { error } = await sb.from('group_order_items').insert({
    group_id: group.id,
    line_user_id: user.id,
    member_name: (user.name || 'เพื่อนร่วมงาน').slice(0, 40),
    item_id: l.item_id,
    name: l.name,
    options: l.options,
    unit_price: l.unit_price,
    qty: l.qty,
    note: l.note,
  });
  if (error) return bad('เพิ่มรายการไม่สำเร็จ', 500);
  return Response.json({ ok: true });
}
