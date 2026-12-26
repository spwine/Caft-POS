export function cleanItem(b) {
  const out = {};
  if (b.category_id !== undefined) out.category_id = Number(b.category_id);
  if (typeof b.name === 'string') out.name = b.name.trim().slice(0, 80);
  if (typeof b.description === 'string') out.description = b.description.slice(0, 300);
  if (b.price !== undefined) out.price = Math.max(0, Number(b.price) || 0);
  if (b.image_url !== undefined) out.image_url = b.image_url || null;
  if (typeof b.is_available === 'boolean') out.is_available = b.is_available;
  if (b.sort !== undefined) out.sort = Number(b.sort) || 0;
  return out;
}

// แทนที่ชุดตัวเลือกที่ผูกกับเมนู
export async function setItemGroups(sb, itemId, groupIds) {
  const ids = [...new Set((groupIds || []).map(Number).filter(Boolean))];
  await sb.from('menu_item_option_groups').delete().eq('item_id', itemId);
  if (ids.length) {
    const { error } = await sb.from('menu_item_option_groups').insert(ids.map((g) => ({ item_id: itemId, group_id: g })));
    if (error) throw new Error(error.message);
  }
}
