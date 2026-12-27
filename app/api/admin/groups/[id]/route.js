import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { bkkDate } from '@/lib/util';

export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => Response.json({ error }, { status });

async function load(sb, id) {
  const { data: group } = await sb.from('group_orders').select('*').eq('id', id).maybeSingle();
  if (!group) return {};
  const { data: items } = await sb.from('group_order_items').select('*').eq('group_id', id).order('id');
  return { group, items: items || [] };
}

export async function GET(_req, { params }) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const { id } = await params;
  const { group, items } = await load(db(), id);
  if (!group) return bad('ไม่พบออเดอร์กลุ่ม', 404);
  const members = new Map();
  for (const i of items) {
    const m = members.get(i.line_user_id) || { name: i.member_name, items: [], total: 0 };
    m.items.push({ id: i.id, name: i.name, options: i.options, note: i.note, qty: i.qty, unit_price: Number(i.unit_price) });
    m.total += Number(i.unit_price) * i.qty;
    members.set(i.line_user_id, m);
  }
  const total = items.reduce((s, i) => s + Number(i.unit_price) * i.qty, 0);
  return Response.json({ group, members: [...members.values()], total });
}

// action: close | reopen | cancel | submit  (เฉพาะแอดมินเท่านั้น)
export async function PATCH(req, { params }) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const { id } = await params;
  const { action } = await req.json();
  const sb = db();
  const { group, items } = await load(sb, id);
  if (!group) return bad('ไม่พบออเดอร์กลุ่ม', 404);

  if (group.status === 'submitted' || group.status === 'cancelled') {
    return bad('ออเดอร์กลุ่มนี้จบแล้ว แก้ไขไม่ได้');
  }

  if (action === 'close' || action === 'reopen' || action === 'cancel') {
    const status = { close: 'closed', reopen: 'open', cancel: 'cancelled' }[action];
    await sb.from('group_orders').update({ status }).eq('id', id);
    return Response.json({ ok: true });
  }

  if (action === 'submit') {
    if (items.length === 0) return bad('ยังไม่มีรายการในออเดอร์กลุ่มนี้');
    const total = items.reduce((s, i) => s + Number(i.unit_price) * i.qty, 0);

    // ส่งเข้าร้านเป็นออเดอร์เดียว: ข้ามขั้นตอนชำระผ่าน PromptPay เข้าสถานะ "กำลังทำ" ทันที
    const { data: order, error } = await sb
      .from('orders')
      .insert({
        line_user_id: `group:${group.code}`,
        customer_name: group.title,
        location: group.location,
        note: group.note,
        total,
        status: 'preparing',
      })
      .select('id,order_no')
      .single();
    if (error) return bad('สร้างออเดอร์ไม่สำเร็จ', 500);

    const { error: e2 } = await sb.from('order_items').insert(
      items.map((i) => ({
        order_id: order.id,
        item_id: i.item_id,
        name: i.name,
        option: null,
        options: i.options,
        unit_price: i.unit_price,
        qty: i.qty,
        note: i.note || '',
        member: i.member_name,
      }))
    );
    if (e2) {
      await sb.from('orders').delete().eq('id', order.id);
      return bad('สร้างออเดอร์ไม่สำเร็จ', 500);
    }

    await sb.from('ledger').upsert(
      {
        entry_date: bkkDate(),
        kind: 'income',
        source: 'pos',
        category: 'ขายหน้าร้าน',
        amount: total,
        orders_count: 1,
        note: `ออเดอร์กลุ่ม #${order.order_no} (${group.title})`,
        order_id: order.id,
      },
      { onConflict: 'order_id', ignoreDuplicates: true }
    );
    await sb.from('group_orders').update({ status: 'submitted', order_id: order.id }).eq('id', id);
    return Response.json({ ok: true, order_no: order.order_no });
  }

  return bad('คำสั่งไม่ถูกต้อง');
}
