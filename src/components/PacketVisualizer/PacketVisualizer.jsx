import { useMemo, useState } from 'react';
import { bytesToHex, parseEthernetFrame, parseHexInput, SAMPLE_FRAMES } from '../../utils/frameUtils.js';
import { buildFieldMap, LAYERS } from '../../utils/fieldMap.js';
import useStepPlayer from '../../hooks/useStepPlayer.js';
import ToolPage from '../common/ToolPage.jsx';
import HexView from '../common/HexView.jsx';
import './PacketVisualizer.css';

const LAYER_TEXT = {
  eth: 'Ethernet başlığı (L2): hədəf MAC, mənbə MAC və EtherType. Switch yalnız bu qatı oxuyub frame-i hansı porta göndərəcəyini qərar verir.',
  vlan: '802.1Q teqi: frame-in hansı VLAN-a aid olduğunu göstərir.',
  arp: 'ARP mesajı: IP ünvanın MAC ünvanını tapmaq üçün istifadə olunur. ARP-ın özü IP paketi deyil, birbaşa Ethernet frame-ə yerləşdirilir.',
  ip: 'IPv4 başlığı (L3): mənbə/hədəf IP, TTL və protokol. Router bu qata baxıb paketi marşrutlaşdırır; MAC ünvanlar isə hər hop-da dəyişir.',
  l4: 'Üst qat protokolu (ICMP/UDP/TCP): ping, DNS, veb və s. Məlumatı tətbiqə çatdırır.',
  data: 'Faydalı yük (payload): ötürülən real məlumat və ya Ethernet-in minimum ölçüsü üçün əlavə edilmiş padding.',
  fcs: 'FCS (CRC-32): frame-in ötürülmə zamanı pozulub-pozulmadığını yoxlayır. Səhv olarsa frame atılır.',
};

export default function PacketVisualizer() {
  const [sample, setSample] = useState(2);
  const [text, setText] = useState(() => bytesToHex(SAMPLE_FRAMES[2].build(true)));
  const input = useMemo(() => parseHexInput(text), [text]);
  const parsed = useMemo(() => (input.errors.length ? null : parseEthernetFrame(input.bytes, { fcs: 'auto' })), [input]);
  const fields = useMemo(() => (parsed ? buildFieldMap(input.bytes, parsed) : []), [parsed, input]);
  const layers = useMemo(() => [...new Set(fields.map((f) => f.layer))], [fields]);
  const player = useStepPlayer(layers.length, { interval: 1800 });
  const [selected, setSelected] = useState(null);

  const visible = player.index < 0 ? [] : layers.slice(0, player.index + 1);
  const shownFields = fields.filter((f) => visible.includes(f.layer));
  const current = player.index >= 0 ? layers[player.index] : null;
  const sel = shownFields.find((f) => f.id === selected) || null;

  const load = (i) => {
    setSample(i);
    setText(bytesToHex(SAMPLE_FRAMES[i].build(true)));
    setSelected(null);
    player.reset();
  };

  return (
    <ToolPage title="Packet Visualizer" phase="Mərhələ 3 · Şəbəkə təhlili" description="Frame-in qatlarını (Ethernet → IP → ICMP/UDP/TCP) addım-addım açır: hər qat HEX dump-da öz rəngi ilə görünür və nə üçün olduğu izah olunur. Nümunə seçin və ya öz HEX frame-inizi yapışdırın.">
      <div className="card">
        <div className="tool-row">
          {SAMPLE_FRAMES.map((s, i) => (
            <button key={s.id} className={`chip example-chip ${sample === i ? 'active' : ''}`} onClick={() => load(i)}>{s.label}</button>
          ))}
        </div>
        <label className="field-label" htmlFor="pv-hex" style={{ marginTop: 14 }}>Frame (HEX)</label>
        <textarea id="pv-hex" className="textarea" style={{ minHeight: 90 }} value={text} onChange={(e) => { setText(e.target.value); setSample(-1); setSelected(null); player.reset(); }} spellCheck={false} />
        {input.errors.length > 0 && <div className="notice error" style={{ marginTop: 10 }} role="alert"><div>{input.errors.join(' ')}</div></div>}
        {parsed && parsed.errors.length > 0 && <div className="notice error" style={{ marginTop: 10 }}><div>{parsed.errors.join(' ')}</div></div>}
      </div>

      {layers.length > 0 && (
        <>
          <div className="card">
            <div className="steplist-controls">
              <button className="btn btn-sm" onClick={player.prev} disabled={player.index < 0}>◀ Geri</button>
              {player.playing ? <button className="btn btn-sm" onClick={player.pause}>❚❚ Dayandır</button> : <button className="btn btn-sm btn-primary" onClick={player.play}>▶ Avto oynat</button>}
              <button className="btn btn-sm" onClick={player.next} disabled={player.index >= layers.length - 1}>Növbəti qat ▶</button>
              <button className="btn btn-sm" onClick={player.showAll}>Hamısını göstər</button>
              <button className="btn btn-sm" onClick={player.reset} disabled={player.index < 0}>Başa qayıt</button>
            </div>
            <div className="pv-stack" aria-label="Qat yığını">
              {layers.map((l, i) => (
                <div key={l} className={`pv-layer l-${l} ${i <= player.index ? 'on' : ''} ${i === player.index ? 'cur' : ''}`} style={{ marginLeft: i * 14 }}>
                  <b>{LAYERS[l].label}</b>
                  <span className="muted"> · {fields.filter((f) => f.layer === l).map((f) => f.end - f.start).reduce((a, b) => a + b, 0)} bayt</span>
                </div>
              ))}
            </div>
            <p className="pv-explain" aria-live="polite">{current ? LAYER_TEXT[current] : '«Növbəti qat» düyməsi ilə frame-i qatlarına ayırın. Bayt sayı: ' + input.bytes.length + '.'}</p>
          </div>

          <div className="card">
            <div className="card-title">HEX dump</div>
            <HexView bytes={input.bytes} fields={shownFields} selectedId={selected} onSelect={setSelected} />
            {sel ? (
              <div className="field-detail"><b>{sel.label}</b> · <span className="mono">{sel.value}</span><div className="muted" style={{ marginTop: 4 }}>{sel.explain}</div></div>
            ) : <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>Açılmış qatın baytına klikləyin: sahənin mənası göstəriləcək.</p>}
          </div>
        </>
      )}
    </ToolPage>
  );
}
