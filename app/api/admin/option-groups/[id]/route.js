import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { saveChoices } from '@/lib/optionGroups';

export async function PUT(req, { params }) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const { id } = await params;
  const body = await req.json();
  const name = String(body.name || '').trim().slice(0, 40);
  if (!name) return Response.json({ error: 'กรุณาใส่ชื่อชุดตัวเลือก' }, { status: 400 });
  const sb = db();
  const { error } = await sb
    .from('option_groups')
    .update({ name, multi: !!body.multi, required: body.required !== false })
    .eq('id', id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  try {
    await saveChoices(sb, Number(id), body.choices);
  } catch (e) {
    return Response.json({ error: e.message }, { status: 400 });
  }
  return Response.json({ ok: true });
}

export async function DELETE(_req, { params }) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const { id } = await params;
  const { error } = await db().from('option_groups').delete().eq('id', id); // ลบแล้วหลุดจากทุกเมนูอัตโนมัติ
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
