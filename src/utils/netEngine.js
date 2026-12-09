// Şəbəkə simulyasiya mühərriki (tam virtual, real şəbəkəyə toxunmur).
// Switch MAC öyrənməsi, flood/forward/filter, ARP, sadə router və port security.
// Bütün nəticələr SİMULYASİYA məlumatıdır.
import { generateMac } from './macUtils.js';

export const BROADCAST = 'FFFFFFFFFFFF';
export const fmtMac = (hex) => String(hex).match(/../g).join(':');
const isMulticast = (mac) => (parseInt(mac.slice(0, 2), 16) & 1) === 1;

// ───────────── IP köməkçiləri ─────────────
export function isValidIp(ip) {
  const p = String(ip).trim().split('.');
  return p.length === 4 && p.every((x) => /^\d{1,3}$/.test(x) && Number(x) <= 255);
}
const ipToInt = (ip) => ip.split('.').reduce((a, x) => ((a << 8) | Number(x)) >>> 0, 0) >>> 0;
export function sameSubnet(a, b, prefix) {
  if (!isValidIp(a) || !isValidIp(b)) return false;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return ((ipToInt(a) & mask) >>> 0) === ((ipToInt(b) & mask) >>> 0);
}

// ───────────── Topologiya ─────────────
let idCounter = 0;
const uid = (p) => `${p}${Date.now().toString(36)}${(idCounter++).toString(36)}`;

export function defaultTopology() {
  return {
    devices: [
      { id: 'sw1', type: 'switch', name: 'Switch', x: 400, y: 210, interfaces: [] },
      { id: 'pc1', type: 'pc', name: 'PC1', x: 130, y: 90, gateway: '', interfaces: [{ name: 'eth0', mac: '020000AA0001', ip: '192.168.1.11', prefix: 24 }] },
      { id: 'pc2', type: 'pc', name: 'PC2', x: 130, y: 330, gateway: '', interfaces: [{ name: 'eth0', mac: '020000AA0002', ip: '192.168.1.12', prefix: 24 }] },
      { id: 'pc3', type: 'pc', name: 'PC3', x: 670, y: 210, gateway: '', interfaces: [{ name: 'eth0', mac: '020000AA0003', ip: '192.168.1.13', prefix: 24 }] },
    ],
    links: [
      { id: 'l1', a: { dev: 'pc1', iface: 'eth0' }, b: { dev: 'sw1', iface: 'Fa0/1' } },
      { id: 'l2', a: { dev: 'pc2', iface: 'eth0' }, b: { dev: 'sw1', iface: 'Fa0/2' } },
      { id: 'l3', a: { dev: 'pc3', iface: 'eth0' }, b: { dev: 'sw1', iface: 'Fa0/3' } },
    ],
  };
}

export const newState = () => ({ macTables: {}, arp: {}, portSecurity: {} });

const allInterfaces = (topo) => topo.devices.flatMap((d) => d.interfaces.map((i) => ({ dev: d, ifc: i })));
const usedIfaces = (topo, devId) => new Set(topo.links.flatMap((l) => [l.a, l.b]).filter((e) => e.dev === devId).map((e) => e.iface));

export function switchPorts(topo, swId) {
  return [...usedIfaces(topo, swId)].sort((a, b) => Number(a.split('/')[1]) - Number(b.split('/')[1]));
}

function nextPortName(topo, swId) {
  const used = usedIfaces(topo, swId);
  let n = 1;
  while (used.has(`Fa0/${n}`)) n++;
  return `Fa0/${n}`;
}

function freshMac(topo) {
  const taken = new Set(allInterfaces(topo).map((x) => x.ifc.mac));
  let mac;
  do mac = generateMac({ cast: 'unicast', administration: 'local' });
  while (taken.has(mac));
  return mac;
}

function freshIp(topo, base, start) {
  const taken = new Set(allInterfaces(topo).map((x) => x.ifc.ip));
  let n = start;
  while (taken.has(`${base}.${n}`) && n < 254) n++;
  return `${base}.${n}`;
}

