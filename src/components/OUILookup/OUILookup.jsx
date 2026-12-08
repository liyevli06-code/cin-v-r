import { useMemo, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { analyzeIntelligence } from '../../utils/intelligenceUtils.js';
import ToolPage from '../common/ToolPage.jsx';
import MacField from '../common/MacField.jsx';
import ManufacturerPanel from '../MACIntelligence/panels/ManufacturerPanel.jsx';
import OuiDatabasePanel from '../MACIntelligence/panels/OuiDatabasePanel.jsx';

/** Daxil edilən mətni (MAC və ya 6–12 hex prefiks) tam 12 simvollu MAC-a çevirir. */
function toFullMac(text) {
  const hex = String(text).replace(/[^0-9A-Fa-f]/g, '');
  const stripped = String(text).replace(/[0-9A-Fa-f:\-.\s]/g, '');
  if (stripped) return { error: `Hex olmayan simvol(lar): ${[...new Set(stripped.split(''))].map((c) => `«${c}»`).join(', ')}.` };
  if (hex.length < 6) return { error: 'Axtarış üçün ən azı 6 hex simvol (3 bayt OUI) lazımdır.' };
  if (hex.length > 12) return { error: 'Ən çoxu 12 hex simvol (tam MAC) daxil edilə bilər.' };
  const full = hex.toUpperCase().padEnd(12, '0');
  return { hex: full, padded: hex.length < 12, given: hex.length };
}

export default function OUILookup() {
  const { db } = useToolkit();
  const [value, setValue] = useState('');
  const [submitted, setSubmitted] = useState(null);

  const conv = useMemo(() => (submitted ? toFullMac(submitted) : null), [submitted]);
  const report = useMemo(() => (conv?.hex ? analyzeIntelligence(conv.hex, db, null) : null), [conv, db]);

  return (
    <ToolPage title="OUI Lookup" phase="Mərhələ 2 · MAC alətləri" description="MAC ünvanının (və ya yalnız OUI prefiksinin) ilk baytlarına görə istehsalçını IEEE məlumat bazasından müəyyən edir. İstehsalçıya aid digər prefikslər və baza tarixi də göstərilir.">
      <MacField id="oui-mac" label="MAC ünvanı və ya OUI prefiksi" value={value} onChange={setValue} onSubmit={setSubmitted} submitLabel="Axtar" placeholder="3C:5A:B4 və ya 3C:5A:B4:12:34:56" issues={conv?.error ? [conv.error] : []} examples={[['3C:5A:B4', 'Google'], ['00:50:56', 'VMware'], ['B8:27:EB', 'Raspberry Pi'], ['00:1B:C5:00:0', 'MA-S nümunəsi']]} />
      {conv?.padded && report?.ok && (
        <div className="notice info">
          <div>{conv.given} hex simvol daxil edildi; qalan hissə 0 ilə tamamlanaraq axtarış aparıldı: <span className="mono">{report.identity.mac}</span>.</div>
        </div>
      )}
      {report?.ok && <ManufacturerPanel report={report} />}
      <OuiDatabasePanel report={report?.ok ? report : null} />
    </ToolPage>
  );
}
