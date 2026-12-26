import { db } from '@/lib/supabase';
import { getLineUser } from '@/lib/auth';
import { getBuildings } from '@/lib/shop';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const user = await getLineUser(req);
  if (!user) return Response.json({ error: 'กรุณาเข้าสู่ระบบผ่าน LINE' }, { status: 401 });
  const sb = db();
  const [{ data: profile }, buildings] = await Promise.all([
    sb.from('customers').select('name,building,room').eq('line_user_id', user.id).maybeSingle(),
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
  const name = String(body.name || user.name || '').trim().slice(0, 50);
  if (!name) return Response.json({ error: 'กรุณาใส่ชื่อที่ใช้เรียก' }, { status: 400 });
  const room = String(body.room || '').trim().slice(0, 60);
  if (!room) return Response.json({ error: 'กรุณาใส่ชั้น/ห้อง' }, { status: 400 });

  const row = { line_user_id: user.id, name, building, room, updated_at: new Date().toISOString() };
  const { error } = await sb.from('customers').upsert(row, { onConflict: 'line_user_id' });
  if (error) return Response.json({ error: 'บันทึกไม่สำเร็จ' }, { status: 500 });
  return Response.json({ profile: { name, building, room } });
}
