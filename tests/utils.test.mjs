import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseMac, analyzeMac, formatMac, generateMac, diffMacs, toEui64 } from '../src/utils/macUtils.js';
import { lookupOui, getPrefixesForOrg, searchVendors } from '../src/utils/ouiUtils.js';
import { parseArpTable, parseSwitchTable, findNetworkAnomalies, buildNetworkContext, SAMPLE_ARP, SAMPLE_SWITCH } from '../src/utils/networkUtils.js';
import { analyzeIntelligence } from '../src/utils/intelligenceUtils.js';
import { assemblePdf, toCsv } from '../src/utils/exportUtils.js';

const db = JSON.parse(readFileSync(new URL('../public/data/oui-database.json', import.meta.url), 'utf8'));

test('parseMac: düzgün formatlar', () => {
  for (const [input, format] of [
    ['00:1A:2B:3C:4D:5E', 'colon'],
    ['00-1a-2b-3c-4d-5e', 'hyphen'],
    ['001A.2B3C.4D5E', 'dot'],
    ['001a2b3c4d5e', 'plain'],
    ['  00:1A:2B:3C:4D:5E  ', 'colon'],
  ]) {
    const r = parseMac(input);
    assert.equal(r.valid, true, input);
    assert.equal(r.hex, '001A2B3C4D5E');
    assert.equal(r.format, format);
  }
});

test('parseMac: yanlış formatlar', () => {
  const bad = ['', '00:1A:2B:3C:4D', '00:1A:2B:3C:4D:5E:6F', '00:1A:2B:3C:4D:ZZ', '00:1A-2B:3C-4D:5E', '001A.2B3C.4D', 'AA:BB:C:DD:EE:FF', '00 1A 2B 3C 4D 5E', '00:1A:2B:3C:4D:5E:', '0G1A2B3C4D5E'];
  for (const input of bad) {
    const r = parseMac(input);
    assert.equal(r.valid, false, `"${input}" yanlış olmalıdır`);
    assert.ok(r.issues.length > 0);
    assert.equal(r.hex, null);
  }
  assert.ok(parseMac('00:1A:2B:3C:4D:ZZ').issues.some((i) => i.code === 'non-hex'));
  assert.ok(parseMac('00:1A-2B:3C-4D:5E').issues.some((i) => i.code === 'mixed-separators'));
});

test('analyzeMac: I/G və U/L bitləri', () => {
  const uni = analyzeMac('001A2B3C4D5E');
  assert.equal(uni.igBit, 0);
  assert.equal(uni.ulBit, 0);
  assert.equal(uni.cast, 'unicast');
  assert.equal(uni.administration, 'universal');
  assert.equal(uni.binary.length, 48);
  assert.equal(uni.binaryBytes[0], '00000000');
  assert.equal(uni.oui, '00:1A:2B');
  assert.equal(uni.nic, '3C:4D:5E');

  const multi = analyzeMac('01005E000001');
  assert.equal(multi.cast, 'multicast');
  assert.ok(multi.special.some((s) => s.id === 'ipv4-multicast'));

  const bc = analyzeMac('FFFFFFFFFFFF');
  assert.equal(bc.cast, 'broadcast');
  assert.ok(bc.special.some((s) => s.id === 'broadcast'));

  const local = analyzeMac('024200000001');
  assert.equal(local.ulBit, 1);
  assert.equal(local.igBit, 0);
  assert.equal(local.administration, 'local');
  assert.ok(local.special.some((s) => s.id === 'docker'));

  assert.equal(analyzeMac('0180C2000000').special[0].id, 'ieee-reserved');
  assert.equal(analyzeMac('000000000000').special[0].id, 'null');
});

test('EUI-64 / IPv6 link-local', () => {
  assert.equal(toEui64('001A2B3C4D5E').linkLocal, 'fe80::21a:2bff:fe3c:4d5e');
  assert.equal(toEui64('001A2B3C4D5E').eui64, '021a:2bff:fe3c:4d5e');
});

