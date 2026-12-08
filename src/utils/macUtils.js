// MAC (EUI-48) ünvanları ilə işləmək üçün təmiz funksiyalar.
// Bu fayl brauzerdən və Node.js-dən asılı deyil, buna görə test edilə bilir.

const HEX_RE = /^[0-9A-Fa-f]+$/;

export const MAC_FORMATS = {
  colon: { label: 'Colon (AA:BB:CC:DD:EE:FF)', separator: ':', group: 2 },
  hyphen: { label: 'Hyphen (AA-BB-CC-DD-EE-FF)', separator: '-', group: 2 },
  dot: { label: 'Dot / Cisco (AABB.CCDD.EEFF)', separator: '.', group: 4 },
  plain: { label: 'Ayırıcısız (AABBCCDDEEFF)', separator: '', group: 12 },
};

const pad = (value, length, radix) => value.toString(radix).padStart(length, '0');

/**
 * Daxil edilmiş mətni MAC ünvanı kimi təhlil edir.
 * Dəstəklənən formatlar: colon, hyphen, dot (Cisco) və ayırıcısız 12 hex.
 * Qaytarır: { valid, hex, format, formatLabel, issues[], warnings[] }
 */
export function parseMac(input) {
  const raw = String(input ?? '');
  const text = raw.trim();
  const result = {
    input: raw,
    valid: false,
    hex: null,
    format: null,
    formatLabel: null,
    issues: [],
    warnings: [],
  };

  if (!text) {
    result.issues.push({ code: 'empty', message: 'MAC ünvanı daxil edilməyib.' });
    return result;
  }

  if (raw !== text) {
    result.warnings.push({
      code: 'whitespace',
      message: 'Ünvanın əvvəlində və ya sonunda boşluq var idi, təhlil zamanı kənarlaşdırıldı.',
    });
  }

  const separatorsFound = [...new Set(text.match(/[^0-9A-Za-z]/g) || [])];
  const knownSeparators = separatorsFound.filter((c) => c === ':' || c === '-' || c === '.');
  const unknownChars = separatorsFound.filter((c) => c !== ':' && c !== '-' && c !== '.');

  if (unknownChars.length) {
    result.issues.push({
      code: 'bad-separator',
      message: `Dəstəklənməyən simvol(lar): ${unknownChars.map((c) => (c === ' ' ? '«boşluq»' : `«${c}»`)).join(', ')}. İcazə verilən ayırıcılar: «:», «-», «.».`,
    });
  }

  if (knownSeparators.length > 1) {
    result.issues.push({
      code: 'mixed-separators',
      message: `Qarışıq ayırıcılar istifadə olunub (${knownSeparators.map((c) => `«${c}»`).join(', ')}). Bir ünvanda yalnız bir ayırıcı növü olmalıdır.`,
    });
  }

  const separator = knownSeparators.length === 1 && !unknownChars.length ? knownSeparators[0] : null;
  const format = separator === ':' ? 'colon' : separator === '-' ? 'hyphen' : separator === '.' ? 'dot' : null;

  const stripped = text.replace(/[^0-9A-Za-z]/g, '');
  const badHex = [...new Set(stripped.split('').filter((c) => !/[0-9A-Fa-f]/.test(c)))];
  if (badHex.length) {
    result.issues.push({
      code: 'non-hex',
      message: `Hexadecimal olmayan simvol(lar): ${badHex.map((c) => `«${c}»`).join(', ')}. Yalnız 0-9 və A-F icazəlidir.`,
    });
  }

  if (stripped.length !== 12) {
    result.issues.push({
      code: 'length',
      message: `Ünvan ${stripped.length} hex simvoldan ibarətdir, EUI-48 üçün isə düz 12 hex simvol (48 bit) tələb olunur.`,
    });
  }

  // Qrup quruluşunun yoxlanması (ayırıcı varsa)
  if (format) {
    const expectedGroup = MAC_FORMATS[format].group;
    const groups = text.split(separator);
    const expectedGroups = 12 / expectedGroup;
    if (groups.length !== expectedGroups) {
      result.issues.push({
        code: 'group-count',
        message: `${MAC_FORMATS[format].label.split(' ')[0]} formatında ${expectedGroups} qrup olmalıdır, ${groups.length} qrup tapıldı.`,
      });
    } else if (groups.some((g) => g.length !== expectedGroup)) {
      result.issues.push({
        code: 'group-size',
        message: `Hər qrup ${expectedGroup} simvol olmalıdır. Düzgün olmayan qrup(lar): ${groups
          .map((g, i) => ({ g, i }))
          .filter(({ g }) => g.length !== expectedGroup)
          .map(({ g, i }) => `${i + 1}-ci («${g || 'boş'}»)`)
          .join(', ')}.`,
      });
    }
  } else if (!separator && !knownSeparators.length && !unknownChars.length && stripped.length === 12) {
    result.format = 'plain';
  }

  if (!result.issues.length) {
    result.valid = true;
    result.hex = stripped.toUpperCase();
    result.format = format || 'plain';
    result.formatLabel = MAC_FORMATS[result.format].label;
    const hasLower = /[a-f]/.test(stripped);
    const hasUpper = /[A-F]/.test(stripped);
    if (hasLower && hasUpper) {
      result.warnings.push({
        code: 'mixed-case',
        message: 'Hərf registri qarışıqdır (həm böyük, həm kiçik). Bu texniki xəta deyil, amma standart yazılış üçün vahid registr tövsiyə olunur.',
      });
    }
  } else {
    result.format = format;
    result.formatLabel = format ? MAC_FORMATS[format].label : null;
  }

  return result;
}

