import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { cleanItem, setItemGroups } from '@/lib/items';

export async function PATCH(req, { params }) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const { id } = await params;
  const body = await req.json();
  const patch = cleanItem(body);
  const sb = db();
  if (Object.keys(patch).length) {
    const { error } = await sb.from('menu_items').update(patch).eq('id', id);
    if (error) return Response.json({ error: error.message }, { status: 500 });
  }
  try {
    if (Array.isArray(body.group_ids)) await setItemGroups(sb, id, body.group_ids);
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
  return Response.json({ ok: true });
}

export async function DELETE(_req, { params }) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const { id } = await params;
  const { error } = await db().from('menu_items').delete().eq('id', id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
