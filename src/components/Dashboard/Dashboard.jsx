import { useRef, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { MODULES, PHASES } from '../../data/modules.js';
import { parseMac } from '../../utils/macUtils.js';
import useReveal from '../../hooks/useReveal.js';
import SplitText from '../reactbits/SplitText.jsx';
import GradientText from '../reactbits/GradientText.jsx';
import ShinyText from '../reactbits/ShinyText.jsx';
import SpotlightCard from '../reactbits/SpotlightCard.jsx';
import CountUp from '../reactbits/CountUp.jsx';
import './Dashboard.css';

const QUICK = ['3C:5A:B4:12:34:56', 'DA:A1:19:4C:7E:02', '01:00:5E:00:00:FB'];

const fmt = (iso) => new Date(iso).toLocaleString('az-AZ', { dateStyle: 'medium', timeStyle: 'short' });

export default function Dashboard() {
  const { navigate, analyze, db, dbStatus, history, reopen, setMacInput } = useToolkit();
  const [value, setValue] = useState('');
  const [error, setError] = useState(null);
  const rootRef = useRef(null);

  useReveal(rootRef, [dbStatus]);

  const submit = (e) => {
    e.preventDefault();
    const parsed = parseMac(value);
    if (!parsed.valid) {
      setError(parsed.issues.map((i) => i.message));
      return;
    }
    setError(null);
    analyze(value);
    navigate('intelligence');
  };

  const meta = db?.meta;
  const totalPrefixes = meta ? meta.counts['MA-L'] + meta.counts['MA-M'] + meta.counts['MA-S'] : null;
  const ready = MODULES.filter((m) => m.ready && m.id !== 'dashboard');
  const planned = MODULES.filter((m) => !m.ready);
  const recent = history.entries.slice(0, 4);

  return (
    <div className="dash" ref={rootRef}>
      <section className="dash-hero">
        <span className="chip info" data-reveal>Network Engineering · Cybersecurity</span>
        <h1 className="dash-title">
          <SplitText text="MAC ADDRESS" />
          <br />
          <GradientText className="dash-title-grad">TOOLKIT</GradientText>
        </h1>
        <p className="dash-lead" data-reveal>
          <ShinyText text="MAC ünvanları üzrə texniki məlumat toplayan, istehsalçını müəyyən edən, təhlükəsizlik xüsusiyyətlərini araşdıran və şəbəkə əməliyyatlarını interaktiv nümayiş etdirən Network Intelligence platforması." speed={6} />
        </p>

        <form className="dash-quick card" onSubmit={submit} data-reveal noValidate>
          <label className="field-label" htmlFor="quick-mac">Sürətli analiz</label>
          <div className="dash-quick-row">
            <input id="quick-mac" className={`input mono ${error ? 'invalid' : ''}`} value={value} onChange={(e) => { setValue(e.target.value); setError(null); }} placeholder="MAC ünvanını daxil edin: 00:1A:2B:3C:4D:5E" autoComplete="off" spellCheck={false} aria-invalid={!!error} />
            <button className="btn btn-primary" type="submit" disabled={dbStatus === 'loading'}>
              {dbStatus === 'loading' ? 'Baza yüklənir…' : 'Analiz et'}
            </button>
          </div>
          {error && (
            <div className="notice error" role="alert" style={{ marginTop: 12 }}>
              <ul>
                {error.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="dash-quick-examples">
            <span className="muted">Nümunələr:</span>
            {QUICK.map((m) => (
              <button type="button" key={m} className="chip example-chip" onClick={() => { setValue(m); setError(null); setMacInput(m); }}>
                <span className="mono">{m}</span>
              </button>
            ))}
          </div>
        </form>
      </section>

      <section>
        <h2 className="section-title" data-reveal>OUI məlumat bazası (IEEE)</h2>
        <div className="grid grid-4">
          <SpotlightCard data-reveal>
            <div className="stat-label">Qeydiyyatlı prefiks</div>
            <div className="stat-value">{totalPrefixes ? <CountUp to={totalPrefixes} /> : '—'}</div>
            <div className="muted stat-note">MA-L + MA-M + MA-S</div>
          </SpotlightCard>
          <SpotlightCard data-reveal>
            <div className="stat-label">Təşkilat</div>
            <div className="stat-value">{meta ? <CountUp to={meta.organizations} /> : '—'}</div>
            <div className="muted stat-note">unikal istehsalçı qeydi</div>
          </SpotlightCard>
          <SpotlightCard data-reveal>
            <div className="stat-label">Baza tarixi</div>
            <div className="stat-value stat-small">{meta ? meta.snapshotDate : '—'}</div>
            <div className="muted stat-note">{meta ? meta.distribution : dbStatus === 'error' ? 'Baza yüklənmədi' : 'Yüklənir…'}</div>
          </SpotlightCard>
          <SpotlightCard data-reveal>
            <div className="stat-label">Sizin analizlər</div>
            <div className="stat-value">
              <CountUp to={history.entries.length} duration={0.8} />
            </div>
            <div className="muted stat-note">bu brauzerdə saxlanılıb</div>
          </SpotlightCard>
        </div>
      </section>

      <section>
        <h2 className="section-title" data-reveal>Hazır modullar</h2>
        <div className="grid grid-2">
          {ready.map((m) => (
            <SpotlightCard key={m.id} as="button" className="dash-module" onClick={() => navigate(m.id)} data-reveal>
              <span className="dash-module-icon" aria-hidden="true">{m.icon}</span>
              <span className="dash-module-body">
                <b>{m.label}</b>
                <span className="muted">{m.description}</span>
              </span>
              <span className="chip ok">Hazırdır</span>
            </SpotlightCard>
          ))}
          <div className="card dash-note" data-reveal>
            <b>Real məlumat və simulyasiya</b>
            <p className="muted">
              Platformada real məlumat (IEEE OUI bazası, sizin təqdim etdiyiniz ARP/switch cədvəli) və simulyasiya məlumatı həmişə ayrıca etiketlənir:
            </p>
            <div className="chip-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
              <span className="chip real">Real</span>
              <span className="chip simulation">SİMULYASİYA</span>
            </div>
          </div>
        </div>
      </section>

      {recent.length > 0 && (
        <section>
          <h2 className="section-title" data-reveal>Son analizlər</h2>
          <div className="dash-recent">
            {recent.map((e) => (
              <button key={e.id} className="card hoverable dash-recent-item" onClick={() => { reopen(e); navigate('intelligence'); }} data-reveal>
                <span className="mono dash-recent-mac">{e.facts.mac}</span>
                <span className="muted">{e.facts.vendor}</span>
                <span className="muted dash-recent-time">{fmt(e.createdAt)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="section-title" data-reveal>Növbəti mərhələlər</h2>
        <div className="dash-planned">
          {Object.entries(PHASES)
            .filter(([n]) => n !== '1')
            .map(([n, title]) => (
              <div className="card dash-phase" key={n} data-reveal>
                <div className="card-title">{title}</div>
                <div className="chip-row" style={{ marginTop: 0 }}>
                  {planned.filter((m) => String(m.phase) === n).map((m) => (
                    <span className="chip" key={m.id} title={m.description}>
                      {m.label}
                    </span>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}
