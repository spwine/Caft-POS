import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { pushText } from '@/lib/line';
import { bkkDate } from '@/lib/util';

const ALLOWED = ['pending_payment', 'preparing', 'ready', 'completed', 'cancelled'];

export async function PATCH(req, { params }) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const { id } = await params;
  const { status } = await req.json();
  if (!ALLOWED.includes(status)) return Response.json({ error: 'สถานะไม่ถูกต้อง' }, { status: 400 });

  const sb = db();
  const { data: order } = await sb
    .from('orders')
    .select('id,order_no,total,status,line_user_id,customer_name')
    .eq('id', id)
    .maybeSingle();
  if (!order) return Response.json({ error: 'ไม่พบออเดอร์' }, { status: 404 });

  const patch = { status, updated_at: new Date().toISOString() };
  if (status === 'pending_payment') patch.slip_path = null; // สลิปไม่ถูกต้อง ให้ลูกค้าแนบใหม่

  const { error } = await sb.from('orders').update(patch).eq('id', id);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  // ยืนยันรับเงิน -> บันทึกรายรับอัตโนมัติ (order_id unique กันซ้ำ)
  if (status === 'preparing') {
    await sb.from('ledger').upsert(
      {
        entry_date: bkkDate(),
        kind: 'income',
        source: 'pos',
        category: 'ขายหน้าร้าน',
        amount: order.total,
        orders_count: 1,
        note: `ออเดอร์ #${order.order_no}`,
        order_id: order.id,
      },
      { onConflict: 'order_id', ignoreDuplicates: true }
    );
  }
  if (status === 'cancelled' || status === 'pending_payment') {
    await sb.from('ledger').delete().eq('order_id', order.id);
  }

  // แจ้งลูกค้า (push นับโควตา OA)
  // ออเดอร์กลุ่ม (group:...) ไม่มี LINE userId ปลายทาง จึงไม่ push
  const isGroup = order.line_user_id.startsWith('group:');
  if (!isGroup && process.env.NOTIFY_CUSTOMER !== 'false' && order.status !== status) {
    if (status === 'ready') {
      await pushText(order.line_user_id, `☕ ออเดอร์ #${order.order_no} พร้อมรับแล้วครับ 🐾\nขอบคุณที่อุดหนุน CAFT นะครับ`);
    } else if (status === 'pending_payment') {
      await pushText(order.line_user_id, `ออเดอร์ #${order.order_no}: ร้านตรวจสลิปไม่ผ่าน รบกวนแนบสลิปใหม่ในหน้าออเดอร์อีกครั้งนะครับ`);
    } else if (status === 'cancelled') {
      await pushText(order.line_user_id, `ออเดอร์ #${order.order_no} ถูกยกเลิก หากมีข้อสงสัยทักแชทร้านได้เลยครับ`);
    }
  }
  return Response.json({ ok: true });
}
