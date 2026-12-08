// IEEE OUI məlumat bazası ilə işləmək üçün funksiyalar.
// Verilənlər bazası: public/data/oui-database.json (scripts/build-oui.mjs ilə hazırlanır).
// Quruluş: { meta, orgs:[{n,a,c}], l:{6 hex→orgIndex}, m:{7 hex→orgIndex}, s:{9 hex→orgIndex} }

export const REGISTRIES = {
  'MA-L': { bits: 24, label: 'MA-L (Large, 24 bit OUI)', description: 'Böyük blok: 24 bitlik OUI, istehsalçıya 2^24 ünvan verir.' },
  'MA-M': { bits: 28, label: 'MA-M (Medium, 28 bit)', description: 'Orta blok: 28 bitlik prefiks, istehsalçıya 2^20 ünvan verir.' },
  'MA-S': { bits: 36, label: 'MA-S (Small, 36 bit)', description: 'Kiçik blok: 36 bitlik prefiks, istehsalçıya 2^12 ünvan verir.' },
};

const IEEE_RA = 'IEEE Registration Authority';
let cache = null;
let pending = null;

/** Verilənlər bazasını yükləyir (yalnız bir dəfə). */
export function loadOuiDatabase(url = `${import.meta.env?.BASE_URL ?? '/'}data/oui-database.json`) {
  if (cache) return Promise.resolve(cache);
  if (pending) return pending;
  pending = fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(`OUI bazası yüklənmədi (HTTP ${res.status}).`);
      return res.json();
    })
    .then((db) => {
      cache = db;
      return db;
    })
    .catch((err) => {
      pending = null;
      throw err;
    });
  return pending;
}

const entry = (db, orgIdx) => {
  const org = db.orgs[orgIdx];
  return { name: org.n, address: org.a, country: org.c };
};

/**
 * MAC üzrə istehsalçı axtarışı. Ən uzun prefiks üstünlük təşkil edir (MA-S → MA-M → MA-L).
 * Multicast (I/G=1) ünvanlarda IEEE OUI I/G bitinin sıfırlanmış variantı ilə axtarılır;
 * lokal təyin olunmuş (U/L=1) ünvanlarda isə OUI təyinatı tətbiq olunmur.
 */
export function lookupOui(hex, db) {
  const result = {
    found: false,
    status: 'unknown',
    note: null,
    lookupKey: null,
    registry: null,
    prefix: null,
    prefixBits: null,
    name: null,
    address: null,
    country: null,
    orgIndex: null,
  };
  if (!db) {
    result.status = 'no-database';
    result.note = 'OUI məlumat bazası yüklənməyib.';
    return result;
  }
  const first = parseInt(hex.slice(0, 2), 16);
  const local = (first >> 1) & 1;
  if (local) {
    result.status = 'locally-administered';
    result.note = 'U/L biti 1-dir: ünvan IEEE tərəfindən istehsalçıya verilmiş OUI əsasında yaradılmayıb, buna görə OUI axtarışı tətbiq olunmur.';
    return result;
  }

  let key = hex;
  if (first & 1) {
    // Multicast ünvanda I/G biti OUI-nin parçası sayılmır
    key = (first & 0xfe).toString(16).padStart(2, '0').toUpperCase() + hex.slice(2);
    result.note = 'I/G biti 1-dir: axtarış bu bit sıfırlanmış OUI ilə aparıldı.';
  }
  result.lookupKey = key.slice(0, 6);

  const tryTable = (table, len, registry) => {
    const p = key.slice(0, len);
    const idx = table?.[p];
    if (idx === undefined) return false;
    Object.assign(result, entry(db, idx), {
      found: true,
      status: 'found',
      registry,
      prefix: p,
      prefixBits: REGISTRIES[registry].bits,
      orgIndex: idx,
    });
    return true;
  };

  if (!(tryTable(db.s, 9, 'MA-S') || tryTable(db.m, 7, 'MA-M') || tryTable(db.l, 6, 'MA-L'))) {
    result.status = 'unregistered';
    result.note = (result.note ? `${result.note} ` : '') + 'Bu prefiks bazada qeydiyyatdan keçmiş kimi tapılmadı.';
    return result;
  }

  if (result.name === IEEE_RA) {
    result.status = 'ieee-reserved';
    result.note = (result.note ? `${result.note} ` : '') + 'Prefiks IEEE Registration Authority adına qeydiyyatdadır; alt-blokun (MA-M/MA-S) sahibi bazada yoxdur.';
  }
  return result;
}

// Təşkilat → prefikslər indeksi (ilk istifadədə qurulur)
const indexCache = new WeakMap();
function getOrgIndex(db) {
  if (indexCache.has(db)) return indexCache.get(db);
  const map = new Map();
  const add = (table, registry) => {
    for (const [prefix, idx] of Object.entries(table || {})) {
      let list = map.get(idx);
      if (!list) map.set(idx, (list = []));
      list.push({ prefix, registry });
    }
  };
  add(db.l, 'MA-L');
  add(db.m, 'MA-M');
  add(db.s, 'MA-S');
  indexCache.set(db, map);
  return map;
}

/** Eyni təşkilata aid bütün OUI prefikslərini qaytarır. */
export function getPrefixesForOrg(db, orgIndex) {
  if (orgIndex === null || orgIndex === undefined) return [];
  return (getOrgIndex(db).get(orgIndex) || []).slice().sort((a, b) => a.prefix.localeCompare(b.prefix));
}

/** İstehsalçı adına görə axtarış. */
export function searchVendors(db, query, limit = 30) {
  const q = String(query || '').trim().toLowerCase();
  if (q.length < 2) return { total: 0, items: [] };
  const index = getOrgIndex(db);
  const matches = [];
  for (let i = 0; i < db.orgs.length; i++) {
    if (db.orgs[i].n.toLowerCase().includes(q)) {
      const prefixes = index.get(i) || [];
      matches.push({ orgIndex: i, ...entry(db, i), prefixCount: prefixes.length });
    }
  }
  matches.sort((a, b) => b.prefixCount - a.prefixCount || a.name.localeCompare(b.name));
  return { total: matches.length, items: matches.slice(0, limit) };
}

/** Prefiks (hex, 6/7/9 simvol) üzrə axtarış. */
export function searchPrefix(db, query) {
  const q = String(query || '').replace(/[^0-9A-Fa-f]/g, '').toUpperCase();
  if (q.length < 6) return null;
  return lookupOui(q.padEnd(12, '0'), db);
}

export function getDatabaseInfo(db) {
  if (!db) return null;
  return { ...db.meta };
}
