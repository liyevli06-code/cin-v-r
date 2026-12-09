import { defineConfig, loadEnv } from 'vite';

// Lokal işləmə (npm run dev / preview) üçün /api/chat eyni server məntiqi ilə xidmət göstərir.
// API açarı yalnız server prosesində (.env faylı və ya mühit dəyişəni) olur, brauzerə göndərilmir.
function chatApi(env) {
  const handler = (server) => {
    server.middlewares.use('/api/chat', async (req, res) => {
      const send = (status, json) => {
        res.statusCode = status;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(json));
      };
      if (req.method !== 'POST') return send(405, { error: 'method-not-allowed', message: 'Yalnız POST.' });
      let raw = '';
      for await (const c of req) {
        raw += c;
        if (raw.length > 100_000) return send(413, { error: 'too-large', message: 'Sorğu çox böyükdür.' });
      }
      let body;
      try { body = JSON.parse(raw); } catch { return send(400, { error: 'bad-request', message: 'JSON düzgün deyil.' }); }
      const { handleChat } = await import('./api/_chat-core.js');
      const r = await handleChat(body, { env, ip: req.socket.remoteAddress || 'local' });
      return send(r.status, r.json);
    });
  };
  return { name: 'local-chat-api', configureServer: handler, configurePreviewServer: handler };
}

export default defineConfig(({ mode }) => ({
  plugins: [chatApi({ ...loadEnv(mode, process.cwd(), ''), ...process.env })],
  esbuild: {
    jsx: 'automatic',
    loader: 'jsx',
    include: /src\/.*\.jsx?$/,
  },
  build: {
    chunkSizeWarningLimit: 800,
  },
}));