export function createDevice(topo, type, x = 200, y = 200) {
  const count = topo.devices.filter((d) => d.type === type).length + 1;
  const id = uid(type);
  if (type === 'switch') return { id, type, name: `SW${count}`, x, y, interfaces: [] };
  if (type === 'router') {
    return {
      id,
      type,
      name: `R${count}`,
      x,
      y,
      interfaces: [
        { name: 'eth0', mac: freshMac(topo), ip: freshIp(topo, '192.168.1', 1), prefix: 24 },
        { name: 'eth1', mac: freshMac({ devices: [...topo.devices], links: [] }), ip: freshIp(topo, '192.168.2', 1), prefix: 24 },
      ],
    };
  }
  return { id, type: 'pc', name: `PC${count}`, x, y, gateway: '', interfaces: [{ name: 'eth0', mac: freshMac(topo), ip: freshIp(topo, '192.168.1', 10), prefix: 24 }] };
}

function freeInterface(topo, dev) {
  if (dev.type === 'switch') return nextPortName(topo, dev.id);
  const used = usedIfaces(topo, dev.id);
  return dev.interfaces.find((i) => !used.has(i.name))?.name || null;
}

export function connectDevices(topo, aId, bId) {
  if (aId === bId) return { error: 'Cihaz özü ilə birləşdirilə bilməz.' };
  const a = topo.devices.find((d) => d.id === aId);
  const b = topo.devices.find((d) => d.id === bId);
  if (!a || !b) return { error: 'Cihaz tapılmadı.' };
  if (topo.links.some((l) => (l.a.dev === aId && l.b.dev === bId) || (l.a.dev === bId && l.b.dev === aId))) return { error: `${a.name} və ${b.name} artıq birləşib.` };
  const ia = freeInterface(topo, a);
  if (!ia) return { error: `${a.name} cihazında boş interfeys yoxdur.` };
  const ib = freeInterface(topo, b);
  if (!ib) return { error: `${b.name} cihazında boş interfeys yoxdur.` };
  return { topo: { ...topo, links: [...topo.links, { id: uid('l'), a: { dev: aId, iface: ia }, b: { dev: bId, iface: ib } }] }, link: `${a.name}:${ia} ↔ ${b.name}:${ib}` };
}

export const removeDevice = (topo, id) => ({ devices: topo.devices.filter((d) => d.id !== id), links: topo.links.filter((l) => l.a.dev !== id && l.b.dev !== id) });
export const removeLink = (topo, id) => ({ ...topo, links: topo.links.filter((l) => l.id !== id) });

export function validateTopology(topo) {
  const out = [];
  const ifs = allInterfaces(topo);
  const macs = new Map();
  const ips = new Map();
  ifs.forEach(({ dev, ifc }) => {
    if (!/^[0-9A-F]{12}$/.test(ifc.mac)) out.push({ severity: 'error', text: `${dev.name}/${ifc.name}: MAC ünvanı düzgün deyil.` });
    if (!isValidIp(ifc.ip)) out.push({ severity: 'error', text: `${dev.name}/${ifc.name}: IP ünvanı düzgün deyil.` });
    if (!(ifc.prefix >= 0 && ifc.prefix <= 32)) out.push({ severity: 'error', text: `${dev.name}/${ifc.name}: prefiks 0–32 aralığında olmalıdır.` });
    macs.set(ifc.mac, [...(macs.get(ifc.mac) || []), `${dev.name}/${ifc.name}`]);
    ips.set(ifc.ip, [...(ips.get(ifc.ip) || []), `${dev.name}/${ifc.name}`]);
  });
  macs.forEach((l, m) => l.length > 1 && out.push({ severity: 'warn', text: `Təkrarlanan MAC ${fmtMac(m)}: ${l.join(', ')}. Eyni L2 şəbəkədə bu, ünvan konfliktinə səbəb olur.` }));
  ips.forEach((l, ip) => l.length > 1 && out.push({ severity: 'warn', text: `Təkrarlanan IP ${ip}: ${l.join(', ')}.` }));
  topo.devices.forEach((d) => {
    if (!usedIfaces(topo, d.id).size) out.push({ severity: 'info', text: `${d.name} heç bir cihaza qoşulmayıb.` });
    if (d.type === 'pc' && d.gateway && !isValidIp(d.gateway)) out.push({ severity: 'error', text: `${d.name}: gateway ünvanı düzgün deyil.` });
  });
  if (topo.devices.length === 0) out.push({ severity: 'error', text: 'Şəbəkədə cihaz yoxdur.' });
  return out;
}

