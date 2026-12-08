import { useToolkit } from '../../context/ToolkitContext.jsx';
import { MODULES, MODULE_GROUPS } from '../../data/modules.js';
import './Sidebar.css';

export default function Sidebar({ open, onClose }) {
  const { module, navigate } = useToolkit();

  return (
    <>
      <div className={`sidebar-scrim ${open ? 'show' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Modullar">
        <nav>
          {MODULE_GROUPS.map((group) => (
            <div className="sidebar-group" key={group.id}>
              <div className="sidebar-group-title">{group.label}</div>
              {MODULES.filter((m) => m.group === group.id).map((m) => {
                const active = module === m.id;
                return (
                  <button
                    key={m.id}
                    className={`sidebar-item ${active ? 'active' : ''} ${m.ready ? '' : 'locked'}`}
                    disabled={!m.ready}
                    aria-current={active ? 'page' : undefined}
                    title={m.ready ? m.description : `${m.description} (Mərhələ ${m.phase}-də hazırlanacaq)`}
                    onClick={() => {
                      navigate(m.id);
                      onClose();
                    }}
                  >
                    <span className="sidebar-icon" aria-hidden="true">
                      {m.icon}
                    </span>
                    <span className="sidebar-label">{m.label}</span>
                    {!m.ready && <span className="sidebar-phase">M{m.phase}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="sidebar-foot-title">Hazır: Mərhələ 1 + Generator</div>
          <p>Solğun modullar növbəti mərhələlərdə hazırlanacaq və hələlik açılmır.</p>
        </div>
      </aside>
    </>
  );
}
