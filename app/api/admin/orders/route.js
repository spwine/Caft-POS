import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { bkkDayStartISO } from '@/lib/util';

export const dynamic = 'force-dynamic';

// ออเดอร์ที่ยังไม่จบ + ออเดอร์ของวันนี้ทั้งหมด
export async function GET() {
  const deny = await requireAdmin();
  if (deny) return deny;
  const sb = db();
  const { data, error } = await sb
    .from('orders')
    .select('id,order_no,line_user_id,customer_name,location,note,total,status,slip_path,created_at,order_items(name,option,options,note,member,unit_price,qty)')
    .or(`status.in.(pending_payment,slip_uploaded,preparing,ready),created_at.gte.${bkkDayStartISO()}`)
    .order('created_at', { ascending: true });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const orders = await Promise.all(
    data.map(async ({ slip_path, line_user_id, ...o }) => {
      let slip_url = null;
      if (slip_path) {
        const { data: s } = await sb.storage.from('slips').createSignedUrl(slip_path, 3600);
        slip_url = s?.signedUrl || null;
      }
      return { ...o, slip_url, is_group: line_user_id.startsWith('group:') };
    })
  );
  return Response.json({ orders });
}
