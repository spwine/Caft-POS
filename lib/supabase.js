import { createClient } from '@supabase/supabase-js';

let client;

// ใช้ service_role บนเซิร์ฟเวอร์เท่านั้น (ห้าม import ในไฟล์ 'use client')
export function db() {
  if (!client) {
    client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });
  }
  return client;
}
