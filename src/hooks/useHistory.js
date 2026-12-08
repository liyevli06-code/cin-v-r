import { useCallback, useState } from 'react';

const KEY = 'mac-toolkit.history.v1';
const MAX_ENTRIES = 50;
const MAX_TEXT = 20000;

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(entries) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

/** Analiz nəticəsindən müqayisə üçün yığcam faktlar çıxarır. */
export function extractFacts(report) {
  return {
    mac: report.identity.mac,
    vendor: report.identity.vendor || 'Naməlum',
    oui: report.identity.oui,
    registry: report.identity.registry || '—',
    cast: report.hardware.castLabel,
    administration: report.hardware.administration === 'local' ? 'Locally Administered' : 'Universal',
    igBit: report.hardware.igBit,
    ulBit: report.hardware.ulBit,
    attention: report.summary.attention,
    notes: report.summary.notes,
    networkSource: report.network.source.label,
    ips: report.network.ips.join(', ') || '—',
    ports: report.network.ports.join(', ') || '—',
  };
}

/** localStorage-də analiz tarixçəsi. Tam hesabat saxlanmır: giriş yenidən hesablanır. */
export default function useHistory() {
  const [entries, setEntries] = useState(read);
  const [persistError, setPersistError] = useState(false);

  const commit = useCallback((next) => {
    setEntries(next);
    setPersistError(!write(next));
  }, []);

  const add = useCallback(
    (report, networkInputs) => {
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: report.createdAt,
        input: report.input,
        facts: extractFacts(report),
        headline: report.summary.headline,
        network: {
          source: networkInputs?.source || 'none',
          arpText: String(networkInputs?.arpText || '').slice(0, MAX_TEXT),
          switchText: String(networkInputs?.switchText || '').slice(0, MAX_TEXT),
        },
      };
      commit([entry, ...read()].slice(0, MAX_ENTRIES));
      return entry;
    },
    [commit],
  );

  const remove = useCallback((id) => commit(read().filter((e) => e.id !== id)), [commit]);
  const clear = useCallback(() => commit([]), [commit]);

  return { entries, add, remove, clear, persistError };
}
