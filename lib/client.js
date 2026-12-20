// helper ฝั่งเบราว์เซอร์ (ใช้ใน 'use client' เท่านั้น)

export async function jfetch(url, opts = {}) {
  const isForm = typeof FormData !== 'undefined' && opts.body instanceof FormData;
  const res = await fetch(url, {
    ...opts,
    headers: { ...(opts.body && !isForm ? { 'Content-Type': 'application/json' } : {}), ...opts.headers },
    body: opts.body && !isForm && typeof opts.body !== 'string' ? JSON.stringify(opts.body) : opts.body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && url.startsWith('/api/admin') && typeof location !== 'undefined') {
      location.href = '/admin/login';
    }
    const e = new Error(data.error || 'เกิดข้อผิดพลาด');
    e.status = res.status;
    throw e;
  }
  return data;
}

// ย่อรูปก่อนอัปโหลด (กันไฟล์ใหญ่เกินลิมิต 4MB ของ Vercel)
export async function compressImage(file, max = 1280, quality = 0.8) {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', quality));
    return new File([blob], 'upload.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}
