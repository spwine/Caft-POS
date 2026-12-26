import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';

export async function DELETE(_req, { params }) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const { id } = await params;
  const sb = db();
  const { data: row } = await sb.from('ledger').select('order_id').eq('id', id).maybeSingle();
  if (row?.order_id) {
    return Response.json({ error: 'รายการนี้มาจากออเดอร์ ลบได้โดยการยกเลิกออเดอร์' }, { status: 400 });
  }
  const { error } = await sb.from('ledger').delete().eq('id', id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
