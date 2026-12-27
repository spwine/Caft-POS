export const TZ = 'Asia/Bangkok';

// YYYY-MM-DD ตามเวลาไทย
export function bkkDate(d = new Date()) {
  return d.toLocaleDateString('sv-SE', { timeZone: TZ });
}

export function bkkDayStartISO(date = bkkDate()) {
  return new Date(`${date}T00:00:00+07:00`).toISOString();
}

// month = 'YYYY-MM' -> { start: 'YYYY-MM-01', end: 'YYYY-(MM+1)-01' }
export function monthRange(month) {
  const [y, m] = month.split('-').map(Number);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  return { start: `${month}-01`, end: `${ny}-${String(nm).padStart(2, '0')}-01` };
}

export const baht = (n) =>
  '฿' + Number(n || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 });

export const STATUS = {
  pending_payment: 'รอชำระเงิน',
  slip_uploaded: 'รอตรวจสลิป',
  preparing: 'กำลังทำ',
  ready: 'พร้อมรับแล้ว',
  completed: 'เสร็จสิ้น',
  cancelled: 'ยกเลิก',
};

// ข้อความตัวเลือกของรายการในออเดอร์ (รองรับออเดอร์เก่าที่เก็บเป็นข้อความเดียว)
export const optText = (i) => {
  const arr = Array.isArray(i?.options) ? i.options : [];
  if (arr.length) return arr.map((o) => o.name).join(' · ');
  return i?.option || '';
};

// โน้ตของรายการ -> ข้อความต่อท้าย
export const noteText = (i) => (i?.note ? ` 📝${i.note}` : '');

export const daysAgoDate = (n) => bkkDate(new Date(Date.now() - n * 86400000));

export const SOURCE ={ pos: 'หน้าร้าน (POS)', grab: 'Grab', lineman: 'LINE MAN', other: 'อื่น ๆ' };
