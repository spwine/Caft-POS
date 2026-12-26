import { db } from '@/lib/supabase';
import { getLineUser } from '@/lib/auth';
import { getBuildings } from '@/lib/shop';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const user = await getLineUser(req);
  if (!user) return Response.json({ error: 'กรุณาเข้าสู่ระบบผ่าน LINE' }, { status: 401 });
  const sb = db();
  const [{ data: profile }, buildings] = await Promise.all([
    sb.from('customers').select('name,building').eq('line_user_id', user.id).maybeSingle(),
    getBuildings(sb),
  ]);
  return Response.json({ profile: profile?.building ? profile : null, buildings, lineName: user.name });
}

export async function PUT(req) {
  const user = await getLineUser(req);
  if (!user) return Response.json({ error: 'กรุณาเข้าสู่ระบบผ่าน LINE' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const sb = db();
  const buildings = await getBuildings(sb);

  const building = String(body.building || '');
  if (!buildings.includes(building)) return Response.json({ error: 'กรุณาเลือกตึก' }, { status: 400 });
  // ชื่อใช้ชื่อไลน์ (ถ้าดึงไม่ได้ใช้ "ลูกค้า") ไม่ต้องให้ลูกค้ากรอก
  const name = String(body.name || user.name || 'ลูกค้า').trim().slice(0, 50) || 'ลูกค้า';

  const row = { line_user_id: user.id, name, building, room: '', updated_at: new Date().toISOString() };
  const { error } = await sb.from('customers').upsert(row, { onConflict: 'line_user_id' });
  if (error) return Response.json({ error: 'บันทึกไม่สำเร็จ' }, { status: 500 });
  return Response.json({ profile: { name, building } });
}
