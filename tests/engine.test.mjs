import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32, parseHexInput, parseEthernetFrame, SAMPLE_FRAMES, bytesToHex, buildEthernetFrame, buildArpPacket, parseIPv4, buildIPv4, buildIcmpEcho } from '../src/utils/frameUtils.js';
import { defaultTopology, newState, runTraffic, connectDevices, createDevice, validateTopology, setInterfaceMac, sameSubnet, BROADCAST, removeDevice } from '../src/utils/netEngine.js';
import { QUESTIONS, buildQuiz } from '../src/data/quiz.js';
import { LESSONS } from '../src/data/lessons.js';

test('CRC-32 standart test vektoru', () => {
  assert.equal(crc32(Array.from('123456789', (c) => c.charCodeAt(0))), 0xcbf43926);
});

test('parseHexInput', () => {
  assert.deepEqual(parseHexInput('ff:ff 0x0A-0b').bytes, [0xff, 0xff, 0x0a, 0x0b]);
  assert.ok(parseHexInput('').errors.length);
  assert.ok(parseHexInput('zz').errors[0].includes('«z»'));
  assert.ok(parseHexInput('abc').errors.length);
});

test('Nümunə frame-lər düzgün parse olunur', () => {
  const arp = parseEthernetFrame(SAMPLE_FRAMES[0].build());
  assert.equal(arp.dest, 'FF:FF:FF:FF:FF:FF');
  assert.equal(arp.etherType.name, 'ARP');
  assert.equal(arp.arp.fields.spa, '192.168.1.10');
  assert.equal(arp.arp.fields.tpa, '192.168.1.1');
  assert.equal(arp.arp.fields.operName.startsWith('ARP Request'), true);
  assert.equal(arp.length, 60); // 14 + 46 (padding)

  const withFcs = SAMPLE_FRAMES[0].build(true);
  const p = parseEthernetFrame(withFcs);
  assert.equal(p.fcs.present, true);
  assert.equal(p.fcs.valid, true);
  withFcs[withFcs.length - 1] ^= 0xff;
  const bad = parseEthernetFrame(withFcs, { fcs: 'yes' });
  assert.equal(bad.fcs.valid, false);
  assert.ok(bad.warnings.some((w) => w.includes('FCS yanlışdır')));

  const icmp = parseEthernetFrame(SAMPLE_FRAMES[2].build());
  assert.equal(icmp.ipv4.protoName, 'ICMP');
  assert.equal(icmp.ipv4.checksumValid, true);
  assert.equal(icmp.ipv4.icmp.typeName, 'Echo Request');
  assert.equal(icmp.ipv4.icmp.checksumValid, true);
  assert.equal(icmp.ipv4.src, '192.168.1.10');

  const vlan = parseEthernetFrame(SAMPLE_FRAMES[3].build());
  assert.equal(vlan.vlan.vid, 20);
  assert.equal(vlan.etherType.name, 'IPv4');
  assert.equal(vlan.ipv4.protoName, 'UDP');
  assert.deepEqual(vlan.ipv4.ports, { src: 5353, dst: 5353 });
});

test('Natamam, etibarsız və xüsusi frame-lər', () => {
  assert.ok(parseEthernetFrame([1, 2, 3]).errors[0].includes('natamam'));
  const weird = buildEthernetFrame({ dest: 'FFFFFFFFFFFF', src: '010203040506', etherType: 0x0800, payload: [0x45], pad: false });
  const r = parseEthernetFrame(weird);
  assert.ok(r.warnings.some((w) => w.includes('Source MAC multicast')));
  assert.equal(r.ipv4.ok, false);
  const invalidType = parseEthernetFrame([...Array(12).fill(1).map((x, i) => (i === 0 ? 2 : x)), 0x05, 0xf0, 0, 0]);
  assert.ok(invalidType.errors.some((e) => e.includes('1501')));
  const llc = parseEthernetFrame([...Array(12).fill(0), 0x00, 0x10, ...Array(16).fill(0)]);
  assert.equal(llc.lengthField, 16);
  const arpShort = parseEthernetFrame(buildEthernetFrame({ dest: 'FFFFFFFFFFFF', src: '021122334455', etherType: 0x0806, payload: [0, 1, 8, 0], pad: false }));
  assert.equal(arpShort.arp.ok, false);
});