// ───────────── Simulyasiya konteksti ─────────────
const dev = (ctx, id) => ctx.topo.devices.find((d) => d.id === id);

function peerOf(ctx, devId, ifName) {
  for (const l of ctx.topo.links) {
    if (l.a.dev === devId && l.a.iface === ifName) return l.b;
    if (l.b.dev === devId && l.b.iface === ifName) return l.a;
  }
  return null;
}

const snapshot = (ctx) => structuredClone({ macTables: ctx.state.macTables, arp: ctx.state.arp });

function step(ctx, s) {
  ctx.steps.push({ ...s, snap: snapshot(ctx) });
}

const describe = (f) => `${f.label} · ${fmtMac(f.src)} → ${f.dst === BROADCAST ? 'FF:FF:FF:FF:FF:FF (broadcast)' : fmtMac(f.dst)}`;

function setArp(ctx, devId, ip, mac) {
  ctx.state.arp[devId] = { ...(ctx.state.arp[devId] || {}), [ip]: mac };
}

function l2Send(ctx, devId, ifName, frame) {
  const from = dev(ctx, devId);
  const p = peerOf(ctx, devId, ifName);
  if (!p) {
    step(ctx, { type: 'drop', from: devId, text: `${from.name}/${ifName}: kabel qoşulmayıb, frame göndərilə bilmir.` });
    return;
  }
  const to = dev(ctx, p.dev);
  step(ctx, { type: 'transit', from: devId, to: p.dev, kind: frame.kind, frame: describe(frame), text: `${from.name} → ${to.name}: ${describe(frame)}` });
  receive(ctx, p.dev, p.iface, frame);
}

function receiveSwitch(ctx, sw, inPort, frame) {
  const key = `${sw.id}|${frame.id}`;
  if (ctx.visited.has(key)) {
    step(ctx, { type: 'drop', from: sw.id, text: `${sw.name}: bu frame artıq işlənib, dövr (loop) aşkarlandı və atıldı. Real şəbəkədə STP bunun qarşısını alır.` });
    return;
  }
  ctx.visited.add(key);
  const table = (ctx.state.macTables[sw.id] ||= []);

  // 1. Öyrənmə (source MAC)
  if (!isMulticast(frame.src)) {
    const existing = table.find((e) => e.mac === frame.src);
    if (!existing) {
      table.push({ mac: frame.src, port: inPort, vlan: 1 });
      step(ctx, { type: 'learn', from: sw.id, mac: frame.src, port: inPort, text: `${sw.name} öyrənir: source MAC ${fmtMac(frame.src)} ${inPort} portundadır → MAC Address Table-a yeni qeyd əlavə olundu.` });
    } else if (existing.port !== inPort) {
      if (ctx.state.portSecurity[sw.id]) {
        step(ctx, { type: 'violation', from: sw.id, mac: frame.src, port: inPort, text: `PORT SECURITY: ${fmtMac(frame.src)} ünvanı ${existing.port} portunda qeydə alınıb, indi ${inPort} portunda görünür. Qaydanı pozan frame atıldı, cədvəl dəyişmədi.` });
        return;
      }
      const prev = existing.port;
      existing.port = inPort;
      step(ctx, { type: 'learn', moved: true, from: sw.id, mac: frame.src, port: inPort, prev, text: `${sw.name}: ${fmtMac(frame.src)} əvvəl ${prev} portunda idi, indi ${inPort} portunda göründü → qeyd köçürüldü (MAC move). Bu, cihazın başqa porta keçməsi və ya MAC təkrarı/spoofing ola bilər.` });
    } else {
      step(ctx, { type: 'info', from: sw.id, text: `${sw.name}: ${fmtMac(frame.src)} artıq ${inPort} portunda məlumdur (qeyd yenilənir).` });
    }
  }

  // 2. Qərar (destination MAC)
  const outs = switchPorts(ctx.topo, sw.id).filter((p) => p !== inPort);
  if (frame.dst === BROADCAST || isMulticast(frame.dst)) {
    step(ctx, { type: 'flood', from: sw.id, text: `${sw.name}: hədəf ${frame.dst === BROADCAST ? 'broadcast' : 'multicast'} olduğu üçün frame ${inPort} istisna olmaqla bütün portlara yayılır (flood).` });
    outs.forEach((p) => l2Send(ctx, sw.id, p, frame));
    return;
  }
  const entry = table.find((e) => e.mac === frame.dst);
  if (!entry) {
    step(ctx, { type: 'flood', from: sw.id, text: `${sw.name}: hədəf MAC ${fmtMac(frame.dst)} cədvəldə yoxdur (unknown unicast) → bütün digər portlara yayılır (flood).` });
    outs.forEach((p) => l2Send(ctx, sw.id, p, frame));
  } else if (entry.port === inPort) {
    step(ctx, { type: 'filter', from: sw.id, text: `${sw.name}: hədəf MAC ${fmtMac(frame.dst)} frame-in gəldiyi ${inPort} portundadır → frame filtr edilir (göndərilmir).` });
  } else {
    step(ctx, { type: 'forward', from: sw.id, text: `${sw.name}: hədəf MAC ${fmtMac(frame.dst)} cədvəldə ${entry.port} portunda tapıldı → frame yalnız bu porta göndərilir (unicast forward).` });
    l2Send(ctx, sw.id, entry.port, frame);
  }
}