test('formatMac və diffMacs', () => {
  assert.equal(formatMac('001A2B3C4D5E', 'dot', false), '001a.2b3c.4d5e');
  assert.equal(formatMac('001A2B3C4D5E', 'hyphen'), '00-1A-2B-3C-4D-5E');
  const diff = diffMacs('000000000000', '000000000001');
  assert.equal(diff.filter(Boolean).length, 1);
  assert.equal(diff[47], true);
});

test('generateMac seçimlərə uyğun yaradır', () => {
  for (let i = 0; i < 200; i++) {
    for (const cast of ['unicast', 'multicast']) {
      for (const administration of ['universal', 'local']) {
        const hex = generateMac({ cast, administration });
        const a = analyzeMac(hex);
        assert.match(hex, /^[0-9A-F]{12}$/);
        assert.equal(a.cast, hex === 'FFFFFFFFFFFF' ? 'broadcast' : cast);
        assert.equal(a.administration, administration);
      }
    }
  }
});

test('OUI axtarışı (real IEEE məlumatı)', () => {
  assert.equal(lookupOui('3C5AB4123456', db).name, 'Google, Inc.');
  assert.equal(lookupOui('3C5AB4123456', db).registry, 'MA-L');
  assert.equal(lookupOui('005056000001', db).name, 'VMware, Inc.');
  assert.equal(lookupOui('B827EB000001', db).name, 'Raspberry Pi Foundation');
  // MA-M və MA-S ən uzun prefiks qaydası
  assert.equal(lookupOui('1006480ABCDE'.padEnd(12, '0').slice(0, 12), db).registry, 'MA-M');
  assert.equal(lookupOui('001BC5000123', db).registry, 'MA-S');
  assert.equal(lookupOui('001BC5000123', db).name, 'Converging Systems Inc.');
});

test('OUI axtarışı: multicast, lokal və naməlum', () => {
  const mc = lookupOui('01005E000001', db);
  assert.equal(mc.name, 'ICANN, IANA Department'); // 00:00:5E, I/G sıfırlanıb
  assert.equal(lookupOui('024200000001', db).status, 'locally-administered');
  // Bazada olmayan universal unicast prefiksi tap
  let free = null;
  for (let n = 0; n < 0x7f0000 && !free; n += 0x010101) {
    const p = (n * 2).toString(16).toUpperCase().padStart(6, '0');
    if (parseInt(p.slice(0, 2), 16) & 3) continue;
    if (db.l[p] === undefined && !Object.keys(db.m).some((k) => k.startsWith(p)) && !Object.keys(db.s).some((k) => k.startsWith(p))) free = p;
  }
  assert.ok(free, 'qeydiyyatsız prefiks tapılmalıdır');
  const unknown = lookupOui(`${free}000000`, db);
  assert.equal(unknown.status, 'unregistered');
  assert.equal(unknown.found, false);
  assert.equal(unknown.name, null);
  assert.equal(lookupOui('001A2B3C4D5E', null).status, 'no-database');
});

test('İstehsalçıya aid digər OUI prefiksləri', () => {
  const g = lookupOui('3C5AB4123456', db);
  const prefixes = getPrefixesForOrg(db, g.orgIndex);
  assert.ok(prefixes.length > 5);
  assert.ok(prefixes.some((p) => p.prefix === '3C5AB4'));
  const res = searchVendors(db, 'raspberry');
  assert.ok(res.total >= 1);
  assert.deepEqual(searchVendors(db, 'a'), { total: 0, items: [] });
});

test('ARP cədvəli: Windows, Linux, macOS, Cisco', () => {
  const win = parseArpTable('  192.168.1.1           00-11-22-33-44-55     dynamic');
  assert.deepEqual(win.entries.map((e) => [e.ip, e.mac]), [['192.168.1.1', '001122334455']]);
  const linux = parseArpTable('192.168.1.5 ether 00:11:22:33:44:66 C eth0\n192.168.1.6 dev eth0 lladdr 00:11:22:33:44:77 REACHABLE');
  assert.equal(linux.entries.length, 2);
  const mac = parseArpTable('? (192.168.1.9) at 0:11:22:3:44:5 on en0 ifscope [ethernet]\n? (192.168.1.10) at (incomplete) on en0');
  assert.equal(mac.entries[0].mac, '001122034405'); // baş sıfırı düşmüş macOS formatı: 0:11:22:3:44:5
  assert.equal(mac.skipped.length, 1);
  const cisco = parseArpTable('Internet  10.0.0.1   5   0011.2233.4455  ARPA   Vlan1');
  assert.equal(cisco.entries[0].mac, '001122334455');
});

