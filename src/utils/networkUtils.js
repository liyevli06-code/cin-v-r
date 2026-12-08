// Şəbəkə məlumatlarının (ARP cədvəli, switch MAC Address Table) təhlili.
// Bütün funksiyalar yalnız istifadəçinin təqdim etdiyi mətnlə işləyir.
// Brauzer real şəbəkə məlumatını özü əldə edə bilmir.

export const DATA_SOURCE = {
  none: { id: 'none', label: 'Şəbəkə məlumatı daxil edilməyib', kind: 'none' },
  user: { id: 'user', label: 'İstifadəçi tərəfindən təqdim olunmuş real məlumat', kind: 'real' },
  simulation: { id: 'simulation', label: 'SİMULYASİYA nümunəsi (real şəbəkə məlumatı deyil)', kind: 'simulation' },
};

export const SAMPLE_ARP = `Internet Address      Physical Address      Type
192.168.10.1          00-1B-44-11-3A-B7     dynamic
192.168.10.20         3C-5A-B4-12-34-56     dynamic
192.168.10.21         3C-5A-B4-12-34-56     dynamic
192.168.10.35         DA-A1-19-4C-7E-02     dynamic
192.168.10.40         00-1B-44-11-3A-B7     dynamic`;

export const SAMPLE_SWITCH = `Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  10    001b.4411.3ab7    DYNAMIC     Gi0/1
  10    3c5a.b412.3456    DYNAMIC     Gi0/5
  10    3c5a.b412.3456    DYNAMIC     Gi0/9
  10    daa1.194c.7e02    DYNAMIC     Fa0/12
  20    0050.5600.0a01    DYNAMIC     Gi0/3`;

const MAC_PATTERNS = [
  /(?:[0-9A-Fa-f]{1,2}[:-]){5}[0-9A-Fa-f]{1,2}/, // colon/hyphen (macOS-da baş sıfırlar düşə bilər)
  /(?:[0-9A-Fa-f]{4}[.-]){2}[0-9A-Fa-f]{4}/, // Cisco/Huawei
  /\b[0-9A-Fa-f]{12}\b/,
];

const IPV4_RE = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/;

export function isValidIPv4(value) {
  return new RegExp(`^${IPV4_RE.source}$`).test(String(value).trim());
}

/** Sətirdən MAC tapıb 12 simvollu böyük hex kimi qaytarır. */
export function extractMac(text) {
  for (const pattern of MAC_PATTERNS) {
    const m = String(text).match(pattern);
    if (!m) continue;
    const raw = m[0];
    if (/[:-]/.test(raw) && !/^[0-9A-Fa-f]{4}[.-]/.test(raw)) {
      const groups = raw.split(/[:-]/);
      if (groups.length === 6) return { hex: groups.map((g) => g.padStart(2, '0')).join('').toUpperCase(), raw };
    }
    const hex = raw.replace(/[^0-9A-Fa-f]/g, '').toUpperCase();
    if (hex.length === 12) return { hex, raw };
  }
  return null;
}

const INCOMPLETE_RE = /incomplete|failed|<incomplete>|\(incomplete\)/i;

/** ARP cədvəlini (Windows, Linux, macOS, Cisco formatları) təhlil edir. */
export function parseArpTable(text) {
  const entries = [];
  const skipped = [];
  String(text || '')
    .split(/\r?\n/)
    .forEach((line, i) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      const ip = trimmed.match(IPV4_RE);
      if (!ip) return; // başlıq və ya əlaqəsiz sətir
      if (INCOMPLETE_RE.test(trimmed)) {
        skipped.push({ line: i + 1, text: trimmed, reason: 'Natamam ARP qeydi (MAC öyrənilməyib).' });
        return;
      }
      const mac = extractMac(trimmed.replace(ip[0], ' '));
      if (!mac) {
        skipped.push({ line: i + 1, text: trimmed, reason: 'Sətirdə düzgün MAC ünvanı tapılmadı.' });
        return;
      }
      const type = /static/i.test(trimmed) ? 'static' : /dynamic/i.test(trimmed) ? 'dynamic' : null;
      entries.push({ line: i + 1, ip: ip[0], mac: mac.hex, type });
    });
  return { entries, skipped };
}

/** Switch MAC Address Table-ı (Cisco IOS və oxşar formatlar) təhlil edir. */
export function parseSwitchTable(text) {
  const entries = [];
  const skipped = [];
  String(text || '')
    .split(/\r?\n/)
    .forEach((line, i) => {
      const trimmed = line.trim();
      if (!trimmed || /^[-=\s]+$/.test(trimmed)) return;
      const mac = extractMac(trimmed);
      if (!mac) return; // başlıq sətri
      const before = trimmed.slice(0, trimmed.indexOf(mac.raw)).trim();
      const after = trimmed.slice(trimmed.indexOf(mac.raw) + mac.raw.length).trim();
      const vlan = (before.match(/\d+/) || [null])[0];
      const tokens = after.split(/\s+/).filter(Boolean);
      const port = tokens.length ? tokens[tokens.length - 1] : null;
      const typeToken = tokens.find((t) => /^(dynamic|static|secure|self|permanent|learned)$/i.test(t));
      if (!port || /^(dynamic|static|secure|self|permanent|learned)$/i.test(port)) {
        skipped.push({ line: i + 1, text: trimmed, reason: 'Port sahəsi tapılmadı.' });
        return;
      }
      entries.push({ line: i + 1, vlan, mac: mac.hex, type: typeToken ? typeToken.toLowerCase() : null, port });
    });
  return { entries, skipped };
}