/** 12 simvolluq HEX-i istənilən formata çevirir. */
export function formatMac(hex, format = 'colon', uppercase = true) {
  const clean = String(hex).toUpperCase();
  const spec = MAC_FORMATS[format] || MAC_FORMATS.colon;
  let out;
  if (spec.group === 12) out = clean;
  else out = clean.match(new RegExp(`.{${spec.group}}`, 'g')).join(spec.separator);
  return uppercase ? out : out.toLowerCase();
}

export function getBytes(hex) {
  return hex.match(/../g);
}

export function hexToBinary(hex) {
  return getBytes(hex).map((b) => pad(parseInt(b, 16), 8, 2));
}

/** Bütün bitləri 48 elementli massiv kimi qaytarır (0-cı indeks ən əhəmiyyətli bit). */
export function getBits(hex) {
  return hexToBinary(hex).join('').split('').map(Number);
}

export const BYTE_ROLES = [
  { index: 0, part: 'OUI', title: '1-ci bayt', text: 'OUI-nin 1-ci baytı. Burada iki xüsusi bit yerləşir: I/G (bit 0) ünvanın unicast/multicast olduğunu, U/L (bit 1) isə qlobal və ya lokal təyin olunduğunu bildirir.' },
  { index: 1, part: 'OUI', title: '2-ci bayt', text: 'OUI-nin 2-ci baytı. IEEE tərəfindən istehsalçıya verilmiş prefiksin orta hissəsidir.' },
  { index: 2, part: 'OUI', title: '3-cü bayt', text: 'OUI-nin son baytı. Üç bayt birlikdə istehsalçını müəyyən edir (MA-L qeydiyyatında).' },
  { index: 3, part: 'NIC', title: '4-cü bayt', text: 'NIC-specific hissənin 1-ci baytı. İstehsalçı bu hissəni özü təyin edir.' },
  { index: 4, part: 'NIC', title: '5-ci bayt', text: 'NIC-specific hissənin 2-ci baytı. İstehsalçının daxili seriya/blok nömrələməsinin bir hissəsidir.' },
  { index: 5, part: 'NIC', title: '6-cı bayt', text: 'NIC-specific hissənin son baytı. İstehsalçının verdiyi cihaz/interfeys nömrəsini tamamlayır.' },
];