function resolveArp(ctx, d, ifc, targetIp) {
  const cached = ctx.state.arp[d.id]?.[targetIp];
  if (cached) {
    step(ctx, { type: 'info', from: d.id, text: `${d.name}: ${targetIp} üçün MAC ARP cache-də var (${fmtMac(cached)}), ARP sorğusu lazım deyil.` });
    return cached;
  }
  step(ctx, { type: 'arp', from: d.id, text: `${d.name}: ${targetIp} ünvanının MAC-ı naməlumdur → ARP Request (broadcast) göndərilir.` });
  l2Send(ctx, d.id, ifc.name, {
    id: `f${++ctx.seq}`,
    kind: 'ARP-REQ',
    label: `ARP Request: ${targetIp} kimdir?`,
    src: ifc.mac,
    dst: BROADCAST,
    arp: { oper: 1, sha: ifc.mac, spa: ifc.ip, tha: '000000000000', tpa: targetIp },
  });
  return ctx.state.arp[d.id]?.[targetIp] || null;
}

function routeFrame(ctx, router, inIfc, frame) {
  const ip = frame.ip;
  const ttl = ip.ttl - 1;
  if (ttl <= 0) {
    step(ctx, { type: 'drop', from: router.id, text: `${router.name}: TTL bitdi (0), paket atılır.` });
    return;
  }
  const out = router.interfaces.find((i) => i.name !== inIfc.name && sameSubnet(i.ip, ip.dst, i.prefix)) || router.interfaces.find((i) => sameSubnet(i.ip, ip.dst, i.prefix));
  if (!out) {
    step(ctx, { type: 'drop', from: router.id, text: `${router.name}: ${ip.dst} üçün marşrut yoxdur (router yalnız birbaşa qoşulmuş şəbəkələri tanıyır) → paket atılır.` });
    return;
  }
  step(ctx, { type: 'route', from: router.id, text: `${router.name}: marşrutlaşdırma: ${ip.dst} → ${out.name} (${out.ip}/${out.prefix}). L2 başlıq yenidən yazılır: yeni source MAC ${fmtMac(out.mac)}; IP ünvanlar eyni qalır, TTL ${ip.ttl} → ${ttl}.` });
  const mac = resolveArp(ctx, router, out, ip.dst);
  if (!mac) {
    step(ctx, { type: 'drop', from: router.id, text: `${router.name}: ${ip.dst} üçün ARP cavabı gəlmədi → paket atılır.` });
    return;
  }
  l2Send(ctx, router.id, out.name, { ...frame, id: `f${++ctx.seq}`, src: out.mac, dst: mac, ip: { ...ip, ttl } });
}

