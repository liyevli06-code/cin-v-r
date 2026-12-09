import { useEffect, useRef, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import ToolPage from '../common/ToolPage.jsx';
import './AIAssistant.css';

const SUGGESTIONS = ['Locally administered MAC nə deməkdir?', 'ARP və MAC arasındakı fərq nədir?', 'MAC spoofing-dən necə qorunmaq olar?', 'Switch niyə flood edir?'];

function buildContext(report) {
  if (!report?.ok) return '';
  const r = report;
  const lines = [
    `Analiz olunan MAC: ${r.identity.mac}`,
    `İstehsalçı (IEEE OUI): ${r.identity.vendor || 'Naməlum'}`,
    `Növ: ${r.hardware.castLabel || ''}; ${r.hardware.administrationLabel || ''}`,
    `Nəticə: ${r.summary.headline}`,
    `Şəbəkə məlumatı mənbəyi: ${r.network.source.label}`,
    ...r.security.map((c) => `- ${c.title}: ${c.result}`),
  ];
  return lines.join('\n');
}

export default function AIAssistant() {
  const { report } = useToolkit();
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [useCtx, setUseCtx] = useState(true);
  const endRef = useRef(null);
  const ctx = useCtx ? buildContext(report) : '';

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [msgs, busy]);

  const send = async (content) => {
    const t = content.trim();
    if (!t || busy) return;
    const next = [...msgs, { role: 'user', content: t }];
    setMsgs(next);
    setText('');
    setErr(null);
    setBusy(true);
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: next.slice(-12), context: ctx }) });
      const data = await r.json().catch(() => null);
      if (!r.ok || !data?.reply) {
        setErr(data?.message || (r.status === 404 ? 'AI xidməti bu yerləşdirmədə mövcud deyil (/api/chat tapılmadı).' : `Xəta (HTTP ${r.status}).`));
        setMsgs(msgs);
        setText(t);
      } else setMsgs([...next, { role: 'assistant', content: data.reply }]);
    } catch {
      setErr('Serverə qoşulmaq alınmadı. İnternet bağlantısını yoxlayın.');
      setMsgs(msgs);
      setText(t);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolPage title="AI Assistant" phase="Mərhələ 5 · Təhlükəsizlik və AI" description="MAC, ARP, switch və frame mövzularında sual verin. Cavablar server tərəfindəki AI ilə yaradılır; API açarı brauzerə çıxmır. AI səhv edə bilər: vacib məlumatları yoxlayın.">
      <div className="card">
        <label className="ai-ctx"><input type="checkbox" checked={useCtx} onChange={(e) => setUseCtx(e.target.checked)} /> Cari MAC Intelligence hesabatını kontekst kimi göndər {report?.ok ? <span className="chip real">{report.identity.mac}</span> : <span className="muted">(hələ analiz yoxdur)</span>}</label>
        <div className="ai-log" aria-live="polite">
          {!msgs.length && (
            <div className="ai-empty"><p className="muted">Sual verin və ya nümunələrdən birini seçin:</p>
              <div className="tool-row">{SUGGESTIONS.map((s) => <button key={s} className="chip example-chip" onClick={() => send(s)}>{s}</button>)}</div></div>
          )}
          {msgs.map((m, i) => <div key={i} className={`ai-msg ${m.role}`}><div className="ai-who">{m.role === 'user' ? 'Siz' : 'AI'}</div><div className="ai-text">{m.content}</div></div>)}
          {busy && <div className="ai-msg assistant"><div className="ai-who">AI</div><div className="ai-text muted">Cavab hazırlanır…</div></div>}
          <div ref={endRef} />
        </div>
        {err && <div className="notice error" style={{ marginTop: 12 }} role="alert"><div>{err}</div></div>}
        <form className="ai-form" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <input className="input" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Sualınızı yazın…" aria-label="Sual" />
          <button className="btn btn-primary" type="submit" disabled={busy || !text.trim()}>Göndər</button>
          <button className="btn" type="button" onClick={() => { setMsgs([]); setErr(null); }} disabled={!msgs.length}>Təmizlə</button>
        </form>
      </div>
    </ToolPage>
  );
}