/** Verilmiş MAC üçün məlum xüsusi ünvanları aşkarlayır. */
export function detectSpecialAddress(hex) {
  const found = [];
  const b = getBytes(hex).map((x) => parseInt(x, 16));
  const starts = (prefix) => hex.startsWith(prefix);

  if (hex === 'FFFFFFFFFFFF') {
    found.push({ id: 'broadcast', kind: 'standard', name: 'Broadcast ünvanı', description: 'Eyni şəbəkə seqmentindəki bütün qovşaqlara ünvanlanmış frame. ARP sorğuları və DHCP Discover buna misaldır.' });
  }
  if (hex === '000000000000') {
    found.push({ id: 'null', kind: 'standard', name: 'Sıfır ünvan (00:00:00:00:00:00)', description: 'Təyin olunmamış ünvan. Heç bir real interfeysə aid olmamalıdır; ARP Request-də naməlum Target MAC kimi istifadə olunur.' });
  }
  if (starts('0180C20000') && b[5] <= 0x0f) {
    const names = {
      0x00: 'Bridge Group Address (STP/RSTP, IEEE 802.1D)',
      0x01: 'MAC Control / PAUSE (IEEE 802.3x)',
      0x02: 'Slow Protocols (LACP/OAM, IEEE 802.3ad)',
      0x03: 'Port Access Entity (IEEE 802.1X)',
      0x0e: 'LLDP – Nearest Bridge (IEEE 802.1AB)',
    };
    found.push({ id: 'ieee-reserved', kind: 'standard', name: names[b[5]] || 'IEEE 802.1 rezerv olunmuş bridge ünvanı (01:80:C2:00:00:0X)', description: 'Bu ünvan bloku körpülər (switch-lər) tərəfindən yönləndirilməməli, lokal emal olunmalıdır.' });
  }
  if (starts('01005E') && b[3] < 0x80) {
    found.push({ id: 'ipv4-multicast', kind: 'standard', name: 'IPv4 multicast MAC (01:00:5E)', description: 'IPv4 multicast IP ünvanının son 23 biti bu MAC-a çevrilir (RFC 1112). Birdən çox IP qrupu eyni MAC-a düşə bilər.' });
  }
  if (starts('3333')) {
    found.push({ id: 'ipv6-multicast', kind: 'standard', name: 'IPv6 multicast MAC (33:33)', description: 'IPv6 multicast ünvanının son 32 biti bu MAC-a çevrilir (RFC 2464). Neighbor Discovery bu ünvanlardan istifadə edir.' });
  }
  if (hex === '01000CCCCCCC') {
    found.push({ id: 'cisco-cdp', kind: 'standard', name: 'Cisco CDP / VTP / DTP multicast', description: 'Cisco proprietar protokolların istifadə etdiyi multicast ünvan (01:00:0C:CC:CC:CC).' });
  }
  if (hex === '01000CCCCCCD') {
    found.push({ id: 'cisco-pvst', kind: 'standard', name: 'Cisco PVST+ multicast', description: 'Per-VLAN Spanning Tree Plus BPDU-ları üçün istifadə olunan ünvan.' });
  }
  if (starts('00005E0001')) {
    found.push({ id: 'vrrp4', kind: 'standard', name: 'VRRP IPv4 virtual router MAC', description: 'Sonuncu bayt VRID-dir (RFC 5798). Bu ünvan fiziki cihaza deyil, virtual routerə aiddir.' });
  }
  if (starts('00005E0002')) {
    found.push({ id: 'vrrp6', kind: 'standard', name: 'VRRP IPv6 virtual router MAC', description: 'Sonuncu bayt VRID-dir (RFC 5798).' });
  }
  if (starts('00000C07AC')) {
    found.push({ id: 'hsrp1', kind: 'standard', name: 'HSRP v1 virtual MAC', description: 'Cisco HSRP v1 virtual ünvanı; sonuncu bayt HSRP qrup nömrəsidir.' });
  }
  if (starts('00000C9FF')) {
    found.push({ id: 'hsrp2', kind: 'standard', name: 'HSRP v2 (IPv4) virtual MAC', description: 'Cisco HSRP v2 virtual ünvanı; son 12 bit qrup nömrəsini bildirir.' });
  }
  if (starts('0242')) {
    found.push({ id: 'docker', kind: 'convention', name: 'Docker default şəbəkə konvensiyası (02:42)', description: 'Docker bu prefiksdən konteyner interfeysləri üçün istifadə edir (lokal təyin olunmuş ünvan). Bu rəsmi IEEE təyinatı deyil, proqram konvensiyasıdır.' });
  }
  if (starts('525400')) {
    found.push({ id: 'qemu', kind: 'convention', name: 'QEMU/KVM default prefiksi (52:54:00)', description: 'libvirt/QEMU virtual maşınlar üçün geniş yayılmış konvensiyadır. Rəsmi IEEE təyinatı deyil.' });
  }
  return found;
}

