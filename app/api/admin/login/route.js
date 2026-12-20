import { checkPassword, createAdminSession } from '@/lib/auth';

export async function POST(req) {
  const { password } = await req.json().catch(() => ({}));
  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 700)); // หน่วงเล็กน้อยกันเดารหัส
    return Response.json({ error: 'รหัสผ่านไม่ถูกต้อง' }, { status: 401 });
  }
  await createAdminSession();
  return Response.json({ ok: true });
}
