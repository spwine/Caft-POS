import generatePayload from 'promptpay-qr';
import { db } from '@/lib/supabase';
import { getLineUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  const { id } = await params;
  const user = await getLineUser(req);
  if (!user) return Response.json({ error: 'กรุณาเข้าสู่ระบบผ่าน LINE' }, { status: 401 });

  const sb = db();
  const { data: order } = await sb
    .from('orders')
    .select('id,order_no,customer_name,location,note,total,status,slip_path,created_at,line_user_id,order_items(name,option,options,note,unit_price,qty)')
    .eq('id', id)
    .maybeSingle();
  if (!order || order.line_user_id !== user.id) {
    return Response.json({ error: 'ไม่พบออเดอร์' }, { status: 404 });
  }

  let qr_payload = null;
  if (order.status === 'pending_payment') {
    const { data: s } = await sb.from('settings').select('promptpay_id').eq('id', 1).single();
    if (s?.promptpay_id) qr_payload = generatePayload(s.promptpay_id, { amount: Number(order.total) });
  }
  const { line_user_id, slip_path, ...rest } = order;
  return Response.json({ ...rest, has_slip: !!slip_path, qr_payload });
}
