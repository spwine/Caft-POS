import crypto from 'crypto';

const API = 'https://api.line.me/v2/bot/message';

async function call(path, body) {
  try {
    const res = await fetch(`${API}/${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.LINE_CHANNEL_ACCESS_TOKEN}`,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) console.error('LINE API error', path, res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error('LINE API fail', e);
    return false;
  }
}

export const pushText = (to, text) => call('push', { to, messages: [{ type: 'text', text }] });
export const replyText = (replyToken, text) =>
  call('reply', { replyToken, messages: [{ type: 'text', text }] }); // reply ไม่นับโควตา

export async function notifyOwner(text) {
  const ids = (process.env.OWNER_LINE_IDS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const results = await Promise.all(ids.map((id) => pushText(id, text)));
  return results.length > 0 && results.every(Boolean);
}

export function verifySignature(rawBody, signature) {
  const h = crypto
    .createHmac('sha256', process.env.LINE_CHANNEL_SECRET || '')
    .update(rawBody)
    .digest('base64');
  try {
    return crypto.timingSafeEqual(Buffer.from(h), Buffer.from(signature || ''));
  } catch {
    return false;
  }
}
