import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { cleanItem, setItemGroups } from '@/lib/items';

export async function POST(req) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const body = await req.json();
  const item = cleanItem(body);
  if (!item.name || !item.category_id) {
    return Response.json({ error: 'กรุณาใส่ชื่อเมนูและเลือกหมวด' }, { status: 400 });
  }
  const sb = db();
  const { data, error } = await sb.from('menu_items').insert(item).select().single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  try {
    if (Array.isArray(body.group_ids)) await setItemGroups(sb, data.id, body.group_ids);
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
  return Response.json({ item: data });
}
