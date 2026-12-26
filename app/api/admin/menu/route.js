import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const deny = await requireAdmin();
  if (deny) return deny;
  const sb = db();
  const [c, i, g, lk] = await Promise.all([
    sb.from('categories').select('*').order('sort').order('id'),
    sb.from('menu_items').select('*').order('sort').order('id'),
    sb.from('option_groups').select('id,name').order('sort').order('id'),
    sb.from('menu_item_option_groups').select('item_id,group_id'),
  ]);
  const idsByItem = new Map();
  for (const l of lk.data || []) {
    if (!idsByItem.has(l.item_id)) idsByItem.set(l.item_id, []);
    idsByItem.get(l.item_id).push(l.group_id);
  }
  const items = (i.data || []).map(({ options, ...it }) => ({ ...it, group_ids: idsByItem.get(it.id) || [] }));
  return Response.json({ categories: c.data || [], items, groups: g.data || [] });
}
