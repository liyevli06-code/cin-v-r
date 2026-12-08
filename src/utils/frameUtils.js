// Ethernet frame, ARP, IPv4, ICMP təhlili və qurulması (kitabxanasız).
// Bütün funksiyalar bayt massivləri (number[] / Uint8Array) ilə işləyir.

const hex2 = (n) => n.toString(16).padStart(2, '0').toUpperCase();
export const bytesToHex = (bytes, sep = ' ') => Array.from(bytes, hex2).join(sep);
export const bytesToMac = (b) => bytesToHex(Array.from(b).slice(0, 6), ':');
export const macToBytes = (hex12) => hex12.replace(/[^0-9A-Fa-f]/g, '').match(/../g).map((x) => parseInt(x, 16));
export const ipToBytes = (ip) => ip.split('.').map(Number);
export const bytesToIp = (b) => Array.from(b).slice(0, 4).join('.');
const u16 = (b, i) => (b[i] << 8) | b[i + 1];
const u32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const w16 = (n) => [(n >> 8) & 0xff, n & 0xff];

export const ETHERTYPES = {
  0x0800: 'IPv4',
  0x0806: 'ARP',
  0x86dd: 'IPv6',
  0x8100: '802.1Q VLAN',
  0x88a8: '802.1ad (QinQ)',
  0x8808: 'Ethernet Flow Control',
  0x8809: 'Slow Protocols (LACP/OAM)',
  0x8847: 'MPLS unicast',
  0x8863: 'PPPoE Discovery',
  0x8864: 'PPPoE Session',
  0x88cc: 'LLDP',
  0x88e5: 'MACsec',
};

export const IP_PROTOCOLS = { 1: 'ICMP', 2: 'IGMP', 6: 'TCP', 17: 'UDP', 41: 'IPv6 encapsulation', 47: 'GRE', 50: 'ESP', 58: 'ICMPv6', 89: 'OSPF', 112: 'VRRP' };

