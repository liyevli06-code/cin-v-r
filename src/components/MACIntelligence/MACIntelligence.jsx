import { useEffect, useRef, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { gsap } from '../../lib/gsap.js';
import useReveal from '../../hooks/useReveal.js';
import { SAMPLE_ARP, SAMPLE_SWITCH } from '../../utils/networkUtils.js';
import GradientText from '../reactbits/GradientText.jsx';
import OverviewPanel from './panels/OverviewPanel.jsx';
import HardwarePanel from './panels/HardwarePanel.jsx';
import ManufacturerPanel from './panels/ManufacturerPanel.jsx';
import SecurityPanel from './panels/SecurityPanel.jsx';
import NetworkPanel from './panels/NetworkPanel.jsx';
import OuiDatabasePanel from './panels/OuiDatabasePanel.jsx';
import HistoryPanel from './panels/HistoryPanel.jsx';
import ExportPanel from './panels/ExportPanel.jsx';
import './MACIntelligence.css';

const TABS = [
  { id: 'overview', label: 'Overview', needsReport: true },
  { id: 'hardware', label: 'Hardware Details', needsReport: true },
  { id: 'manufacturer', label: 'Manufacturer', needsReport: true },
  { id: 'security', label: 'Security Report', needsReport: true },
  { id: 'network', label: 'Network Information', needsReport: true },
  { id: 'oui', label: 'OUI Database', needsReport: false },
  { id: 'history', label: 'Analysis History', needsReport: false },
  { id: 'export', label: 'Export Report', needsReport: true },
];

const EXAMPLES = [
  ['3C:5A:B4:12:34:56', 'Universal unicast'],
  ['DA:A1:19:4C:7E:02', 'Lokal (randomized ola bilər)'],
  ['01:00:5E:00:00:FB', 'IPv4 multicast'],
  ['0050.5600.0A01', 'Dot formatı'],
  ['FF:FF:FF:FF:FF:FF', 'Broadcast'],
];

export default function MACIntelligence() {
  const { macInput, setMacInput, networkInputs, setNetworkInputs, report, formError, setFormError, analyze, dbStatus, dbError, reloadDb } = useToolkit();
  const [tab, setTab] = useState('overview');
  const [netOpen, setNetOpen] = useState(false);
  const rootRef = useRef(null);
  const panelRef = useRef(null);
  const resultsRef = useRef(null);

  useReveal(rootRef, [], '[data-reveal-top]');

  // Panel dəyişəndə GSAP ilə keçid + panel daxili ScrollTrigger reveal
  useReveal(panelRef, [tab, report]);
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(el, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' });
    }, el);
    return () => ctx.revert();
  }, [tab]);

  const onSubmit = (e) => {
    e.preventDefault();
    const result = analyze(macInput);
    if (result) {
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  };

  const onNetChange = (field, value) => setNetworkInputs((cur) => ({ ...cur, [field]: value, source: 'user' }));

  const loadSample = () => {
    setNetworkInputs({ arpText: SAMPLE_ARP, switchText: SAMPLE_SWITCH, source: 'simulation' });
    setNetOpen(true);
  };

  const hasNet = networkInputs.arpText.trim() || networkInputs.switchText.trim();
  const netKind = !hasNet ? 'none' : networkInputs.source === 'simulation' ? 'simulation' : 'real';
  const currentTab = TABS.find((t) => t.id === tab) || TABS[0];
  const showPanel = report || !currentTab.needsReport;

  const renderPanel = () => {
    switch (currentTab.id) {
      case 'overview':
        return <OverviewPanel report={report} />;
      case 'hardware':
        return <HardwarePanel report={report} />;
      case 'manufacturer':
        return <ManufacturerPanel report={report} />;
      case 'security':
        return <SecurityPanel report={report} />;
      case 'network':
        return <NetworkPanel report={report} />;
      case 'oui':
        return <OuiDatabasePanel report={report} />;
      case 'history':
        return <HistoryPanel report={report} onOpened={() => setTab('overview')} />;
      case 'export':
        return <ExportPanel report={report} />;
      default:
        return null;
    }
  };

  return (
    <div className="intel" ref={rootRef}>
      <header className="intel-hero" data-reveal-top>
        <span className="chip purple">Mərhələ 1 · Əsas modul</span>
        <h1>
          <GradientText>MAC Intelligence</GradientText>
        </h1>
        <p className="muted">MAC ünvanını daxil edin: identifikasiya, hardware quruluşu, IEEE istehsalçı məlumatı, təhlükəsizlik yoxlamaları və şəbəkə uyğunluğu bir hesabatda.</p>
      </header>

      {dbStatus === 'error' && (
        <div className="notice error" data-reveal-top>
          <div>
            <b>OUI məlumat bazası yüklənmədi.</b> {dbError} İstehsalçı axtarışı işləməyəcək, qalan analiz davam edir.{' '}
            <button className="btn btn-sm" onClick={reloadDb} style={{ marginLeft: 6 }}>
              Yenidən cəhd et
            </button>
          </div>
        </div>
      )}

      <form className="card intel-form" onSubmit={onSubmit} data-reveal-top noValidate>
        <label className="field-label" htmlFor="mac-input">MAC ünvanı</label>
        <div className="intel-input-row">
          <input
            id="mac-input"
            className={`input mono ${formError ? 'invalid' : ''}`}
            value={macInput}
            onChange={(e) => {
              setMacInput(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="00:1A:2B:3C:4D:5E"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={!!formError}
            aria-describedby={formError ? 'mac-errors' : 'mac-hint'}
          />
          <button type="submit" className="btn btn-primary" disabled={dbStatus === 'loading'}>
            {dbStatus === 'loading' ? 'Baza yüklənir…' : 'Analiz et'}
          </button>
        </div>
        <div id="mac-hint" className="muted intel-hint">
          Dəstəklənən formatlar: <span className="mono">AA:BB:CC:DD:EE:FF</span>, <span className="mono">AA-BB-CC-DD-EE-FF</span>, <span className="mono">AABB.CCDD.EEFF</span>, <span className="mono">AABBCCDDEEFF</span>
        </div>

        {formError && (
          <div id="mac-errors" className="notice error" role="alert" style={{ marginTop: 14 }}>
            <div>
              <b>MAC ünvanı düzgün deyil</b>
              <ul>
                {formError.issues.map((i) => (
                  <li key={i.code}>{i.message}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="intel-examples">
          <span className="muted">Nümunələr:</span>
          {EXAMPLES.map(([mac, label]) => (
            <button type="button" key={mac} className="chip example-chip" title={label} onClick={() => { setMacInput(mac); setFormError(null); }}>
              <span className="mono">{mac}</span>
            </button>
          ))}
        </div>

        <details className="intel-net" open={netOpen} onToggle={(e) => setNetOpen(e.currentTarget.open)}>
          <summary>
            Şəbəkə məlumatları (ixtiyari) <span className={`chip ${netKind}`}>{netKind === 'none' ? 'daxil edilməyib' : netKind === 'real' ? 'real (sizin məlumatınız)' : 'SİMULYASİYA'}</span>
          </summary>
          <p className="muted" style={{ fontSize: 13.5, margin: '10px 0 14px' }}>
            ARP cədvəli və switch MAC Address Table yapışdırsanız, MAC ↔ IP, switch portu və təkrarlar analiz olunur. Brauzer bu məlumatı özü əldə edə bilmir, buna görə yalnız sizin təqdim etdiyiniz mətn istifadə olunur.
          </p>
          <div className="grid grid-2">
            <div>
              <label className="field-label" htmlFor="arp-text">ARP cədvəli (arp -a / ip neigh)</label>
              <textarea id="arp-text" className="textarea" value={networkInputs.arpText} onChange={(e) => onNetChange('arpText', e.target.value)} placeholder="192.168.1.1  00-11-22-33-44-55  dynamic" spellCheck={false} />
            </div>
            <div>
              <label className="field-label" htmlFor="sw-text">Switch MAC Address Table (show mac address-table)</label>
              <textarea id="sw-text" className="textarea" value={networkInputs.switchText} onChange={(e) => onNetChange('switchText', e.target.value)} placeholder="  10    0011.2233.4455    DYNAMIC     Gi0/1" spellCheck={false} />
            </div>
          </div>
          <div className="intel-net-actions">
            <button type="button" className="btn btn-sm" onClick={loadSample}>
              SİMULYASİYA nümunəsini yüklə
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setNetworkInputs({ arpText: '', switchText: '', source: 'user' })} disabled={!hasNet}>
              Təmizlə
            </button>
            {report && (
              <button type="button" className="btn btn-sm btn-primary" onClick={() => analyze(macInput)}>
                Bu məlumatla yenidən analiz et
              </button>
            )}
          </div>
        </details>
      </form>

      <div ref={resultsRef} className="intel-results">
        {report && (
          <div className="card intel-summary" data-reveal-top>
            <div>
              <div className="card-title" style={{ marginBottom: 6 }}>Analiz nəticəsi</div>
              <div className="intel-mac mono">{report.identity.mac}</div>
              <div className="muted">{report.identity.vendor || 'İstehsalçı naməlum'}</div>
            </div>
            <div className="intel-summary-chips">
              <span className={`chip ${report.hardware.cast === 'unicast' ? 'ok' : 'info'}`}>{report.hardware.castLabel}</span>
              <span className={`chip ${report.hardware.administration === 'universal' ? 'ok' : 'purple'}`}>{report.hardware.administration === 'universal' ? 'Universal' : 'Locally Administered'}</span>
              <span className={`chip ${report.summary.attention ? 'warn' : report.summary.notes ? 'info' : 'ok'}`}>{report.summary.headline}</span>
              <span className={`chip ${report.network.source.kind}`}>{report.network.source.kind === 'none' ? 'Şəbəkə məlumatı yoxdur' : report.network.source.kind === 'real' ? 'Real şəbəkə məlumatı' : 'SİMULYASİYA'}</span>
            </div>
          </div>
        )}

        <div className="intel-tabs" role="tablist" aria-label="Dashboard bölmələri">
          {TABS.map((t) => (
            <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls="intel-panel" className={`intel-tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        <section id="intel-panel" role="tabpanel" aria-labelledby={`tab-${currentTab.id}`} ref={panelRef} className="intel-panel">
          {showPanel ? (
            renderPanel()
          ) : (
            <div className="card">
              <div className="empty-state">
                <b>Hələ analiz aparılmayıb</b>
                Yuxarıdakı sahəyə MAC ünvanı daxil edib «Analiz et» düyməsini sıxın. Nəticələr bu bölmədə dinamik göstəriləcək.
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
