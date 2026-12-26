import { db } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const sb = db();
    const [s, c, i, g, ch, lk] = await Promise.all([
      sb.from('settings').select('shop_name,is_open,closed_message').eq('id', 1).single(),
      sb.from('categories').select('*').order('sort').order('id'),
      sb.from('menu_items').select('*').order('sort').order('id'),
      sb.from('option_groups').select('*').order('sort').order('id'),
      sb.from('option_choices').select('*').eq('is_available', true).order('sort').order('id'),
      sb.from('menu_item_option_groups').select('item_id,group_id'),
    ]);
    const err = s.error || c.error || i.error || g.error || ch.error || lk.error;
    if (err) {
      console.error('menu error', err);
      return Response.json({ error: 'โหลดเมนูไม่สำเร็จ' }, { status: 500 });
    }

    const choicesByGroup = new Map();
    for (const x of ch.data) {
      if (!choicesByGroup.has(x.group_id)) choicesByGroup.set(x.group_id, []);
      choicesByGroup.get(x.group_id).push({ id: x.id, name: x.name, extra: Number(x.extra), is_default: x.is_default });
    }
    const groupById = new Map(
      g.data.map((x) => [
        x.id,
        { id: x.id, name: x.name, multi: x.multi, required: x.required, choices: choicesByGroup.get(x.id) || [] },
      ])
    );
    const groupsByItem = new Map();
    for (const l of lk.data) {
      const grp = groupById.get(l.group_id);
      if (!grp) continue;
      if (!groupsByItem.has(l.item_id)) groupsByItem.set(l.item_id, []);
      groupsByItem.get(l.item_id).push(grp);
    }
    // เรียงชุดตัวเลือกตามลำดับของ option_groups
    const order = new Map(g.data.map((x, idx) => [x.id, idx]));

    const items = i.data.map(({ options, ...it }) => ({
      ...it,
      groups: (groupsByItem.get(it.id) || []).sort((a, b) => order.get(a.id) - order.get(b.id)),
    }));
    const categories = c.data
      .map((cat) => ({ ...cat, items: items.filter((it) => it.category_id === cat.id) }))
      .filter((cat) => cat.items.length > 0);
    return Response.json({ settings: s.data, categories });
  } catch (e) {
    console.error('menu exception', e);
    return Response.json({ error: 'โหลดเมนูไม่สำเร็จ' }, { status: 500 });
  }
}