/** Modified EUI-64 (RFC 4291) və IPv6 link-local ünvanını hesablayır. */
export function toEui64(hex) {
  const b = getBytes(hex).map((x) => parseInt(x, 16));
  const flipped = b[0] ^ 0x02;
  const groups = [
    pad((flipped << 8) | b[1], 4, 16),
    pad((b[2] << 8) | 0xff, 4, 16),
    pad((0xfe << 8) | b[3], 4, 16),
    pad((b[4] << 8) | b[5], 4, 16),
  ];
  const eui64 = groups.join(':');
  const linkLocal = `fe80::${groups.map((g) => g.replace(/^0+(?=.)/, '')).join(':')}`;
  return { eui64, linkLocal };
}

/** Əsas bit və xüsusiyyət analizi. */
export function analyzeMac(hex) {
  const bytes = getBytes(hex);
  const binaryBytes = hexToBinary(hex);
  const first = parseInt(bytes[0], 16);
  const ig = first & 1;
  const ul = (first >> 1) & 1;
  const broadcast = hex === 'FFFFFFFFFFFF';
  const cast = broadcast ? 'broadcast' : ig ? 'multicast' : 'unicast';
  const administration = ul ? 'local' : 'universal';

  return {
    hex,
    bytes,
    binaryBytes,
    binary: binaryBytes.join(''),
    firstByte: bytes[0],
    lastByte: bytes[5],
    firstByteBinary: binaryBytes[0],
    igBit: ig,
    ulBit: ul,
    cast,
    castLabel: broadcast ? 'Broadcast' : ig ? 'Multicast (qrup)' : 'Unicast (fərdi)',
    administration,
    administrationLabel: ul ? 'Locally Administered (lokal təyin olunmuş)' : 'Universally Administered (qlobal, IEEE təyinatlı)',
    oui: bytes.slice(0, 3).join(':'),
    ouiHex: bytes.slice(0, 3).join(''),
    nic: bytes.slice(3).join(':'),
    nicHex: bytes.slice(3).join(''),
    ouiBinary: binaryBytes.slice(0, 3).join(' '),
    nicBinary: binaryBytes.slice(3).join(' '),
    decimal: BigInt(`0x${hex}`).toString(),
    special: detectSpecialAddress(hex),
    ipv6: toEui64(hex),
    formats: {
      colon: formatMac(hex, 'colon'),
      hyphen: formatMac(hex, 'hyphen'),
      dot: formatMac(hex, 'dot'),
      plain: formatMac(hex, 'plain'),
    },
  };
}

/** İki MAC arasındakı fərqli bitləri qaytarır (48 elementli massiv). */
export function diffMacs(hexA, hexB) {
  const a = getBits(hexA);
  const b = getBits(hexB);
  return a.map((bit, i) => bit !== b[i]);
}

/** Təsadüfi, lakin seçilmiş xüsusiyyətlərə uyğun MAC yaradır. */
export function generateMac({ cast = 'unicast', administration = 'universal' } = {}, random = Math.random) {
  const bytes = Array.from({ length: 6 }, () => Math.floor(random() * 256));
  let first = bytes[0];
  first = cast === 'multicast' ? first | 0x01 : first & ~0x01;
  first = administration === 'local' ? first | 0x02 : first & ~0x02;
  bytes[0] = first & 0xff;
  return bytes.map((x) => pad(x, 2, 16).toUpperCase()).join('');
}

export function isHexString(value) {
  return HEX_RE.test(value);
}
