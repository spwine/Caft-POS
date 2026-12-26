import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { saveChoices } from '@/lib/optionGroups';

export const dynamic = 'force-dynamic';

export async function GET() {
  const deny = await requireAdmin();
  if (deny) return deny;
  const sb = db();
  const [g, c, lk] = await Promise.all([
    sb.from('option_groups').select('*').order('sort').order('id'),
    sb.from('option_choices').select('*').order('sort').order('id'),
    sb.from('menu_item_option_groups').select('group_id'),
  ]);
  const used = new Map();
  for (const l of lk.data || []) used.set(l.group_id, (used.get(l.group_id) || 0) + 1);
  const groups = (g.data || []).map((x) => ({
    ...x,
    used_by: used.get(x.id) || 0,
    choices: (c.data || []).filter((ch) => ch.group_id === x.id),
  }));
  return Response.json({ groups });
}

export async function POST(req) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const body = await req.json();
  const name = String(body.name || '').trim().slice(0, 40);
  if (!name) return Response.json({ error: 'กรุณาใส่ชื่อชุดตัวเลือก' }, { status: 400 });
  const sb = db();
  const { data: g, error } = await sb
    .from('option_groups')
    .insert({ name, multi: !!body.multi, required: body.required !== false })
    .select()
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  try {
    await saveChoices(sb, g.id, body.choices);
  } catch (e) {
    await sb.from('option_groups').delete().eq('id', g.id);
    return Response.json({ error: e.message }, { status: 400 });
  }
  return Response.json({ id: g.id });
}
