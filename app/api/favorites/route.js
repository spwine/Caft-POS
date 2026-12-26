import { db } from '@/lib/supabase';
import { getLineUser } from '@/lib/auth';
import { loadRules, priceLine } from '@/lib/shop';

export const dynamic = 'force-dynamic';

// เมนูประจำของลูกค้าแต่ละคน: นับจากออเดอร์ที่เคยสั่ง (ไม่รวมที่ยกเลิก) แยกตามเมนู + ตัวเลือกที่เลือก
export async function GET(req) {
  const user = await getLineUser(req);
  if (!user) return Response.json({ error: 'กรุณาเข้าสู่ระบบผ่าน LINE' }, { status: 401 });
  const sb = db();

  const { data: orders, error } = await sb
    .from('orders')
    .select('created_at,order_items(item_id,name,options)')
    .eq('line_user_id', user.id)
    .neq('status', 'cancelled')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) return Response.json({ favorites: [] });

  const stats = new Map();
  for (const o of orders || []) {
    const seen = new Set();
    for (const it of o.order_items || []) {
      if (!it.item_id) continue;
      const choiceIds = (Array.isArray(it.options) ? it.options : []).map((x) => x.choice_id).filter(Boolean).sort((a, b) => a - b);
      const key = `${it.item_id}|${choiceIds.join(',')}`;
      if (seen.has(key)) continue; // นับต่อออเดอร์ ไม่นับซ้ำในออเดอร์เดียวกัน
      seen.add(key);
      const s = stats.get(key) || { item_id: it.item_id, choiceIds, count: 0, last: o.created_at };
      s.count += 1;
      stats.set(key, s);
    }
  }

  const ranked = [...stats.values()].sort((a, b) => b.count - a.count || (a.last < b.last ? 1 : -1)).slice(0, 12);
  if (ranked.length === 0) return Response.json({ favorites: [] });

  // คำนวณราคาใหม่จากเมนูปัจจุบัน และตัดรายการที่ใช้ไม่ได้แล้ว (หมด/ตัวเลือกเปลี่ยน)
  const rules = await loadRules(sb, ranked.map((r) => r.item_id));
  const favorites = [];
  for (const r of ranked) {
    const p = priceLine(rules, { item_id: r.item_id, choices: r.choiceIds, qty: 1 });
    if (p.error) continue;
    const base = Number(rules.items.get(r.item_id).price);
    favorites.push({
      item_id: r.item_id,
      name: p.line.name,
      base_price: base,
      unit_price: p.line.unit_price,
      choices: p.line.options.map((o) => ({ id: o.choice_id, group: o.group, name: o.name, extra: o.extra })),
      count: r.count,
    });
    if (favorites.length >= 6) break;
  }
  return Response.json({ favorites });
}
