import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { bkkDate, bkkDayStartISO } from '@/lib/util';

export const dynamic = 'force-dynamic';

export async function GET() {
  const deny = await requireAdmin();
  if (deny) return deny;
  const sb = db();
  const today = bkkDate();
  const [led, orders, slips, s] = await Promise.all([
    sb.from('ledger').select('kind,amount,fee').eq('entry_date', today),
    sb
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', bkkDayStartISO(today))
      .in('status', ['preparing', 'ready', 'completed']),
    sb.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'slip_uploaded'),
    sb.from('settings').select('*').eq('id', 1).single(),
  ]);
  const rows = led.data || [];
  const income = rows.filter((r) => r.kind === 'income').reduce((a, r) => a + Number(r.amount) - Number(r.fee), 0);
  const expense = rows.filter((r) => r.kind === 'expense').reduce((a, r) => a + Number(r.amount), 0);
  return Response.json({
    today,
    income,
    expense,
    orders: orders.count || 0,
    pendingSlips: slips.count || 0,
    settings: s.data,
  });
}
