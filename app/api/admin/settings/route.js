import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const deny = await requireAdmin();
  if (deny) return deny;
  const { data } = await db().from('settings').select('*').eq('id', 1).single();
  return Response.json({ settings: data });
}

export async function PATCH(req) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const body = await req.json();
  const patch = {};
  if (typeof body.is_open === 'boolean') patch.is_open = body.is_open;
  if (typeof body.shop_name === 'string') patch.shop_name = body.shop_name.slice(0, 60);
  if (typeof body.closed_message === 'string') patch.closed_message = body.closed_message.slice(0, 200);
  if (Array.isArray(body.buildings)) {
    const b = [...new Set(body.buildings.map((x) => String(x).trim().slice(0, 30)).filter(Boolean))].slice(0, 10);
    if (b.length) patch.buildings = b;
  }
  if (typeof body.promptpay_id === 'string') patch.promptpay_id = body.promptpay_id.replace(/[^0-9]/g, '');
  const { data, error } = await db().from('settings').update(patch).eq('id', 1).select().single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ settings: data });
}