function receiveHost(ctx, d, inIface, frame) {
  const ifc = d.interfaces.find((i) => i.name === inIface);
  if (!ifc) return;
  const forMe = frame.dst === ifc.mac;
  const bc = frame.dst === BROADCAST || isMulticast(frame.dst);
  if (!forMe && !bc) {
    step(ctx, { type: 'ignore', from: d.id, text: `${d.name}: hədəf MAC ${fmtMac(frame.dst)} mənim MAC-ım (${fmtMac(ifc.mac)}) deyil → şəbəkə kartı frame-i atır.` });
    return;
  }
  if (frame.kind === 'ARP-REQ') {
    if (frame.arp.tpa === ifc.ip) {
      setArp(ctx, d.id, frame.arp.spa, frame.arp.sha);
      step(ctx, { type: 'arp', from: d.id, text: `${d.name}: ARP sorğusu mənim IP-mə (${ifc.ip}) aiddir. Göndərənin ${frame.arp.spa} ↔ ${fmtMac(frame.arp.sha)} əlaqəsi ARP cache-ə yazıldı. ARP Reply (unicast) göndərilir.` });
      l2Send(ctx, d.id, ifc.name, {
        id: `f${++ctx.seq}`,
        kind: 'ARP-REP',
        label: `ARP Reply: ${ifc.ip} burada`,
        src: ifc.mac,
        dst: frame.arp.sha,
        arp: { oper: 2, sha: ifc.mac, spa: ifc.ip, tha: frame.arp.sha, tpa: frame.arp.spa },
      });
    } else {
      step(ctx, { type: 'ignore', from: d.id, text: `${d.name}: ARP sorğusu ${frame.arp.tpa} üçündür, mənim IP-m ${ifc.ip} deyil → cavab verilmir.` });
    }
  } else if (frame.kind === 'ARP-REP') {
    setArp(ctx, d.id, frame.arp.spa, frame.arp.sha);
    step(ctx, { type: 'arp', from: d.id, text: `${d.name}: ARP Reply alındı → ${frame.arp.spa} ↔ ${fmtMac(frame.arp.sha)} ARP cache-ə yazıldı.` });
  } else if (frame.kind === 'IPV4') {
    if (d.type === 'router' && frame.ip.dst !== ifc.ip) routeFrame(ctx, d, ifc, frame);
    else if (frame.ip.dst === ifc.ip) {
      ctx.deliveries.push({ dev: d.id, frameLabel: frame.label });
      step(ctx, { type: 'deliver', from: d.id, text: `${d.name}: paket çatdırıldı (${frame.label}, ${frame.ip.src} → ${frame.ip.dst}, TTL ${frame.ip.ttl}).` });
    } else step(ctx, { type: 'ignore', from: d.id, text: `${d.name}: paket mənə aid deyil (${frame.ip.dst}), atılır.` });
  } else if (frame.kind === 'BCAST') {
    ctx.deliveries.push({ dev: d.id, frameLabel: frame.label });
    step(ctx, { type: 'deliver', from: d.id, text: `${d.name}: broadcast frame qəbul edildi və işləndi.` });
  }
}

function receive(ctx, devId, iface, frame) {
  const d = dev(ctx, devId);
  if (d.type === 'switch') receiveSwitch(ctx, d, iface, frame);
  else receiveHost(ctx, d, iface, frame);
}

