import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';

export async function POST(req) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const { name, sort } = await req.json();
  if (!name?.trim()) return Response.json({ error: 'กรุณาใส่ชื่อหมวด' }, { status: 400 });
  const { data, error } = await db()
    .from('categories')
    .insert({ name: name.trim().slice(0, 60), sort: Number(sort) || 0 })
    .select()
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ category: data });
}
