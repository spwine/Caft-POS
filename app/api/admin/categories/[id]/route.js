import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';

export async function PATCH(req, { params }) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const { id } = await params;
  const body = await req.json();
  const patch = {};
  if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim().slice(0, 60);
  if (body.sort !== undefined) patch.sort = Number(body.sort) || 0;
  const { error } = await db().from('categories').update(patch).eq('id', id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}

export async function DELETE(_req, { params }) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const { id } = await params;
  const { error } = await db().from('categories').delete().eq('id', id);
  if (error) return Response.json({ error: 'ลบไม่ได้ ให้ลบหรือย้ายเมนูในหมวดนี้ก่อน' }, { status: 400 });
  return Response.json({ ok: true });
}
