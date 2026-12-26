import { requireAdmin } from '@/lib/auth';
import { notifyOwner } from '@/lib/line';

export async function POST() {
  const deny = await requireAdmin();
  if (deny) return deny;
  const ok = await notifyOwner('✅ ทดสอบแจ้งเตือนจากระบบ CAFT POS — ถ้าเห็นข้อความนี้ แปลว่าตั้งค่าสำเร็จแล้ว 🐾');
  if (!ok) return Response.json({ error: 'ส่งไม่สำเร็จ ตรวจ OWNER_LINE_IDS / LINE_CHANNEL_ACCESS_TOKEN' }, { status: 500 });
  return Response.json({ ok: true });
}
