import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultTopology, newState, runTraffic } from '../src/utils/netEngine.js';
import { buildFieldMap } from '../src/utils/fieldMap.js';
import { parseEthernetFrame, SAMPLE_FRAMES } from '../src/utils/frameUtils.js';
import { collect, server } from '../agent/interface-agent.mjs';

test('ARP rejimi: pc1 pc3-ün MAC-ını öyrənir', () => {
  const r = runTraffic(defaultTopology(), newState(), { mode: 'arp', src: 'pc1', dst: 'pc3' });
  assert.ok(r.ok);
  assert.equal(r.state.arp.pc1['192.168.1.13'], '020000AA0003');
  assert.ok(r.steps.some((s) => s.type === 'flood'));
});

test('fieldMap: hər nümunə frame üçün sahələr baytları üst-üstə salmır', () => {
  for (const s of SAMPLE_FRAMES) {
    const bytes = Uint8Array.from(s.build(true));
    const f = buildFieldMap(Array.from(bytes), parseEthernetFrame(bytes, { fcs: 'auto' }));
    assert.ok(f.length > 3);
    const sorted = [...f].sort((a, b) => a.start - b.start);
    for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i].start >= sorted[i - 1].end, `${s.id}: ${sorted[i].id} üst-üstə düşür`);
  }
});

test('agent: token və origin qaydaları', async () => {
  assert.ok(Array.isArray(collect()));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const noTok = await fetch(`${base}/interfaces`);
  assert.equal(noTok.status, 401);
  const badOrigin = await fetch(`${base}/health`, { headers: { Origin: 'https://evil.example' } });
  assert.equal(badOrigin.status, 403);
  const health = await fetch(`${base}/health`);
  assert.equal(health.status, 200);
  server.close();
});

import { sanitizeTopology, defaultTopology as dt, connectDevices, createDevice, setInterfaceMac } from '../src/utils/netEngine.js';
test('sanitizeTopology: düzgün və pozuq giriş', () => {
  assert.ok(sanitizeTopology(JSON.parse(JSON.stringify(dt()))).topo);
  assert.ok(sanitizeTopology({}).error);
  assert.ok(sanitizeTopology({ devices: [{ id: 'a', type: 'pc', interfaces: [] }], links: [] }).error);
  assert.ok(sanitizeTopology({ devices: [], links: [{ a: { dev: 'x' }, b: { dev: 'y' } }] }).error);
});

test('Spoofing: MAC köçürülməsi və port security', () => {
  let t = dt();
  let r = runTraffic(t, newState(), { mode: 'ping', src: 'pc2', dst: 'pc1' });
  t = setInterfaceMac(t, 'pc3', 'eth0', '020000AA0001');
  const r2 = runTraffic(t, r.state, { mode: 'ping', src: 'pc3', dst: 'pc2' });
  assert.ok(r2.steps.some((s) => s.moved));
  const st = { ...r.state, portSecurity: { sw1: true } };
  const r3 = runTraffic(t, st, { mode: 'ping', src: 'pc3', dst: 'pc2' });
  assert.ok(r3.steps.some((s) => s.type === 'violation'));
});

test('connectDevices: təkrar və öz-özünə', () => {
  const t = dt();
  assert.ok(connectDevices(t, 'pc1', 'sw1').error);
  assert.ok(connectDevices(t, 'pc1', 'pc1').error);
  const r = createDevice(t, 'router');
  assert.equal(r.interfaces.length, 2);
});
