import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { bkkDate, monthRange } from '@/lib/util';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const month = new URL(req.url).searchParams.get('month') || bkkDate().slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(month)) return Response.json({ error: 'เดือนไม่ถูกต้อง' }, { status: 400 });
  const { start, end } = monthRange(month);
  const { data, error } = await db()
    .from('ledger')
    .select('*')
    .gte('entry_date', start)
    .lt('entry_date', end)
    .order('entry_date', { ascending: false })
    .order('id', { ascending: false });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ entries: data });
}

export async function POST(req) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const b = await req.json();
  const kind = b.kind === 'expense' ? 'expense' : 'income';
  const source = ['pos', 'grab', 'lineman', 'other'].includes(b.source) ? b.source : 'other';
  const amount = Number(b.amount);
  const fee = Number(b.fee) || 0;
  if (!(amount >= 0) || fee < 0) return Response.json({ error: 'จำนวนเงินไม่ถูกต้อง' }, { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.entry_date || '')) return Response.json({ error: 'วันที่ไม่ถูกต้อง' }, { status: 400 });
  if (kind === 'income' && fee > amount) return Response.json({ error: 'ค่าหักมากกว่ายอดขาย' }, { status: 400 });

  // ยอดสั่งต่อเมนู (ใช้กับรายรับ delivery): รวมรายการซ้ำ ตัดจำนวนที่ไม่ถูกต้อง
  const merged = new Map();
  for (const it of Array.isArray(b.items) ? b.items.slice(0, 100) : []) {
    const id = Number(it?.item_id);
    const qty = Math.min(9999, parseInt(it?.qty, 10) || 0);
    if (!id || qty <= 0) continue;
    const cur = merged.get(id) || { item_id: id, name: String(it.name || '').slice(0, 80), qty: 0 };
    cur.qty += qty;
    merged.set(id, cur);
  }
  const items = kind === 'income' ? [...merged.values()] : [];

  const { data, error } = await db()
    .from('ledger')
    .insert({
      entry_date: b.entry_date,
      kind,
      source: kind === 'expense' ? 'other' : source,
      category: String(b.category || '').slice(0, 60),
      amount,
      fee: kind === 'expense' ? 0 : fee,
      orders_count: Math.max(0, parseInt(b.orders_count, 10) || 0),
      note: String(b.note || '').slice(0, 200),
      items,
    })
    .select()
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ entry: data });
}