const groupBy = (items, keyFn) => {
  const map = new Map();
  for (const item of items) {
    const k = keyFn(item);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(item);
  }
  return map;
};

/** Verilmiş ARP və switch cədvəllərində təkrarları və uyğunsuzluqları aşkarlayır. */
export function findNetworkAnomalies({ arp = [], table = [] }) {
  const anomalies = [];

  for (const [mac, rows] of groupBy(arp, (e) => e.mac)) {
    const ips = [...new Set(rows.map((r) => r.ip))];
    if (ips.length > 1) {
      anomalies.push({
        id: 'arp-mac-multi-ip',
        mac,
        severity: 'info',
        title: 'Bir MAC bir neçə IP ünvanla əlaqələndirilib',
        detail: `${mac} ünvanı ARP cədvəlində ${ips.join(', ')} IP-ləri ilə görünür.`,
        reason: 'Çox IP-li interfeys, virtual IP-lər, proxy ARP və ya router/gateway ola bilər. Bu özlüyündə təhlükə sübutu deyil.',
      });
    }
  }

  for (const [ip, rows] of groupBy(arp, (e) => e.ip)) {
    const macs = [...new Set(rows.map((r) => r.mac))];
    if (macs.length > 1) {
      anomalies.push({
        id: 'arp-ip-multi-mac',
        ip,
        severity: 'warn',
        title: 'Bir IP bir neçə MAC ilə əlaqələndirilib',
        detail: `${ip} ünvanı ARP cədvəlində ${macs.join(', ')} MAC-ları ilə görünür.`,
        reason: 'IP ünvan konflikti, cihazın dəyişdirilməsi və ya ARP cədvəlinin köhnəlmiş qeydləri ola bilər. Əlavə yoxlama olmadan bunu hücum kimi qəbul etmək olmaz.',
      });
    }
  }

  const seenArp = new Set();
  for (const e of arp) {
    const k = `${e.ip}|${e.mac}`;
    if (seenArp.has(k)) {
      anomalies.push({
        id: 'arp-duplicate-row',
        mac: e.mac,
        severity: 'info',
        title: 'Təkrarlanan ARP qeydi',
        detail: `${e.ip} ↔ ${e.mac} qeydi cədvəldə bir neçə dəfə təkrarlanır (sətir ${e.line}).`,
        reason: 'Eyni sətir təkrar yapışdırılmış ola bilər.',
      });
    }
    seenArp.add(k);
  }

  for (const [key, rows] of groupBy(table, (e) => `${e.vlan ?? '-'}|${e.mac}`)) {
    const ports = [...new Set(rows.map((r) => r.port))];
    if (ports.length > 1) {
      const [vlan, mac] = key.split('|');
      anomalies.push({
        id: 'switch-mac-multi-port',
        mac,
        severity: 'warn',
        title: 'Eyni MAC bir neçə switch portunda görünür',
        detail: `${mac} (VLAN ${vlan}) ${ports.join(', ')} portlarında qeyd olunub.`,
        reason: 'Normal switch cədvəlində bir VLAN-da bir MAC eyni anda bir portda olur. Cihazın köçürülməsi, şəbəkə loop-u (MAC flapping) və ya ünvan təkrarı səbəb ola bilər; spoofing sübutu deyil.',
      });
    }
  }
  return anomalies;
}

/** Konkret MAC ünvanın daxil edilmiş şəbəkə məlumatlarındakı izləri. */
export function correlateMac(hex, { arp = [], table = [] }) {
  const arpMatches = arp.filter((e) => e.mac === hex);
  const portMatches = table.filter((e) => e.mac === hex);
  const anomalies = findNetworkAnomalies({ arp, table }).filter((a) => a.mac === hex || (a.ip && arpMatches.some((m) => m.ip === a.ip)));
  return {
    arpMatches,
    portMatches,
    ips: [...new Set(arpMatches.map((m) => m.ip))],
    ports: [...new Set(portMatches.map((m) => `${m.port}${m.vlan ? ` (VLAN ${m.vlan})` : ''}`))],
    anomalies,
    inArpOnly: arpMatches.length > 0 && portMatches.length === 0 && table.length > 0,
    inSwitchOnly: portMatches.length > 0 && arpMatches.length === 0 && arp.length > 0,
  };
}

/** Bütün şəbəkə məlumatını bir obyektdə hazırlayır. */
export function buildNetworkContext({ arpText = '', switchText = '', source = 'none' }) {
  const arp = parseArpTable(arpText);
  const table = parseSwitchTable(switchText);
  const hasData = arp.entries.length > 0 || table.entries.length > 0;
  return {
    source: hasData ? source : 'none',
    arp: arp.entries,
    arpSkipped: arp.skipped,
    table: table.entries,
    tableSkipped: table.skipped,
    anomalies: findNetworkAnomalies({ arp: arp.entries, table: table.entries }),
  };
}
