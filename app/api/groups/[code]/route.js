import { db } from '@/lib/supabase';
import { getLineUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  const { code } = await params;
  const user = await getLineUser(req);
  if (!user) return Response.json({ error: 'กรุณาเข้าสู่ระบบผ่าน LINE' }, { status: 401 });

  const sb = db();
  const { data: group } = await sb
    .from('group_orders')
    .select('id,code,title,location,note,status')
    .eq('code', code)
    .maybeSingle();
  if (!group || group.status === 'cancelled') return Response.json({ error: 'ไม่พบออเดอร์กลุ่มนี้' }, { status: 404 });

  const { data: rows } = await sb
    .from('group_order_items')
    .select('id,line_user_id,member_name,name,options,unit_price,qty,note')
    .eq('group_id', group.id)
    .order('id');
  const items = (rows || []).map(({ line_user_id, ...r }) => ({ ...r, mine: line_user_id === user.id }));
  const total = items.reduce((s, i) => s + Number(i.unit_price) * i.qty, 0);
  const { id, ...pub } = group;
  return Response.json({ group: pub, items, total });
}
