import { useMemo, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { analyzeIntelligence } from '../../utils/intelligenceUtils.js';
import { parseMac } from '../../utils/macUtils.js';
import ToolPage from '../common/ToolPage.jsx';
import MacField from '../common/MacField.jsx';
import HardwarePanel from '../MACIntelligence/panels/HardwarePanel.jsx';
import './MACAnalyzer.css';

export default function MACAnalyzer() {
  const { db } = useToolkit();
  const [value, setValue] = useState('3C:5A:B4:12:34:56');
  const [submitted, setSubmitted] = useState('3C:5A:B4:12:34:56');
  const parsed = useMemo(() => parseMac(submitted), [submitted]);
  const report = useMemo(() => (parsed.valid ? analyzeIntelligence(submitted, db, null) : null), [parsed, submitted, db]);

  return (
    <ToolPage title="MAC Analyzer" phase="Mərhələ 2 · MAC alətləri" description="MAC ünvanını 6 bayta bölür, 48 bitlik quruluşunu, binary və hexadecimal qarşılığını göstərir, OUI ilə cihaz identifikatorunu ayırır və hər baytın funksiyasını izah edir.">
      <MacField id="an-mac" value={value} onChange={setValue} onSubmit={setSubmitted} submitLabel="Analiz et" issues={submitted === value && !parsed.valid ? parsed.issues : []} examples={[['3C:5A:B4:12:34:56', 'Universal unicast'], ['DA:A1:19:4C:7E:02', 'Lokal'], ['01:00:5E:00:00:FB', 'Multicast']]} />
      {report?.ok && (
        <div className="an-wrap">
          <div className="card an-oui">
            <div className="card-title">OUI və cihaz identifikatoru</div>
            <div className="an-split mono">
              <span className="an-part oui">{report.hardware.oui}</span>
              <span className="an-part nic">{report.hardware.nic}</span>
            </div>
            <div className="chip-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
              <span className="chip info">OUI: {report.manufacturer.found ? report.manufacturer.name : 'naməlum / tətbiq olunmur'}</span>
              <span className="chip purple">NIC: istehsalçının təyin etdiyi 24 bit</span>
            </div>
          </div>
          <HardwarePanel report={report} />
        </div>
      )}
    </ToolPage>
  );
}
