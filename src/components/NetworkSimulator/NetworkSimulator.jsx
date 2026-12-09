import { useMemo, useState } from 'react';
import { defaultTopology, newState } from '../../utils/netEngine.js';
import ToolPage from '../common/ToolPage.jsx';
import TrafficLab from '../common/TrafficLab.jsx';

export default function NetworkSimulator() {
  const topo = useMemo(() => defaultTopology(), []);
  const [state, setState] = useState(newState);
  return (
    <ToolPage title="Network Simulator" phase="Mərhələ 4 · Şəbəkə laboratoriyası" description="3 kompüter və 1 switch-dən ibarət virtual şəbəkə. Unicast, broadcast, ping və ARP göndərin: switch MAC ünvanları necə öyrənir, nə vaxt flood edir və nə vaxt yalnız bir porta göndərir. Hamısı simulyasiyadır, real şəbəkəyə paket getmir.">
      <TrafficLab topo={topo} state={state} setState={setState} source="Network Simulator" />
    </ToolPage>
  );
}
