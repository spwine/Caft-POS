# CAFT POS 🐾

ระบบสั่งเครื่องดื่มผ่าน LINE OA (LIFF) + หลังบ้านสำหรับร้าน CAFT
Next.js 15 (App Router, JS) · Tailwind v4 · Supabase · Vercel

## ฟีเจอร์

**ลูกค้า (LIFF)**: ดูเมนู → เลือกตัวเลือก → ตะกร้า → ชำระ PromptPay (QR ตามยอด) → แนบสลิป → ติดตามสถานะ
**หลังบ้าน (`/admin`)**: เปิด/ปิดร้าน · ตรวจสลิปและเปลี่ยนสถานะออเดอร์ (มีเสียงแจ้งเตือน) · จัดการหมวด/เมนู/ตัวเลือก/รูป/สินค้าหมด · บัญชีรายรับรายจ่ายรายเดือน · หน้ากรอกยอด Grab / LINE MAN · ตั้งค่า PromptPay

## วิธีแจ้งเตือน

1. ลูกค้าแนบสลิป → ระบบ **push เข้าไลน์ส่วนตัว/กลุ่มของคุณ** (`OWNER_LINE_IDS`)
2. LIFF ส่งข้อความ "🧾 ออเดอร์ #N …" เข้าแชท OA **ในนามลูกค้า** (ทำงานเมื่อเปิด LIFF จากในแชท/Rich Menu) → เห็นใน LINE OA Manager และ webhook ตอบรับให้ลูกค้าอัตโนมัติ (reply ไม่นับโควตา)
3. เครื่องดื่มพร้อมรับ / สลิปไม่ผ่าน / ยกเลิก → push หาลูกค้า (ปิดได้ด้วย `NOTIFY_CUSTOMER=false`)

> push message นับโควตาข้อความรายเดือนของ OA ตามแพ็กเกจ ตรวจโควตาของคุณใน LINE OA Manager
> LINE Notify ปิดบริการแล้ว จึงใช้ Messaging API แทน

## ตั้งค่า

### 1) Supabase
- สร้างโปรเจกต์ → SQL Editor → รัน `supabase/schema.sql` (สร้างตาราง, เปิด RLS, สร้าง bucket `menu` และ `slips`)
- เอา `Project URL` และ `service_role key` ไปใส่ env

### 2) LINE
- **Messaging API channel** (ของ OA): เอา Channel secret + Channel access token (long-lived)
  - ตั้ง Webhook URL = `https://<โดเมน>/api/line/webhook` และเปิด Use webhook
  - `userId` ของคุณดูได้ที่ Basic settings (ท้ายหน้า "Your user ID") → ใส่ `OWNER_LINE_IDS`
- **LINE Login channel** (อยู่ provider เดียวกับ Messaging API): สร้าง LIFF
  - Endpoint URL = `https://<โดเมน>/`
  - Scope: `profile`, `openid`, `chat_message.write`
  - ผูก LINE Login channel กับ OA (OA Manager → Settings → Account linking)
  - ใส่ LIFF ID ใน `NEXT_PUBLIC_LIFF_ID` และ Channel ID ใน `LINE_LOGIN_CHANNEL_ID`
- Rich Menu ของ OA ให้ลิงก์ไป `https://liff.line.me/<LIFF_ID>`

### 3) รันและ deploy
```bash
cp .env.example .env.local   # แล้วกรอกค่า
npm install
npm run dev
```
Deploy ขึ้น Vercel แล้วใส่ env ชุดเดียวกัน (อย่าลืม `APP_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`)

ทดลองบนเบราว์เซอร์ปกติ (ไม่ผ่าน LINE): ตั้ง `NEXT_PUBLIC_LIFF_MOCK=true` และ `ALLOW_DEV_AUTH=true` **เฉพาะเครื่อง dev เท่านั้น**

### 4) ใช้งานหลังบ้านบนมือถือ
เปิด `https://<โดเมน>/admin` → เข้าสู่ระบบ → Add to Home Screen
ไปที่ ตั้งค่า → ใส่เบอร์ PromptPay → กด "ทดสอบแจ้งเตือนเข้าไลน์"
(ไอคอน PWA เป็น SVG ถ้าต้องการติดตั้งแบบเต็มบน Android ให้เพิ่มไฟล์ PNG 192/512 ใน `public/` แล้วแก้ `app/manifest.js`)

## Grab / LINE MAN

API ของทั้งสองเจ้าเปิดให้เฉพาะพาร์ทเนอร์ POS ที่ผ่านการอนุมัติ ร้านเล็กเชื่อมเองปกติไม่ได้
จึงทำหน้ากรอกยอดที่ **บัญชี → ยอด Delivery** (ยอดขาย, ค่าหัก GP, จำนวนออเดอร์) รวมเข้ารายงานอัตโนมัติ

## ความปลอดภัย

- ตารางทุกตารางเปิด RLS ไม่มี policy → ใช้ผ่านเซิร์ฟเวอร์ด้วย service_role เท่านั้น
- ลูกค้ายืนยันตัวตนด้วย LINE ID token (verify กับ LINE ทุกครั้ง) และเห็นได้เฉพาะออเดอร์ตัวเอง
- ราคาคำนวณใหม่จากฐานข้อมูลฝั่งเซิร์ฟเวอร์ ไม่เชื่อราคาจากลูกค้า
- Webhook ตรวจ signature · หลังบ้านใช้รหัสผ่าน + cookie JWT (httpOnly, 30 วัน)
- สลิปเก็บใน bucket private เปิดดูผ่าน signed URL อายุ 1 ชม.

## ข้อจำกัด / ต่อยอดได้

- ตรวจสลิปด้วยตา (ต่อ API ตรวจสลิปอัตโนมัติเช่น SlipOK ได้ที่ `app/api/orders/[id]/slip/route.js`)
- ยังไม่มี rate limit ที่ API สั่งออเดอร์ (ถ้าเปิดสาธารณะมาก ๆ ควรเพิ่ม)
- หลังบ้าน refresh ทุก 5 วินาที (polling) ถ้าต้องการ realtime จริงใช้ Supabase Realtime ได้
