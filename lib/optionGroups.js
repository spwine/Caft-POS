// บันทึกตัวเลือกของชุด: แถวที่มี id = แก้ไข, ไม่มี id = เพิ่มใหม่, id ที่หายไป = ลบ
// (คงรหัสตัวเลือกเดิมไว้ เพื่อให้ตะกร้า/เมนูประจำที่อ้างรหัสเดิมไม่พัง)
export async function saveChoices(sb, groupId, input) {
  const rows = (Array.isArray(input) ? input : [])
    .map((c, i) => ({
      id: c.id ? Number(c.id) : null,
      name: String(c.name || '').trim().slice(0, 40),
      extra: Math.max(0, Number(c.extra) || 0),
      is_default: !!c.is_default,
      is_available: c.is_available !== false,
      sort: i,
    }))
    .filter((c) => c.name);
  if (rows.length === 0) throw new Error('ต้องมีตัวเลือกอย่างน้อย 1 อย่าง');

  const { data: existing } = await sb.from('option_choices').select('id').eq('group_id', groupId);
  const keep = new Set(rows.filter((r) => r.id).map((r) => r.id));
  const remove = (existing || []).map((e) => e.id).filter((id) => !keep.has(id));
  if (remove.length) await sb.from('option_choices').delete().in('id', remove);

  const own = new Set((existing || []).map((e) => e.id));
  for (const r of rows) {
    const { id, ...rest } = r;
    if (id && own.has(id)) {
      const { error } = await sb.from('option_choices').update(rest).eq('id', id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await sb.from('option_choices').insert({ ...rest, group_id: groupId });
      if (error) throw new Error(error.message);
    }
  }
}
