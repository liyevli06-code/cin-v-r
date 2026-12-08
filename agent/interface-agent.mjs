#!/usr/bin/env node
// MAC Address Toolkit – lokal interfeys agenti.
// Yalnız 127.0.0.1-də dinləyir, token tələb edir və yalnız oxuma əməliyyatı edir (heç nə dəyişmir, heç yerə göndərmir).
// İşə salmaq:  node agent/interface-agent.mjs
// İcazə verilən əlavə origin:  ALLOWED_ORIGIN=https://sizin-sayt.vercel.app node agent/interface-agent.mjs
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import crypto from 'node:crypto';

const PORT = Number(process.env.AGENT_PORT || 7788);
const TOKEN = process.env.AGENT_TOKEN || crypto.randomBytes(16).toString('hex');
const ALLOWED = new Set([
  'http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173', 'http://127.0.0.1:4173',
  ...(process.env.ALLOWED_ORIGIN ? process.env.ALLOWED_ORIGIN.split(',').map((s) => s.trim()) : []),
]);

const readSys = (name, file) => {
  try { return fs.readFileSync(`/sys/class/net/${name}/${file}`, 'utf8').trim(); } catch { return null; }
};

export function collect() {
  const ifs = os.networkInterfaces();
  return Object.entries(ifs).map(([name, list]) => {
    const mac = list.find((a) => a.mac)?.mac || null;
    const state = readSys(name, 'operstate'); // Linux-da: up/down/unknown; digər OS-lərdə null
    const virtual = process.platform === 'linux' ? !fs.existsSync(`/sys/class/net/${name}/device`) : null;
    return {
      name,
      mac: mac && mac !== '00:00:00:00:00:00' ? mac : null,
      internal: list.some((a) => a.internal),
      state,
      virtual,
      addresses: list.map((a) => ({ family: a.family, address: a.address, netmask: a.netmask, cidr: a.cidr })),
    };
  });
}

const server = http.createServer((req, res) => {
  const origin = req.headers.origin;
  const allowed = origin && ALLOWED.has(origin);
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'X-Agent-Token');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
  }
  const json = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };

  if (req.method === 'OPTIONS') { res.writeHead(allowed ? 204 : 403); return res.end(); }
  if (origin && !allowed) return json(403, { error: 'origin-not-allowed', message: 'Bu sayt agentə qoşulmaq üçün icazəli deyil (ALLOWED_ORIGIN).' });
  if (req.method !== 'GET') return json(405, { error: 'method-not-allowed' });

  const url = new URL(req.url, 'http://127.0.0.1');
  const given = req.headers['x-agent-token'] || '';
  const a = Buffer.from(String(given));
  const b = Buffer.from(TOKEN);
  const tokenOk = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (url.pathname === '/health') return json(200, { ok: true, name: 'mac-toolkit-interface-agent', needsToken: true });
  if (!tokenOk) return json(401, { error: 'bad-token', message: 'Token yanlışdır və ya göndərilməyib.' });
  if (url.pathname === '/interfaces') return json(200, { platform: process.platform, hostname: os.hostname(), collectedAt: new Date().toISOString(), interfaces: collect() });
  return json(404, { error: 'not-found' });
});

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`Agent işləyir: http://127.0.0.1:${PORT}`);
    console.log(`Token: ${TOKEN}`);
    console.log('Bu tokeni sayta yapışdırın. Dayandırmaq üçün Ctrl+C.');
  });
}
export { server };