test('Switch MAC cədvəli', () => {
  const t = parseSwitchTable(SAMPLE_SWITCH);
  assert.equal(t.entries.length, 5);
  assert.deepEqual(t.entries[0], { line: 3, vlan: '10', mac: '001B44113AB7', type: 'dynamic', port: 'Gi0/1' });
});

test('Şəbəkə anomaliyaları (təkrarlar)', () => {
  const ctx = buildNetworkContext({ arpText: SAMPLE_ARP, switchText: SAMPLE_SWITCH, source: 'simulation' });
  assert.equal(ctx.source, 'simulation');
  const ids = ctx.anomalies.map((a) => a.id);
  assert.ok(ids.includes('arp-mac-multi-ip'));
  assert.ok(ids.includes('switch-mac-multi-port'));
  assert.equal(buildNetworkContext({ arpText: '', switchText: '', source: 'user' }).source, 'none');
  assert.deepEqual(findNetworkAnomalies({ arp: [], table: [] }), []);
});

test('MAC Intelligence hesabatı', () => {
  const ctx = buildNetworkContext({ arpText: SAMPLE_ARP, switchText: SAMPLE_SWITCH, source: 'simulation' });
  const r = analyzeIntelligence('3c-5a-b4-12-34-56', db, ctx);
  assert.equal(r.ok, true);
  assert.equal(r.identity.vendor, 'Google, Inc.');
  assert.equal(r.identity.mac, '3C:5A:B4:12:34:56');
  assert.deepEqual(r.network.ips, ['192.168.10.20', '192.168.10.21']);
  assert.equal(r.network.ports.length, 2);
  assert.ok(r.security.find((c) => c.id === 'duplicates').severity === 'warn');
  assert.ok(r.security.every((c) => c.result && c.explanation && c.reason));
  assert.ok(r.manufacturer.relatedCount > 5);

  const bad = analyzeIntelligence('xyz', db);
  assert.equal(bad.ok, false);

  const local = analyzeIntelligence('DA:A1:19:4C:7E:02', db);
  assert.equal(local.security.find((c) => c.id === 'randomized').severity, 'info');
  assert.equal(local.security.find((c) => c.id === 'spoofing').severity, 'ok');
  assert.equal(local.network.sourceId, 'none');

  const unknown = analyzeIntelligence('00:00:00:00:00:01', db);
  assert.ok(unknown.security.find((c) => c.id === 'oui'));
});

test('PDF strukturu düzgündür (xref ofsetləri)', () => {
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const pdf = assemblePdf([{ jpeg: fakeJpeg, width: 10, height: 10 }, { jpeg: fakeJpeg, width: 10, height: 10 }], { title: 'Test' });
  const text = Buffer.from(pdf).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.ok(text.trimEnd().endsWith('%%EOF'));
  const start = Number(text.match(/startxref\n(\d+)/)[1]);
  assert.ok(text.slice(start).startsWith('xref'));
  const entries = [...text.slice(start).matchAll(/(\d{10}) 00000 n /g)].map((m) => Number(m[1]));
  assert.equal(entries.length, 3 + 2 * 3);
  entries.forEach((off, i) => assert.ok(text.slice(off).startsWith(`${i + 1} 0 obj`), `obyekt ${i + 1}`));
  assert.match(text, /\/Count 2/);
});

test('CSV: injection qoruması və qaçışlar', () => {
  const csv = toCsv([['a', '=SUM(1)'], ['x,y', 'q"q']]);
  assert.ok(csv.includes("'=SUM(1)"));
  assert.ok(csv.includes('"x,y"'));
  assert.ok(csv.includes('"q""q"'));
});
