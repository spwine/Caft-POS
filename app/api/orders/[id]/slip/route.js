import { db } from '@/lib/supabase';
import { getLineUser } from '@/lib/auth';
import { notifyOwner } from '@/lib/line';
import { baht, optText, noteText } from '@/lib/util';

export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => Response.json({ error }, { status });

export async function POST(req, { params }) {
  const { id } = await params;
  const user = await getLineUser(req);
  if (!user) return bad('กรุณาเข้าสู่ระบบผ่าน LINE', 401);

  const sb = db();
  const { data: order } = await sb
    .from('orders')
    .select('id,order_no,customer_name,location,note,total,status,line_user_id,order_items(name,option,options,note,qty)')
    .eq('id', id)
    .maybeSingle();
  if (!order || order.line_user_id !== user.id) return bad('ไม่พบออเดอร์', 404);
  if (!['pending_payment', 'slip_uploaded'].includes(order.status)) return bad('ออเดอร์นี้ไม่รับสลิปแล้ว');

  const fd = await req.formData();
  const file = fd.get('file');
  if (!file || typeof file === 'string') return bad('ไม่พบไฟล์');
  if (!file.type.startsWith('image/')) return bad('แนบได้เฉพาะรูปภาพ');
  if (file.size > 4 * 1024 * 1024) return bad('ไฟล์ใหญ่เกิน 4MB');

  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
  const path = `${id}/${Date.now()}.${ext}`;
  const { error: upErr } = await sb.storage
    .from('slips')
    .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type });
  if (upErr) return bad('อัปโหลดสลิปไม่สำเร็จ', 500);

  await sb
    .from('orders')
    .update({ slip_path: path, status: 'slip_uploaded', updated_at: new Date().toISOString() })
    .eq('id', id);

  const lines = order.order_items
    .map((i) => `• ${i.name}${optText(i) ? ` (${optText(i)})` : ''} x${i.qty}${noteText(i)}`)
    .join('\n');
  await notifyOwner(
    `🔔 ออเดอร์ใหม่ #${order.order_no} — ${baht(order.total)}\n` +
      `${order.customer_name}${order.location ? ` | ${order.location}` : ''}\n${lines}` +
      `${order.note ? `\n📝 ${order.note}` : ''}\n\nตรวจสลิป: ${process.env.APP_URL || ''}/admin/orders`
  );
  return Response.json({ ok: true });
}