function sendIp(ctx, srcDev, dstDev, label) {
  const s = srcDev.interfaces[0];
  const t = dstDev.interfaces[0];
  const nextHop = sameSubnet(s.ip, t.ip, s.prefix) ? t.ip : srcDev.gateway || null;
  if (!nextHop) {
    step(ctx, { type: 'drop', from: srcDev.id, text: `${srcDev.name}: ${t.ip} başqa şəbəkədədir, lakin default gateway təyin olunmayıb → paket göndərilə bilmir.` });
    return false;
  }
  if (nextHop !== t.ip) step(ctx, { type: 'info', from: srcDev.id, text: `${srcDev.name}: ${t.ip} başqa şəbəkədədir → paket default gateway-ə (${nextHop}) göndərilir. Hədəf MAC gateway-in MAC-ı olacaq.` });
  const mac = resolveArp(ctx, srcDev, s, nextHop);
  if (!mac) {
    step(ctx, { type: 'drop', from: srcDev.id, text: `${srcDev.name}: ${nextHop} üçün ARP cavabı gəlmədi (cihaz yoxdur, əlçatmazdır və ya şəbəkə qırıqdır).` });
    return false;
  }
  const before = ctx.deliveries.length;
  l2Send(ctx, srcDev.id, s.name, { id: `f${++ctx.seq}`, kind: 'IPV4', label, src: s.mac, dst: mac, ip: { src: s.ip, dst: t.ip, ttl: 64, proto: label.includes('ICMP') ? 'ICMP' : 'DATA' } });
  return ctx.deliveries.slice(before).some((x) => x.dev === dstDev.id);
}

/**
 * Trafik simulyasiyası.
 * mode: 'data' (tək istiqamət), 'ping' (sorğu + cavab), 'broadcast'
 * Qaytarır: { ok, steps, state, summary }
 */
export function runTraffic(topo, state, { mode, src, dst }) {
  const ctx = { topo, state: structuredClone(state), steps: [], visited: new Set(), seq: 0, deliveries: [] };
  const s = dev(ctx, src);
  if (!s || s.type === 'switch') return { ok: false, steps: [], state, summary: 'Göndərən cihaz seçilməyib.' };
  if (!s.interfaces[0]) return { ok: false, steps: [], state, summary: 'Göndərənin interfeysi yoxdur.' };
  let ok = false;
  let summary = '';

  if (mode === 'broadcast') {
    const ifc = s.interfaces[0];
    step(ctx, { type: 'info', from: s.id, text: `${s.name}: broadcast frame hazırlanır (hədəf MAC FF:FF:FF:FF:FF:FF).` });
    l2Send(ctx, s.id, ifc.name, { id: `f${++ctx.seq}`, kind: 'BCAST', label: 'Broadcast frame', src: ifc.mac, dst: BROADCAST });
    ok = ctx.deliveries.length > 0;
    summary = ok ? `Broadcast ${ctx.deliveries.length} cihaza çatdı.` : 'Broadcast heç bir cihaza çatmadı.';
  } else {
    const t = dev(ctx, dst);
    if (!t || t.type === 'switch') return { ok: false, steps: [], state, summary: 'Qəbul edən cihaz seçilməyib.' };
    if (t.id === s.id) return { ok: false, steps: [], state, summary: 'Göndərən və qəbul edən eyni cihaz ola bilməz.' };
    if (mode === 'arp') {
      const ifc = s.interfaces[0];
      const hop = sameSubnet(ifc.ip, t.interfaces[0].ip, ifc.prefix) ? t.interfaces[0].ip : s.gateway || null;
      if (!hop) {
        step(ctx, { type: 'drop', from: s.id, text: `${s.name}: ${t.interfaces[0].ip} başqa şəbəkədədir və gateway yoxdur, ARP sorğusu göndərilmir.` });
      } else {
        const mac = resolveArp(ctx, s, ifc, hop);
        ok = !!mac;
        if (!mac) step(ctx, { type: 'drop', from: s.id, text: `${s.name}: ${hop} üçün ARP cavabı alınmadı.` });
      }
      summary = ok ? `ARP həll olundu: ${s.name} indi ${t.name} ünvanının MAC-ını bilir.` : 'ARP həll olunmadı.';
    } else if (mode === 'data') {
      ok = sendIp(ctx, s, t, 'Məlumat (IPv4)');
      summary = ok ? `${s.name} → ${t.name}: məlumat çatdırıldı.` : `${s.name} → ${t.name}: məlumat çatdırıla bilmədi.`;
    } else {
      const reqOk = sendIp(ctx, s, t, 'ICMP Echo Request');
      let repOk = false;
      if (reqOk) {
        ctx.visited.clear();
        repOk = sendIp(ctx, t, s, 'ICMP Echo Reply');
      }
      ok = reqOk && repOk;
      summary = ok ? `Ping uğurlu: ${s.name} ↔ ${t.name}.` : `Ping uğursuz: ${s.name} → ${t.name}${reqOk ? ' (cavab qayıtmadı)' : ''}.`;
    }
  }
  return { ok, steps: ctx.steps, state: ctx.state, summary };
}

