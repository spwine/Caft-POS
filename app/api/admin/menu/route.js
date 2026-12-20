import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const deny = await requireAdmin();
  if (deny) return deny;
  const sb = db();
  const [c, i] = await Promise.all([
    sb.from('categories').select('*').order('sort').order('id'),
    sb.from('menu_items').select('*').order('sort').order('id'),
  ]);
  return Response.json({ categories: c.data || [], items: i.data || [] });
}
