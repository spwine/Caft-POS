import { db } from '@/lib/supabase';
import { getLineUser } from '@/lib/auth';

export async function DELETE(req, { params }) {
  const { code, itemId } = await params;
  const user = await getLineUser(req);
  if (!user) return Response.json({ error: 'กรุณาเข้าสู่ระบบผ่าน LINE' }, { status: 401 });

  const sb = db();
  const { data: group } = await sb.from('group_orders').select('id,status').eq('code', code).maybeSingle();
  if (!group) return Response.json({ error: 'ไม่พบออเดอร์กลุ่มนี้' }, { status: 404 });
  if (group.status !== 'open') return Response.json({ error: 'ออเดอร์กลุ่มนี้ปิดรับเมนูแล้ว' }, { status: 400 });

  await sb
    .from('group_order_items')
    .delete()
    .eq('id', itemId)
    .eq('group_id', group.id)
    .eq('line_user_id', user.id); // ลบได้เฉพาะรายการของตัวเอง
  return Response.json({ ok: true });
}
