import { db } from "@/lib/supabase";
import { replyText, verifySignature } from "@/lib/line";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("x-line-signature"))) {
    return new Response("bad signature", { status: 401 });
  }
  const { events = [] } = JSON.parse(raw);
  console.log("LINE events:", JSON.stringify(events));

  for (const ev of events) {
    try {
      if (ev.type === "follow" && ev.replyToken) {
        await replyText(
          ev.replyToken,
          "ยินดีต้อนรับสู่ CAFT 🐾 กดเมนูด้านล่างเพื่อสั่งเครื่องดื่มได้เลย\nSip. Purr. Repeat.",
        );
        continue;
      }
      // ข้อความที่ LIFF ส่งเข้าแชทในนามลูกค้า: "🧾 ออเดอร์ #123 ..."
      if (
        ev.type === "message" &&
        ev.message?.type === "text" &&
        ev.source?.userId
      ) {
        const m = ev.message.text.match(/ออเดอร์\s*#(\d+)/);
        if (!m) continue;
        const { data: o } = await db()
          .from("orders")
          .select("order_no,status")
          .eq("order_no", Number(m[1]))
          .eq("line_user_id", ev.source.userId)
          .maybeSingle();
        if (!o) continue;
        const msg =
          o.status === "slip_uploaded"
            ? `CAFT ได้รับออเดอร์ #${o.order_no} แล้วครับ 🐾\nร้านกำลังตรวจสลิป เดี๋ยวแจ้งอีกครั้งเมื่อเครื่องดื่มพร้อมรับนะครับ`
            : `CAFT ได้รับออเดอร์ #${o.order_no} แล้วครับ 🐾`;
        await replyText(ev.replyToken, msg); // reply ไม่นับโควตา
      }
    } catch (e) {
      console.error("webhook event error", e);
    }
  }
  return Response.json({ ok: true });
}