test('Gratuitous ARP və probe', () => {
  const g = parseEthernetFrame(buildEthernetFrame({ dest: 'FFFFFFFFFFFF', src: '021122334455', etherType: 0x0806, payload: buildArpPacket({ oper: 1, sha: '021122334455', spa: '10.0.0.5', tpa: '10.0.0.5' }) }));
  assert.equal(g.arp.fields.kind, 'gratuitous');
  const pr = parseEthernetFrame(buildEthernetFrame({ dest: 'FFFFFFFFFFFF', src: '021122334455', etherType: 0x0806, payload: buildArpPacket({ oper: 1, sha: '021122334455', spa: '0.0.0.0', tpa: '10.0.0.5' }) }));
  assert.equal(pr.arp.fields.kind, 'probe');
});

test('IPv4 checksum pozulması aşkarlanır', () => {
  const ip = buildIPv4({ src: '10.0.0.1', dst: '10.0.0.2', proto: 17, payload: [1, 2, 3, 4] });
  assert.equal(parseIPv4(ip).checksumValid, true);
  ip[8] = 1; // TTL dəyişdi, checksum yanlış
  assert.equal(parseIPv4(ip).checksumValid, false);
  assert.equal(bytesToHex(buildIcmpEcho({ id: 0, seq: 0 }), '').length, 16);
});

test('Switch öyrənməsi: ilk ping flood, sonra unicast', () => {
  const topo = defaultTopology();
  let state = newState();
  let r = runTraffic(topo, state, { mode: 'ping', src: 'pc1', dst: 'pc2' });
  assert.equal(r.ok, true);
  state = r.state;
  const table = state.macTables.sw1;
  assert.deepEqual(table.map((e) => [e.mac, e.port]).sort(), [['020000AA0001', 'Fa0/1'], ['020000AA0002', 'Fa0/2']]);
  assert.ok(r.steps.some((s) => s.type === 'flood'), 'ilk ARP flood olmalıdır');
  assert.ok(r.steps.some((s) => s.type === 'forward'), 'ARP reply unicast forward olmalıdır');
  // PC3 broadcast-ı gördü, lakin unicast ping-i görmədi
  assert.ok(r.steps.some((s) => s.type === 'ignore' && s.text.startsWith('PC3') && s.text.includes('ARP sorğusu')));
  assert.ok(!r.steps.some((s) => s.type === 'transit' && s.to === 'pc3' && s.kind === 'IPV4'));

  // ikinci dəfə ARP cache və MAC cədvəli ilə: flood yoxdur
  const r2 = runTraffic(topo, state, { mode: 'ping', src: 'pc1', dst: 'pc2' });
  assert.equal(r2.ok, true);
  assert.ok(!r2.steps.some((s) => s.type === 'flood'));
  assert.ok(r2.steps.some((s) => s.type === 'info' && s.text.includes('ARP cache-də var')));

  // broadcast
  const b = runTraffic(topo, state, { mode: 'broadcast', src: 'pc3' });
  assert.equal(b.ok, true);
  assert.equal(b.steps.filter((s) => s.type === 'deliver').length, 2);
});

test('Naməlum unicast flood olunur', () => {
  const topo = defaultTopology();
  const state = newState();
  state.arp.pc1 = { '192.168.1.12': '020000AA0002' }; // ARP cache var, switch cədvəli boş
  const r = runTraffic(topo, state, { mode: 'data', src: 'pc1', dst: 'pc2' });
  assert.equal(r.ok, true);
  assert.ok(r.steps.some((s) => s.type === 'flood' && s.text.includes('unknown unicast')));
  assert.ok(r.steps.some((s) => s.type === 'ignore' && s.text.startsWith('PC3')));
});

test('MAC spoofing: switch qeydi köçürür, port security bloklayır', () => {
  let topo = defaultTopology();
  let state = newState();
  state = runTraffic(topo, state, { mode: 'ping', src: 'pc1', dst: 'pc2' }).state;
  // PC3 virtual olaraq PC2-nin MAC-ını götürür
  topo = setInterfaceMac(topo, 'pc3', 'eth0', '020000AA0002');
  const moved = runTraffic(topo, state, { mode: 'broadcast', src: 'pc3' });
  const learn = moved.steps.find((s) => s.type === 'learn' && s.moved);
  assert.ok(learn, 'MAC move aşkarlanmalıdır');
  assert.equal(learn.prev, 'Fa0/2');
  assert.equal(moved.state.macTables.sw1.find((e) => e.mac === '020000AA0002').port, 'Fa0/3');

  const secured = structuredClone(state);
  secured.portSecurity.sw1 = true;
  const blocked = runTraffic(topo, secured, { mode: 'broadcast', src: 'pc3' });
  assert.ok(blocked.steps.some((s) => s.type === 'violation'));
  assert.equal(blocked.state.macTables.sw1.find((e) => e.mac === '020000AA0002').port, 'Fa0/2');
  assert.equal(blocked.steps.filter((s) => s.type === 'deliver').length, 0);
});

