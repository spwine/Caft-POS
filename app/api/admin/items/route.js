import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { cleanItem } from '@/lib/items';

export async function POST(req) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const item = cleanItem(await req.json());
  if (!item.name || !item.category_id) {
    return Response.json({ error: 'กรุณาใส่ชื่อเมนูและเลือกหมวด' }, { status: 400 });
  }
  const { data, error } = await db().from('menu_items').insert(item).select().single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ item: data });
}