/** CRC-32 (IEEE 802.3). Test vektoru: "123456789" → 0xCBF43926 */
export function crc32(bytes) {
  let crc = 0xffffffff;
  for (const b of bytes) {
    crc ^= b;
    for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Ethernet FCS bayt sırası: CRC-32-nin ən az əhəmiyyətli baytı birinci ötürülür (little-endian). */
export const fcsBytes = (crc) => [crc & 0xff, (crc >>> 8) & 0xff, (crc >>> 16) & 0xff, (crc >>> 24) & 0xff];

function onesComplementSum(bytes) {
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 2) sum += (bytes[i] << 8) | (bytes[i + 1] ?? 0);
  while (sum >>> 16) sum = (sum & 0xffff) + (sum >>> 16);
  return sum & 0xffff;
}
export const internetChecksum = (bytes) => ~onesComplementSum(bytes) & 0xffff;

/** HEX mətnini bayt massivinə çevirir. Boşluq, «:», «-», «,» və «0x» ayırıcıları qəbul olunur. */
export function parseHexInput(text) {
  const result = { bytes: [], errors: [], warnings: [] };
  let cleaned = String(text ?? '').replace(/0x/gi, '').replace(/[\s:,\-]/g, '');
  if (!cleaned) {
    result.errors.push('HEX məlumat daxil edilməyib.');
    return result;
  }
  const bad = [...new Set(cleaned.split('').filter((c) => !/[0-9A-Fa-f]/.test(c)))];
  if (bad.length) {
    result.errors.push(`Hexadecimal olmayan simvol(lar): ${bad.map((c) => `«${c}»`).join(', ')}. Yalnız 0-9 və A-F icazəlidir.`);
    return result;
  }
  if (cleaned.length % 2) {
    result.errors.push(`HEX simvolların sayı təkdir (${cleaned.length}). Hər bayt 2 simvoldan ibarət olmalıdır.`);
    cleaned = cleaned.slice(0, -1);
    result.warnings.push('Son yarımçıq simvol nəzərə alınmadı.');
  }
  result.bytes = cleaned.match(/../g).map((x) => parseInt(x, 16));
  return result;
}

// ───────────── ARP ─────────────
const ARP_OPS = { 1: 'ARP Request (sorğu)', 2: 'ARP Reply (cavab)', 3: 'RARP Request', 4: 'RARP Reply' };

export function parseArpPacket(p) {
  const out = { ok: false, issues: [], fields: null };
  if (p.length < 28) {
    out.issues.push(`ARP paketi (Ethernet/IPv4 üçün) 28 bayt olmalıdır, ${p.length} bayt var: paket natamamdır.`);
    return out;
  }
  const htype = u16(p, 0);
  const ptype = u16(p, 2);
  const hlen = p[4];
  const plen = p[5];
  const oper = u16(p, 6);
  if (htype !== 1) out.issues.push(`Hardware type ${htype} (Ethernet üçün 1 gözlənilir).`);
  if (ptype !== 0x0800) out.issues.push(`Protocol type 0x${ptype.toString(16).padStart(4, '0')} (IPv4 üçün 0x0800 gözlənilir).`);
  if (hlen !== 6) out.issues.push(`Hardware length ${hlen} (MAC üçün 6 gözlənilir).`);
  if (plen !== 4) out.issues.push(`Protocol length ${plen} (IPv4 üçün 4 gözlənilir).`);
  if (!ARP_OPS[oper]) out.issues.push(`Naməlum ARP əməliyyat kodu: ${oper}.`);
  const sha = bytesToMac(p.slice(8, 14));
  const spa = bytesToIp(p.slice(14, 18));
  const tha = bytesToMac(p.slice(18, 24));
  const tpa = bytesToIp(p.slice(24, 28));
  let kind = oper === 1 ? 'request' : oper === 2 ? 'reply' : 'other';
  const notes = [];
  if (spa === '0.0.0.0' && oper === 1) {
    kind = 'probe';
    notes.push('ARP Probe: göndərənin IP-si 0.0.0.0. Cihaz IP ünvanını istifadə etməzdən əvvəl konflikt yoxlayır (Address Conflict Detection).');
  } else if (spa === tpa) {
    kind = 'gratuitous';
    notes.push('Gratuitous ARP: Sender IP = Target IP. Cihaz öz IP↔MAC əlaqəsini elan edir və ya digər cihazların ARP cache-ini yeniləyir (failover və IP konflikt aşkarlanmasında istifadə olunur).');
  }
  if (oper === 1 && tha !== '00:00:00:00:00:00' && kind === 'request') notes.push('Request-də Target MAC adətən 00:00:00:00:00:00 olur (naməlum olduğu üçün).');
  if (oper === 2 && tha === '00:00:00:00:00:00') out.issues.push('Reply-də Target MAC sıfırdır: cavab üçün gözlənilməzdir.');
  out.ok = true;
  out.fields = { htype, ptype, hlen, plen, oper, operName: ARP_OPS[oper] || 'Naməlum', sha, spa, tha, tpa, kind, notes, trailing: p.length - 28 };
  return out;
}

// ───────────── IPv4 / ICMP ─────────────
const ICMP_TYPES = { 0: 'Echo Reply', 3: 'Destination Unreachable', 5: 'Redirect', 8: 'Echo Request', 11: 'Time Exceeded' };

export function parseIPv4(p) {
  if (p.length < 20) return { ok: false, error: `IPv4 başlığı üçün ən azı 20 bayt lazımdır, ${p.length} bayt var.` };
  const version = p[0] >> 4;
  const ihl = (p[0] & 0x0f) * 4;
  if (version !== 4) return { ok: false, error: `IP versiyası ${version}: IPv4 deyil.` };
  if (ihl < 20) return { ok: false, error: `IHL qiyməti yanlışdır (${ihl} bayt).` };
  if (p.length < ihl) return { ok: false, error: 'IPv4 başlığı natamamdır (IHL məlumatdan böyükdür).' };
  const totalLength = u16(p, 2);
  const flagsByte = p[6];
  const proto = p[9];
  const header = p.slice(0, ihl);
  const checksumValid = onesComplementSum(header) === 0xffff;
  const info = {
    ok: true,
    version,
    ihl,
    tos: p[1],
    totalLength,
    id: u16(p, 4),
    df: !!(flagsByte & 0x40),
    mf: !!(flagsByte & 0x20),
    fragOffset: u16(p, 6) & 0x1fff,
    ttl: p[8],
    proto,
    protoName: IP_PROTOCOLS[proto] || 'Naməlum',
    checksum: u16(p, 10),
    checksumValid,
    src: bytesToIp(p.slice(12, 16)),
    dst: bytesToIp(p.slice(16, 20)),
    truncated: totalLength > p.length,
    issues: [],
  };
  if (!checksumValid) info.issues.push('IPv4 başlıq checksum-ı yanlışdır.');
  if (info.truncated) info.issues.push(`Total Length ${totalLength}, lakin yalnız ${p.length} bayt mövcuddur (paket kəsilmiş ola bilər).`);
  info.payload = p.slice(ihl, Math.min(totalLength || p.length, p.length));
  if (proto === 1 && info.payload.length >= 8) {
    const t = info.payload[0];
    info.icmp = { type: t, code: info.payload[1], typeName: ICMP_TYPES[t] || 'Naməlum', checksumValid: onesComplementSum(info.payload) === 0xffff };
    if (t === 0 || t === 8) Object.assign(info.icmp, { id: u16(info.payload, 4), seq: u16(info.payload, 6) });
  } else if ((proto === 6 || proto === 17) && info.payload.length >= 4) {
    info.ports = { src: u16(info.payload, 0), dst: u16(info.payload, 2) };
  }
  return info;
}

// ───────────── Ethernet ─────────────
export function parseEthernetFrame(bytes, { fcs = 'auto' } = {}) {
  const r = {
    ok: false,
    length: bytes.length,
    errors: [],
    warnings: [],
    notes: [],
    dest: null,
    src: null,
    vlan: null,
    typeField: null,
    etherType: null,
    lengthField: null,
    headerLen: 0,
    payload: [],
    fcs: { present: false },
    segments: [],
  };
  if (bytes.length < 14) {
    r.errors.push(`Frame natamamdır: Ethernet başlığı 14 bayt olmalıdır, yalnız ${bytes.length} bayt var.`);
    if (bytes.length >= 6) r.dest = bytesToMac(bytes.slice(0, 6));
    if (bytes.length >= 12) r.src = bytesToMac(bytes.slice(6, 12));
    return r;
  }
  r.dest = bytesToMac(bytes.slice(0, 6));
  r.src = bytesToMac(bytes.slice(6, 12));
  let typeField = u16(bytes, 12);
  let headerLen = 14;
  r.segments.push({ id: 'dest', label: 'Destination MAC', start: 0, end: 6 }, { id: 'src', label: 'Source MAC', start: 6, end: 12 });
  if (typeField === 0x8100 || typeField === 0x88a8) {
    if (bytes.length < 18) {
      r.errors.push('802.1Q VLAN teqi natamamdır (4 bayt lazımdır).');
      return r;
    }
    const tci = u16(bytes, 14);
    r.vlan = { tpid: typeField, pcp: tci >> 13, dei: (tci >> 12) & 1, vid: tci & 0x0fff };
    r.segments.push({ id: 'vlan', label: '802.1Q VLAN teqi', start: 12, end: 16 });
    typeField = u16(bytes, 16);
    headerLen = 18;
    r.segments.push({ id: 'type', label: 'EtherType', start: 16, end: 18 });
  } else {
    r.segments.push({ id: 'type', label: 'EtherType / Length', start: 12, end: 14 });
  }
  r.typeField = typeField;
  r.headerLen = headerLen;
  if (typeField >= 0x0600) r.etherType = { value: typeField, name: ETHERTYPES[typeField] || 'Naməlum protokol' };
  else if (typeField <= 1500) {
    r.lengthField = typeField;
    r.notes.push(`Bu sahə ${typeField} < 1536 olduğuna görə EtherType deyil, IEEE 802.3 Length sahəsidir (LLC/SNAP ilə).`);
  } else r.errors.push(`Type/Length sahəsi 0x${typeField.toString(16).toUpperCase()} (${typeField}): 1501–1535 aralığı Ethernet standartında istifadə olunmur, frame etibarsızdır.`);

  // FCS
  let body = bytes.slice(headerLen);
  if (body.length >= 4 && fcs !== 'no') {
    const tail = body.slice(-4);
    const calc = crc32(bytes.slice(0, bytes.length - 4));
    const got = ((tail[3] << 24) | (tail[2] << 16) | (tail[1] << 8) | tail[0]) >>> 0;
    const valid = calc === got;
    if (fcs === 'yes' || valid) {
      r.fcs = { present: true, value: got, calc, valid, bytes: tail };
      body = body.slice(0, -4);
      r.segments.push({ id: 'fcs', label: 'FCS (CRC-32)', start: bytes.length - 4, end: bytes.length });
      if (!valid) r.warnings.push(`FCS yanlışdır: frame-də 0x${got.toString(16).padStart(8, '0').toUpperCase()}, hesablanan 0x${calc.toString(16).padStart(8, '0').toUpperCase()}. Frame ötürülmə zamanı zədələnmiş ola bilər.`);
    }
  }
  if (fcs === 'yes' && !r.fcs.present) r.warnings.push('FCS mövcud deyil: frame çox qısadır.');
  r.payload = body;
  r.segments.push({ id: 'payload', label: 'Payload', start: headerLen, end: headerLen + body.length });
  const bodyLenForRules = body.length;

  // Qaydalar
  const srcFirst = bytes[6];
  if (srcFirst & 1) r.warnings.push('Source MAC multicast/broadcast (I/G=1) ünvandır. Standarta görə source ünvan unicast olmalıdır.');
  if (r.dest === 'FF:FF:FF:FF:FF:FF') r.notes.push('Destination broadcast ünvanıdır: frame şəbəkə seqmentindəki bütün cihazlara ünvanlanıb.');
  else if (bytes[0] & 1) r.notes.push('Destination multicast (I/G=1) ünvandır.');
  if (r.lengthField !== null && r.lengthField > bodyLenForRules) r.warnings.push(`Length sahəsi ${r.lengthField} bayt göstərir, lakin payload ${bodyLenForRules} baytdır.`);
  if (bodyLenForRules < 46 && !(r.lengthField !== null && r.lengthField < 46)) r.notes.push(`Payload ${bodyLenForRules} baytdır; Ethernet minimum 46 bayt tələb edir (qısa frame-lər padding ilə doldurulur, ona görə tutulan paketdə bu hissə görünməyə bilər).`);
  const maxPayload = r.vlan ? 1500 : 1500;
  if (bodyLenForRules > maxPayload) r.warnings.push(`Payload ${bodyLenForRules} bayt standart MTU (1500) həddini aşır. Jumbo frame və ya birləşdirilmiş (reassembled) paket ola bilər.`);

  // Daxili protokol
  if (r.etherType?.value === 0x0806) r.arp = parseArpPacket(body);
  if (r.etherType?.value === 0x0800) r.ipv4 = parseIPv4(body);
  r.ok = r.errors.length === 0;
  return r;
}

// ───────────── Qurucular ─────────────
export function buildArpPacket({ oper = 1, sha, spa, tha = '00:00:00:00:00:00', tpa }) {
  return [0, 1, 0x08, 0x00, 6, 4, ...w16(oper), ...macToBytes(sha), ...ipToBytes(spa), ...macToBytes(tha), ...ipToBytes(tpa)];
}

export function buildIPv4({ src, dst, proto, payload, ttl = 64, id = 0x1c46 }) {
  const total = 20 + payload.length;
  const header = [0x45, 0, ...w16(total), ...w16(id), 0x40, 0, ttl, proto, 0, 0, ...ipToBytes(src), ...ipToBytes(dst)];
  const ck = internetChecksum(header);
  header[10] = ck >> 8;
  header[11] = ck & 0xff;
  return [...header, ...payload];
}

export function buildIcmpEcho({ type = 8, id = 1, seq = 1, data = [] }) {
  const msg = [type, 0, 0, 0, ...w16(id), ...w16(seq), ...data];
  const ck = internetChecksum(msg);
  msg[2] = ck >> 8;
  msg[3] = ck & 0xff;
  return msg;
}

export function buildEthernetFrame({ dest, src, etherType, payload, vlan = null, pad = true, withFcs = false }) {
  const body = [...payload];
  if (pad) while (body.length < 46) body.push(0);
  const head = [...macToBytes(dest), ...macToBytes(src)];
  if (vlan) head.push(0x81, 0x00, ...w16(((vlan.pcp || 0) << 13) | (vlan.vid & 0x0fff)));
  head.push(...w16(etherType));
  const frame = [...head, ...body];
  return withFcs ? [...frame, ...fcsBytes(crc32(frame))] : frame;
}

/** Nümunə frame-lər: yalnız təhsil məqsədli, lokal təyin olunmuş (02:…) uydurma ünvanlarla. */
export const SAMPLE_FRAMES = [
  {
    id: 'arp-request',
    label: 'ARP Request (broadcast)',
    description: '192.168.1.10 cihazı 192.168.1.1-in MAC ünvanını soruşur.',
    build: (withFcs = false) =>
      buildEthernetFrame({ dest: 'FFFFFFFFFFFF', src: '02:11:22:33:44:55', etherType: 0x0806, withFcs, payload: buildArpPacket({ oper: 1, sha: '02:11:22:33:44:55', spa: '192.168.1.10', tpa: '192.168.1.1' }) }),
  },
  {
    id: 'arp-reply',
    label: 'ARP Reply (unicast)',
    description: 'Router (192.168.1.1) öz MAC ünvanını bildirir.',
    build: (withFcs = false) =>
      buildEthernetFrame({ dest: '02:11:22:33:44:55', src: '02:AA:BB:CC:DD:01', etherType: 0x0806, withFcs, payload: buildArpPacket({ oper: 2, sha: '02:AA:BB:CC:DD:01', spa: '192.168.1.1', tha: '02:11:22:33:44:55', tpa: '192.168.1.10' }) }),
  },
  {
    id: 'icmp-echo',
    label: 'ICMP Echo Request (ping)',
    description: 'IPv4 + ICMP: 192.168.1.10 → 192.168.1.1 ping sorğusu.',
    build: (withFcs = false) =>
      buildEthernetFrame({
        dest: '02:AA:BB:CC:DD:01',
        src: '02:11:22:33:44:55',
        etherType: 0x0800,
        withFcs,
        payload: buildIPv4({ src: '192.168.1.10', dst: '192.168.1.1', proto: 1, payload: buildIcmpEcho({ type: 8, id: 1, seq: 7, data: Array.from('abcdefghijklmnop', (c) => c.charCodeAt(0)) }) }),
      }),
  },
  {
    id: 'vlan-ip',
    label: '802.1Q VLAN teqli IPv4 frame',
    description: 'VLAN 20 teqi ilə UDP paketi (port 5353 → 5353).',
    build: (withFcs = false) =>
      buildEthernetFrame({
        dest: '01:00:5E:00:00:FB',
        src: '02:11:22:33:44:55',
        etherType: 0x0800,
        vlan: { vid: 20, pcp: 0 },
        withFcs,
        payload: buildIPv4({ src: '192.168.20.5', dst: '224.0.0.251', proto: 17, ttl: 255, payload: [0x14, 0xe9, 0x14, 0xe9, 0x00, 0x0c, 0x00, 0x00, 0x68, 0x69, 0x21, 0x21] }),
      }),
  },
];
