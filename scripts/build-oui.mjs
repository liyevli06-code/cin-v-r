// IEEE OUI məlumat bazasını kompakt JSON formatına çevirir.
// İstifadə: node scripts/build-oui.mjs <oui-data/index.json yolu> <paket versiyası> <paket tarixi (ISO)>
// Mənbə: IEEE Registration Authority (MA-L, MA-M, MA-S) — "oui-data" npm paketinin JSON surəti.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const [, , src, version = 'unknown', snapshot = new Date().toISOString()] = process.argv;
if (!src) {
  console.error('İstifadə: node scripts/build-oui.mjs <index.json> [versiya] [tarix]');
  process.exit(1);
}

const raw = JSON.parse(readFileSync(src, 'utf8'));
const orgs = [];
const orgIndex = new Map();
const out = { l: {}, m: {}, s: {} };
const counts = { 'MA-L': 0, 'MA-M': 0, 'MA-S': 0 };

for (const [prefix, text] of Object.entries(raw)) {
  const lines = String(text).split('\n').map((x) => x.trim()).filter(Boolean);
  const name = lines[0] || 'Naməlum';
  const country = lines.length > 1 ? lines[lines.length - 1] : '';
  const address = lines.slice(1, -1).join(', ');
  const key = `${name}\u0000${address}\u0000${country}`;
  let idx = orgIndex.get(key);
  if (idx === undefined) {
    idx = orgs.length;
    orgIndex.set(key, idx);
    orgs.push({ n: name, a: address, c: country });
  }
  if (prefix.length === 6) { out.l[prefix] = idx; counts['MA-L']++; }
  else if (prefix.length === 7) { out.m[prefix] = idx; counts['MA-M']++; }
  else if (prefix.length === 9) { out.s[prefix] = idx; counts['MA-S']++; }
}

const db = {
  meta: {
    source: 'IEEE Registration Authority (MA-L / MA-M / MA-S)',
    distribution: `npm: oui-data@${version}`,
    snapshotDate: snapshot.slice(0, 10),
    counts,
    organizations: orgs.length,
  },
  orgs,
  ...out,
};

const target = new URL('../public/data/oui-database.json', import.meta.url);
mkdirSync(dirname(target.pathname), { recursive: true });
writeFileSync(target, JSON.stringify(db));
console.log('Yazıldı:', target.pathname, counts, 'təşkilat:', orgs.length);
