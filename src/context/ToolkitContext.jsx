import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadOuiDatabase } from '../utils/ouiUtils.js';
import { analyzeIntelligence } from '../utils/intelligenceUtils.js';
import { buildNetworkContext } from '../utils/networkUtils.js';
import useHistory from '../hooks/useHistory.js';
import { isReady } from '../data/modules.js';

const ToolkitContext = createContext(null);

const readHash = () => {
  const id = window.location.hash.replace(/^#\/?/, '');
  return isReady(id) ? id : 'dashboard';
};

export function ToolkitProvider({ children }) {
  const [module, setModule] = useState(readHash);
  const [db, setDb] = useState(null);
  const [dbStatus, setDbStatus] = useState('loading'); // loading | ready | error
  const [dbError, setDbError] = useState(null);

  const [macInput, setMacInput] = useState('');
  const [networkInputs, setNetworkInputs] = useState({ arpText: '', switchText: '', source: 'user' });
  const [report, setReport] = useState(null);
  const [formError, setFormError] = useState(null);

  const history = useHistory();

  useEffect(() => {
    const onHash = () => setModule(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const loadDb = useCallback(() => {
    setDbStatus('loading');
    setDbError(null);
    loadOuiDatabase()
      .then((data) => {
        setDb(data);
        setDbStatus('ready');
      })
      .catch((err) => {
        setDbError(err.message || 'OUI bazası yüklənmədi.');
        setDbStatus('error');
      });
  }, []);

  useEffect(() => {
    loadDb();
  }, [loadDb]);

  const navigate = useCallback((id) => {
    if (!isReady(id)) return;
    window.location.hash = `/${id}`;
    setModule(id);
  }, []);

  /** Analizi icra edir. İlk uğurlu analiz tarixçəyə yazılır. */
  const analyze = useCallback(
    (input, net = networkInputs, { save = true } = {}) => {
      const network = buildNetworkContext(net);
      const result = analyzeIntelligence(input, db, network);
      setMacInput(input);
      if (!result.ok) {
        setReport(null);
        setFormError(result.parsed);
        return null;
      }
      setFormError(null);
      setReport(result);
      if (save) history.add(result, net);
      return result;
    },
    [db, networkInputs, history],
  );

  /** Tarixçədəki qeydi yenidən açır (OUI bazası və şəbəkə mətnləri ilə yenidən hesablanır). */
  const reopen = useCallback(
    (entry) => {
      const net = { arpText: entry.network.arpText, switchText: entry.network.switchText, source: entry.network.source };
      setNetworkInputs(net);
      return analyze(entry.input, net, { save: false });
    },
    [analyze],
  );

  const value = useMemo(
    () => ({
      module,
      navigate,
      db,
      dbStatus,
      dbError,
      reloadDb: loadDb,
      macInput,
      setMacInput,
      networkInputs,
      setNetworkInputs,
      report,
      formError,
      setFormError,
      analyze,
      reopen,
      history,
    }),
    [module, navigate, db, dbStatus, dbError, loadDb, macInput, networkInputs, report, formError, analyze, reopen, history],
  );

  return <ToolkitContext.Provider value={value}>{children}</ToolkitContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToolkit() {
  const ctx = useContext(ToolkitContext);
  if (!ctx) throw new Error('useToolkit yalnız ToolkitProvider daxilində istifadə oluna bilər.');
  return ctx;
}