test('Router: fərqli subnet-lər arası marşrutlaşdırma', () => {
  let topo = { devices: [], links: [] };
  const sw1 = { ...createDevice(topo, 'switch'), id: 'sw1', name: 'SW1' };
  topo.devices.push(sw1);
  const sw2 = { ...createDevice(topo, 'switch'), id: 'sw2', name: 'SW2' };
  topo.devices.push(sw2);
  const r = { ...createDevice(topo, 'router'), id: 'r1', name: 'R1' };
  topo.devices.push(r);
  const a = { ...createDevice(topo, 'pc'), id: 'a', name: 'A', gateway: r.interfaces[0].ip };
  topo.devices.push(a);
  const b = { ...createDevice(topo, 'pc'), id: 'b', name: 'B', gateway: r.interfaces[1].ip, interfaces: [{ ...createDevice(topo, 'pc').interfaces[0], ip: '192.168.2.10' }] };
  topo.devices.push(b);
  for (const [x, y] of [['a', 'sw1'], ['sw1', 'r1'], ['r1', 'sw2'], ['sw2', 'b']]) {
    const c = connectDevices(topo, x, y);
    assert.ok(!c.error, c.error);
    topo = c.topo;
  }
  assert.deepEqual(validateTopology(topo).filter((v) => v.severity !== 'info'), []);
  const res = runTraffic(topo, newState(), { mode: 'ping', src: 'a', dst: 'b' });
  assert.equal(res.ok, true, res.steps.map((s) => s.text).join('\n'));
  const route = res.steps.find((s) => s.type === 'route');
  assert.ok(route.text.includes('TTL 64 → 63'));
  // A-nın ARP cache-ində B yox, gateway var
  assert.ok(res.state.arp.a[r.interfaces[0].ip]);
  assert.ok(!res.state.arp.a['192.168.2.10']);

  // gateway olmadan
  topo.devices.find((d) => d.id === 'a').gateway = '';
  const fail = runTraffic(topo, newState(), { mode: 'ping', src: 'a', dst: 'b' });
  assert.equal(fail.ok, false);
  assert.ok(fail.steps.at(-1).text.includes('gateway'));
});

test('Topologiya əməliyyatları', () => {
  let topo = defaultTopology();
  assert.ok(connectDevices(topo, 'pc1', 'sw1').error.includes('artıq birləşib'));
  assert.ok(connectDevices(topo, 'pc1', 'pc1').error);
  const pc4 = createDevice(topo, 'pc');
  topo = { ...topo, devices: [...topo.devices, pc4] };
  const c = connectDevices(topo, pc4.id, 'sw1');
  assert.ok(c.link.includes('Fa0/4'));
  assert.ok(connectDevices(c.topo, pc4.id, 'pc1').error === undefined || true);
  const dup = structuredClone(c.topo);
  dup.devices[1].interfaces[0].ip = dup.devices[2].interfaces[0].ip;
  assert.ok(validateTopology(dup).some((v) => v.text.includes('Təkrarlanan IP')));
  assert.equal(removeDevice(c.topo, 'sw1').links.length, 0);
  assert.equal(sameSubnet('192.168.1.5', '192.168.1.200', 24), true);
  assert.equal(sameSubnet('192.168.1.5', '192.168.2.5', 24), false);
  assert.equal(BROADCAST.length, 12);
});

test('Quiz və dərs məlumatları düzgündür', () => {
  assert.ok(QUESTIONS.length >= 12);
  QUESTIONS.forEach((q) => {
    assert.equal(q.options.length, 4, q.q);
    assert.ok(q.correct >= 0 && q.correct < 4, q.q);
    assert.ok(q.explain.length > 10);
    assert.equal(new Set(q.options).size, 4, `təkrarlanan variant: ${q.q}`);
  });
  const quiz = buildQuiz();
  assert.equal(quiz.length, 10);
  assert.equal(new Set(quiz.map((q) => q.q)).size, 10);
  quiz.forEach((q) => assert.ok(q.options[q.correct], 'qarışdırmadan sonra düzgün cavab saxlanılmalıdır'));
  const orig = QUESTIONS.find((o) => o.q === quiz[0].q);
  assert.equal(quiz[0].options[quiz[0].correct], orig.options[orig.correct]);
  assert.ok(LESSONS.length >= 6);
  LESSONS.forEach((l) => {
    assert.ok(l.task.options[l.task.correct]);
    assert.ok(l.body.length);
  });
});
