// กฎราคา/ตัวเลือก ใช้ร่วมกันทั้งออเดอร์ปกติ, group order และเมนูประจำ
// ราคาคำนวณจากฐานข้อมูลเสมอ ไม่เชื่อราคาจากฝั่งลูกค้า

export async function getBuildings(sb) {
  const { data } = await sb.from('settings').select('buildings').eq('id', 1).single();
  const b = Array.isArray(data?.buildings) ? data.buildings.filter(Boolean) : [];
  return b.length ? b : ['ตึก A', 'ตึก B'];
}

export async function loadRules(sb, itemIds) {
  const ids = [...new Set(itemIds.map(Number).filter(Boolean))];
  const rules = { items: new Map(), links: new Map(), choices: new Map() };
  if (ids.length === 0) return rules;

  const [it, lk] = await Promise.all([
    sb.from('menu_items').select('id,name,price,is_available').in('id', ids),
    sb.from('menu_item_option_groups').select('item_id,group_id').in('item_id', ids),
  ]);
  const groupIds = [...new Set((lk.data || []).map((l) => l.group_id))];
  let groups = [];
  let choices = [];
  if (groupIds.length) {
    const [g, c] = await Promise.all([
      sb.from('option_groups').select('*').in('id', groupIds),
      sb.from('option_choices').select('*').in('group_id', groupIds),
    ]);
    groups = g.data || [];
    choices = c.data || [];
  }
  const groupMap = new Map(groups.map((g) => [g.id, g]));
  rules.items = new Map((it.data || []).map((i) => [i.id, i]));
  rules.choices = new Map(choices.map((c) => [c.id, c]));
  for (const l of lk.data || []) {
    const g = groupMap.get(l.group_id);
    if (!g) continue;
    if (!rules.links.has(l.item_id)) rules.links.set(l.item_id, []);
    rules.links.get(l.item_id).push(g);
  }
  for (const arr of rules.links.values()) arr.sort((a, b) => a.sort - b.sort || a.id - b.id);
  return rules;
}

// input = { item_id, choices: [choice_id...], qty }
// คืน { line } หรือ { error }
export function priceLine(rules, input) {
  const item = rules.items.get(Number(input.item_id));
  if (!item) return { error: 'ไม่พบเมนูบางรายการ' };
  if (!item.is_available) return { error: `${item.name} หมดชั่วคราว` };

  const qty = Math.min(20, Math.max(1, parseInt(input.qty, 10) || 1));
  const groups = rules.links.get(item.id) || [];
  const picked = [...new Set((Array.isArray(input.choices) ? input.choices : []).map(Number))].filter(Boolean);

  const byGroup = new Map();
  for (const cid of picked) {
    const c = rules.choices.get(cid);
    const g = c && groups.find((x) => x.id === c.group_id);
    if (!c || !g) return { error: `ตัวเลือกของ ${item.name} ไม่ถูกต้อง` };
    if (!c.is_available) return { error: `${c.name} หมดชั่วคราว` };
    if (!byGroup.has(g.id)) byGroup.set(g.id, []);
    byGroup.get(g.id).push(c);
  }

  const options = [];
  for (const g of groups) {
    const cs = (byGroup.get(g.id) || []).sort((a, b) => a.sort - b.sort || a.id - b.id);
    if (g.required && cs.length === 0) return { error: `กรุณาเลือก ${g.name} ของ ${item.name}` };
    if (!g.multi && cs.length > 1) return { error: `${g.name} เลือกได้อย่างเดียว` };
    for (const c of cs) {
      options.push({ group_id: g.id, choice_id: c.id, group: g.name, name: c.name, extra: Number(c.extra) });
    }
  }
  const unit = Number(item.price) + options.reduce((s, o) => s + o.extra, 0);
  const note = String(input.note || '').trim().slice(0, 100);
  return { line: { item_id: item.id, name: item.name, options, unit_price: unit, qty, note } };
}

// ตรวจหลายรายการพร้อมกัน คืน { lines } หรือ { error }
export async function priceLines(sb, inputs) {
  const rules = await loadRules(sb, inputs.map((i) => i.item_id));
  const lines = [];
  for (const input of inputs) {
    const r = priceLine(rules, input);
    if (r.error) return { error: r.error };
    lines.push(r.line);
  }
  return { lines, rules };
}
