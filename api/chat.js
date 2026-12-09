// Vercel serverless funksiyası: POST /api/chat
import { handleChat } from './_chat-core.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method-not-allowed', message: 'Yalnız POST.' });
  }
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const { status, json } = await handleChat(req.body, { ip });
  return res.status(status).json(json);
}
