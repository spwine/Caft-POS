import { db } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';

export async function POST(req) {
  const deny = await requireAdmin();
  if (deny) return deny;
  const fd = await req.formData();
  const file = fd.get('file');
  if (!file || typeof file === 'string') return Response.json({ error: 'ไม่พบไฟล์' }, { status: 400 });
  if (!file.type.startsWith('image/') || file.size > 4 * 1024 * 1024) {
    return Response.json({ error: 'แนบได้เฉพาะรูปภาพไม่เกิน 4MB' }, { status: 400 });
  }
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const sb = db();
  const { error } = await sb.storage.from('menu').upload(path, Buffer.from(await file.arrayBuffer()), {
    contentType: file.type,
  });
  if (error) return Response.json({ error: 'อัปโหลดไม่สำเร็จ' }, { status: 500 });
  const { data } = sb.storage.from('menu').getPublicUrl(path);
  return Response.json({ url: data.publicUrl });
}
