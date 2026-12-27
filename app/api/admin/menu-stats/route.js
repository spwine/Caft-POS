import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { bkkDate, bkkDayStartISO, daysAgoDate } from '@/lib/util';

export const dynamic = 'force-dynamic';

// ยอดสั่งต่อเมนู: นับเฉพาะออเดอร์ที่ยืนยันรับเงินแล้ว (กำลังทำ/พร้อมรับ/เสร็จสิ้น)
export async function GET(req) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const range = new URL(req.url).searchParams.get('range') || 'today';
  const today = bkkDate();
  const startDate = range === 'month' ? `${today.slice(0, 7)}-01` : range === '7d' ? daysAgoDate(6) : today;

  const sb = db();
  const agg = new Map();
  const PAGE = 1000;
  for (let from = 0; from < PAGE * 20; from += PAGE) {
    const { data, error } = await sb
      .from('order_items')
      .select('name,qty,unit_price,orders!inner(status,created_at)')
      .in('orders.status', ['preparing', 'ready', 'completed'])
      .gte('orders.created_at', bkkDayStartISO(startDate))
      .order('id')
      .range(from, from + PAGE - 1);
    if (error) return Response.json({ error: error.message }, { status: 500 });
    for (const r of data) {
      const a = agg.get(r.name) || { name: r.name, qty: 0, revenue: 0, shop: 0, delivery: 0 };
      a.qty += r.qty;
      a.shop += r.qty;
      a.revenue += Number(r.unit_price) * r.qty;
      agg.set(r.name, a);
    }
    if (data.length < PAGE) break;
  }

  // ยอดสั่งต่อเมนูที่แอดมินกรอกเองจากรายรับ delivery (ไม่มีราคาต่อเมนู จึงนับเป็นจำนวนอย่างเดียว)
  const { data: led, error: le } = await sb
    .from('ledger')
    .select('items')
    .eq('kind', 'income')
    .neq('source', 'pos')
    .gte('entry_date', startDate)
    .lte('entry_date', today);
  if (le) return Response.json({ error: le.message }, { status: 500 });
  for (const row of led || []) {
    for (const it of Array.isArray(row.items) ? row.items : []) {
      const q = Number(it.qty) || 0;
      if (!it.name || q <= 0) continue;
      const a = agg.get(it.name) || { name: it.name, qty: 0, revenue: 0, shop: 0, delivery: 0 };
      a.qty += q;
      a.delivery += q;
      agg.set(it.name, a);
    }
  }
  const items = [...agg.values()].sort((a, b) => b.qty - a.qty || b.revenue - a.revenue);
  return Response.json({
    range,
    from: startDate,
    items,
    totalQty: items.reduce((s, i) => s + i.qty, 0),
    totalRevenue: items.reduce((s, i) => s + i.revenue, 0),
    totalDelivery: items.reduce((s, i) => s + i.delivery, 0),
  });
}