/** Cihazın MAC ünvanını virtual olaraq dəyişir (yalnız simulyasiyada). */
export function setInterfaceMac(topo, devId, ifName, mac) {
  return { ...topo, devices: topo.devices.map((d) => (d.id === devId ? { ...d, interfaces: d.interfaces.map((i) => (i.name === ifName ? { ...i, mac } : i)) } : d)) };
}

/** Hadisələri Timeline üçün çevirir. */
export function stepsToEvents(steps, source) {
  const kindOf = { transit: 'frame', learn: 'mac-learn', violation: 'security', arp: 'arp', flood: 'switch', forward: 'switch', filter: 'switch', route: 'route', deliver: 'frame', drop: 'drop', ignore: 'info', info: 'info' };
  return steps.map((s) => ({ source, kind: s.moved ? 'mac-move' : kindOf[s.type] || 'info', text: s.text }));
}

/** Kənardan gələn (JSON/localStorage) topologiyanı yoxlayır və təmizləyir. */
export function sanitizeTopology(obj) {
  try {
    if (!obj || !Array.isArray(obj.devices) || !Array.isArray(obj.links)) return { error: 'Fayl topologiya formatında deyil (devices və links massivləri yoxdur).' };
    if (obj.devices.length > 40) return { error: 'Cihaz sayı 40-dan çox ola bilməz.' };
    const ids = new Set();
    const devices = [];
    for (const d of obj.devices) {
      if (!d || typeof d.id !== 'string' || !['pc', 'switch', 'router'].includes(d.type)) return { error: 'Cihaz qeydi düzgün deyil (id və ya tip).' };
      if (ids.has(d.id)) return { error: `Təkrarlanan cihaz id-si: ${d.id}.` };
      ids.add(d.id);
      const x = Number(d.x);
      const y = Number(d.y);
      const ifs = (Array.isArray(d.interfaces) ? d.interfaces : []).slice(0, 8).map((i) => ({
        name: String(i.name || 'eth0').slice(0, 12),
        mac: String(i.mac || '').replace(/[^0-9a-f]/gi, '').toUpperCase(),
        ip: String(i.ip || '').trim(),
        prefix: Number.isInteger(Number(i.prefix)) ? Number(i.prefix) : 24,
      }));
      if (d.type !== 'switch' && !ifs.length) return { error: `${d.name || d.id}: interfeys yoxdur.` };
      devices.push({ id: d.id, type: d.type, name: String(d.name || d.id).slice(0, 16), x: Number.isFinite(x) ? Math.max(40, Math.min(760, x)) : 100, y: Number.isFinite(y) ? Math.max(40, Math.min(390, y)) : 100, gateway: d.type === 'pc' ? String(d.gateway || '').trim() : undefined, interfaces: d.type === 'switch' ? [] : ifs });
    }
    const links = [];
    for (const l of obj.links) {
      if (!l?.a || !l?.b || !ids.has(l.a.dev) || !ids.has(l.b.dev)) return { error: 'Link mövcud olmayan cihaza istinad edir.' };
      links.push({ id: String(l.id || uid('l')), a: { dev: l.a.dev, iface: String(l.a.iface) }, b: { dev: l.b.dev, iface: String(l.b.iface) } });
    }
    return { topo: { devices, links } };
  } catch {
    return { error: 'Topologiya oxuna bilmədi.' };
  }
}
