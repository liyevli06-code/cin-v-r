import { useToolkit } from '../../context/ToolkitContext.jsx';
import { getModule } from '../../data/modules.js';
import './Navbar.css';

export default function Navbar({ onToggleSidebar, sidebarOpen }) {
  const { module, navigate, dbStatus, db, reloadDb } = useToolkit();
  const current = getModule(module);

  const dbChip =
    dbStatus === 'ready' ? (
      <span className="chip ok" title={`IEEE OUI bazası · ${db.meta.snapshotDate}`}>
        ● OUI bazası hazırdır
      </span>
    ) : dbStatus === 'loading' ? (
      <span className="chip info">◌ OUI bazası yüklənir…</span>
    ) : (
      <button className="chip danger navbar-retry" onClick={reloadDb} title="Yenidən cəhd et">
        ✕ OUI bazası yüklənmədi · yenilə
      </button>
    );

  return (
    <header className="navbar">
      <button className="navbar-burger" onClick={onToggleSidebar} aria-label="Menyunu aç/bağla" aria-expanded={sidebarOpen}>
        <span />
        <span />
        <span />
      </button>
      <button className="navbar-brand" onClick={() => navigate('dashboard')} aria-label="Ana səhifə">
        <span className="navbar-logo">M</span>
        <span className="navbar-name">
          MAC<b>TOOLKIT</b>
        </span>
      </button>
      <span className="navbar-crumb">
        <span className="navbar-sep">/</span>
        {current?.label}
      </span>
      <div className="navbar-right">
        {dbChip}
        {module !== 'intelligence' && (
          <button className="btn btn-primary btn-sm navbar-cta" onClick={() => navigate('intelligence')}>
            Yeni analiz
          </button>
        )}
      </div>
    </header>
  );
}
