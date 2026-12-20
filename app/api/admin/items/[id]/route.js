import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { cleanItem } from '@/lib/items';

export async function PATCH(req, { params }) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const { id } = await params;
  const patch = cleanItem(await req.json());
  const { error } = await db().from('menu_items').update(patch).eq('id', id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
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
