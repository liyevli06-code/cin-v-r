// MAC Intelligence: bütün analiz mərhələlərini birləşdirib vahid hesabat obyekti yaradır.
import { parseMac, analyzeMac } from './macUtils.js';
import { lookupOui, getPrefixesForOrg, REGISTRIES } from './ouiUtils.js';
import { correlateMac, DATA_SOURCE } from './networkUtils.js';

const LABEL = {
  ok: 'Normal',
  info: 'Məlumat',
  warn: 'Diqqət',
};

/** Təhlükəsizlik yoxlamaları. Hər biri: nəticə, izah və aşkarlanma səbəbi qaytarır. */
function buildSecurityChecks({ parsed, analysis, oui, network }) {
  const checks = [];
  const add = (c) => checks.push({ ...c, label: LABEL[c.severity] });

  // 1. Format yoxlaması və anomaliyalar
  const formatNotes = parsed.warnings.filter((w) => w.code !== 'whitespace');
  add({
    id: 'format',
    title: 'MAC format yoxlaması',
    severity: formatNotes.length ? 'info' : 'ok',
    result: formatNotes.length ? 'Format qeyri-standart xüsusiyyətlərə malikdir' : 'Format düzgündür',
    explanation: `Ünvan ${parsed.formatLabel} formatındadır və EUI-48 tələblərinə (48 bit) uyğundur.`,
    reason: formatNotes.length ? formatNotes.map((n) => n.message).join(' ') : 'Ayırıcı, qrup uzunluğu və simvollar standarta uyğundur.',
  });

  // 2. Broadcast
  add({
    id: 'broadcast',
    title: 'Broadcast aşkarlanması',
    severity: analysis.cast === 'broadcast' ? 'info' : 'ok',
    result: analysis.cast === 'broadcast' ? 'Broadcast ünvanıdır' : 'Broadcast deyil',
    explanation:
      analysis.cast === 'broadcast'
        ? 'FF:FF:FF:FF:FF:FF segmentdəki bütün cihazlara ünvanlanmış frame deməkdir. Bu təyinat ünvanı kimi normaldir, lakin heç bir cihazın real interfeys ünvanı ola bilməz.'
        : 'Ünvan FF:FF:FF:FF:FF:FF deyil.',
    reason: analysis.cast === 'broadcast' ? 'Bütün 48 bit 1-ə bərabərdir.' : 'Bütün bitlərin 1 olması şərti ödənmir.',
  });

  // 3. Multicast
  const multicastOnly = analysis.cast === 'multicast';
  add({
    id: 'multicast',
    title: 'Multicast aşkarlanması',
    severity: multicastOnly ? 'info' : 'ok',
    result: multicastOnly ? 'Multicast (qrup) ünvanıdır' : 'Multicast deyil',
    explanation: multicastOnly
      ? 'I/G biti 1-dir: ünvan bir qrup qəbuledicini bildirir. Təyinat ünvanı kimi normaldir; mənbə (source) ünvanı kimi isə Ethernet standartına görə etibarsızdır.'
      : 'I/G biti 0-dır, ünvan unicast kimi təsnif olunur.',
    reason: `1-ci bayt ${analysis.firstByte} = ${analysis.firstByteBinary}₂, I/G (bit 0) = ${analysis.igBit}.`,
  });

  // 4. Locally administered
  const local = analysis.administration === 'local';
  add({
    id: 'local',
    title: 'Locally Administered aşkarlanması',
    severity: local ? 'info' : 'ok',
    result: local ? 'Lokal təyin olunmuş ünvandır' : 'Universal (qlobal) ünvandır',
    explanation: local
      ? 'U/L biti 1-dir: ünvan istehsalçının IEEE OUI-si ilə deyil, proqram, administrator və ya əməliyyat sistemi tərəfindən təyin olunub. Virtual maşınlar, konteynerlər, VPN/virtual adapterlər və “private Wi-Fi address” xüsusiyyətləri belə ünvanlardan istifadə edir.'
      : 'U/L biti 0-dır: ünvan IEEE tərəfindən qlobal unikal olaraq təyin edilmiş OUI əsasında formalaşa bilər.',
    reason: `1-ci bayt ${analysis.firstByte} = ${analysis.firstByteBinary}₂, U/L (bit 1) = ${analysis.ulBit}.`,
  });

  // 5. Randomized MAC
  const randomLike = local && analysis.cast === 'unicast';
  add({
    id: 'randomized',
    title: 'Randomized MAC xüsusiyyətlərinin analizi',
    severity: randomLike ? 'info' : 'ok',
    result: randomLike ? 'Randomized MAC xüsusiyyətlərinə uyğundur (təsdiqlənməyib)' : 'Randomized MAC göstəricisi yoxdur',
    explanation: randomLike
      ? 'Müasir iOS, Android, Windows və Linux sistemləri Wi-Fi gizlilik rejimində lokal təyin olunmuş unicast ünvanlar yaradır. Eyni xüsusiyyətlər virtual maşın, konteyner və ya əl ilə təyin olunmuş ünvanlarda da olur. Yalnız ünvana baxaraq bunları bir-birindən etibarlı ayırmaq mümkün deyil.'
      : 'Randomized MAC üçün əsas əlamət (U/L=1 və I/G=0 birlikdə) mövcud deyil.',
    reason: randomLike
      ? `Birinci baytın ikinci hex rəqəmi «${analysis.firstByte[1]}» (2, 6, A və ya E olduqda U/L=1, I/G=0).`
      : 'Şərt ödənmir: U/L=1 və I/G=0 eyni anda olmalıdır.',
  });

  // 6. Xüsusi ünvanlar
  const special = analysis.special;
  add({
    id: 'special',
    title: 'Xüsusi ünvanların aşkarlanması',
    severity: 'ok',
    result: special.length ? special.map((s) => s.name).join('; ') : 'Məlum xüsusi ünvan deyil',
    explanation: special.length ? special.map((s) => s.description).join(' ') : 'Ünvan məlum multicast, protokol və ya virtual router ünvanları siyahısında tapılmadı.',
    reason: special.length
      ? `Uyğunluq tipi: ${special.map((s) => (s.kind === 'standard' ? 'standart' : 'konvensiya')).join(', ')}.`
      : 'Tanınan prefiks və ya tam ünvan uyğunluğu yoxdur.',
  });

  // 7. OUI qeydiyyatı
  if (oui.status === 'unregistered') {
    add({
      id: 'oui',
      title: 'OUI qeydiyyatı',
      severity: 'warn',
      result: 'Prefiks IEEE bazasında tapılmadı',
      explanation: 'Universal təyin olunmuş ünvanın OUI-si bazada yoxdur. Səbəb yeni qeydiyyat və ya köhnə baza, qeydiyyatdan çıxmış prefiks, ya da ünvanın qeyri-standart yaradılması ola bilər. Bu tək başına saxtakarlıq sübutu deyil.',
      reason: `Axtarılan prefiks: ${oui.lookupKey}. Baza tarixi: ${oui.snapshotDate || 'məlum deyil'}.`,
    });
  } else if (oui.status === 'found' || oui.status === 'ieee-reserved') {
    add({
      id: 'oui',
      title: 'OUI qeydiyyatı',
      severity: 'ok',
      result: oui.status === 'ieee-reserved' ? 'IEEE Registration Authority adına qeydiyyatlıdır' : `${oui.name} adına qeydiyyatlıdır`,
      explanation: `${oui.registry} qeydiyyatında ${oui.prefix} prefiksi tapıldı.`,
      reason: `Bazada ${oui.prefix} üzrə uyğun qeyd mövcuddur.`,
    });
  } else if (oui.status === 'locally-administered') {
    add({
      id: 'oui',
      title: 'OUI qeydiyyatı',
      severity: 'info',
      result: 'Tətbiq olunmur (lokal ünvan)',
      explanation: oui.note,
      reason: 'U/L biti 1-dir.',
    });
  }

  // 8. Spoofing barədə nəticə
  add({
    id: 'spoofing',
    title: 'Spoofing qiymətləndirməsi',
    severity: 'ok',
    result: 'Yalnız MAC ünvanına əsasən spoofing sübut edilə bilməz',
    explanation:
      'MAC ünvanı proqram səviyyəsində dəyişdirilə bilər və lokal ünvanlar tamamilə qanuni səbəblərlə yaranır. Spoofing barədə nəticə üçün şəbəkə məlumatları (switch portları, DHCP qeydləri, ARP tarixçəsi) lazımdır.',
    reason: 'Bu yoxlama yalnız ünvanın özünün xüsusiyyətlərinə əsaslanır.',
  });

  // 9-10. Şəbəkə məlumatları əsasında
  if (network.sourceId !== 'none') {
    const multiPort = network.anomalies.find((a) => a.id === 'switch-mac-multi-port' && a.mac === parsed.hex);
    const multiIp = network.anomalies.find((a) => a.id === 'arp-mac-multi-ip' && a.mac === parsed.hex);
    const ipConflict = network.anomalies.filter((a) => a.id === 'arp-ip-multi-mac');
    const dup = network.anomalies.find((a) => a.id === 'arp-duplicate-row' && a.mac === parsed.hex);

    add({
      id: 'duplicates',
      title: 'Təkrarlanan MAC ünvanlarının aşkarlanması',
      severity: multiPort || dup ? 'warn' : multiIp ? 'info' : 'ok',
      result: multiPort || dup || multiIp ? 'Daxil edilmiş məlumatlarda təkrar/çoxlu uyğunluq var' : 'Təkrar aşkarlanmadı',
      explanation: [multiPort?.detail, multiIp?.detail, dup?.detail].filter(Boolean).join(' ') || 'Bu MAC üçün təqdim olunmuş cədvəllərdə təkrar və ya konflikt tapılmadı.',
      reason: [multiPort?.reason, multiIp?.reason].filter(Boolean).join(' ') || `Yoxlanılan mənbə: ${DATA_SOURCE[network.sourceId].label}.`,
    });
    if (ipConflict.length && network.ips.some((ip) => ipConflict.some((c) => c.ip === ip))) {
      const c = ipConflict.find((x) => network.ips.includes(x.ip));
      add({
        id: 'ip-conflict',
        title: 'IP–MAC uyğunsuzluğu',
        severity: 'warn',
        result: 'Eyni IP bir neçə MAC ilə görünür',
        explanation: c.detail,
        reason: c.reason,
      });
    }
  } else {
    add({
      id: 'duplicates',
      title: 'Təkrarlanan MAC ünvanlarının aşkarlanması',
      severity: 'ok',
      result: 'Yoxlanıla bilmədi: şəbəkə məlumatı yoxdur',
      explanation: 'Təkrarları aşkarlamaq üçün ARP cədvəli və ya switch MAC Address Table daxil edilməlidir. Brauzer bu məlumatı özü əldə edə bilmir.',
      reason: 'Şəbəkə məlumatı daxil edilməyib.',
    });
  }
  return checks;
}

/**
 * Tam MAC Intelligence hesabatı.
 * @param {string} input - istifadəçinin daxil etdiyi MAC
 * @param {object|null} db - OUI verilənlər bazası
 * @param {object|null} networkContext - buildNetworkContext nəticəsi
 */
export function analyzeIntelligence(input, db, networkContext = null) {
  const parsed = parseMac(input);
  const createdAt = new Date().toISOString();
  if (!parsed.valid) {
    return { ok: false, input, parsed, createdAt };
  }

  const analysis = analyzeMac(parsed.hex);
  const oui = { ...lookupOui(parsed.hex, db), snapshotDate: db?.meta?.snapshotDate || null };

  const ctx = networkContext || { source: 'none', arp: [], table: [], anomalies: [] };
  const correlation = correlateMac(parsed.hex, { arp: ctx.arp, table: ctx.table });
  const network = {
    sourceId: ctx.source,
    source: DATA_SOURCE[ctx.source] || DATA_SOURCE.none,
    arpCount: ctx.arp.length,
    tableCount: ctx.table.length,
    ...correlation,
    anomalies: ctx.anomalies,
    relatedAnomalies: correlation.anomalies,
  };

  const security = buildSecurityChecks({ parsed, analysis, oui, network });
  const warnCount = security.filter((c) => c.severity === 'warn').length;
  const infoCount = security.filter((c) => c.severity === 'info').length;

  let relatedOuis = [];
  if (oui.orgIndex !== null && db) {
    relatedOuis = getPrefixesForOrg(db, oui.orgIndex);
  }

  const registryInfo = oui.registry ? REGISTRIES[oui.registry] : null;
  const identity = {
    mac: analysis.formats.colon,
    formats: analysis.formats,
    inputFormat: parsed.formatLabel,
    eui48: true,
    oui: analysis.oui,
    ouiPrefixMatched: oui.prefix,
    vendor: oui.found ? oui.name : null,
    firstByte: analysis.firstByte,
    lastByte: analysis.lastByte,
    registry: oui.registry,
    registryLabel: registryInfo?.label || null,
    ieeeAddress: oui.address,
    ieeeCountry: oui.country,
  };

  const summary = {
    attention: warnCount,
    notes: infoCount,
    headline:
      warnCount > 0
        ? `${warnCount} nəticə diqqət tələb edir (sübut olunmuş təhlükə deyil)`
        : infoCount > 0
          ? `Kritik anomaliya yoxdur, ${infoCount} məlumat qeydi var`
          : 'Anomaliya aşkarlanmadı',
  };

  return {
    ok: true,
    input,
    createdAt,
    parsed,
    identity,
    hardware: analysis,
    manufacturer: { ...oui, relatedOuis, relatedCount: relatedOuis.length },
    security,
    network,
    summary,
    sources: [
      { name: 'IEEE Registration Authority OUI (MA-L/MA-M/MA-S)', detail: db ? `${db.meta.distribution}, baza tarixi ${db.meta.snapshotDate}` : 'Yüklənməyib' },
      { name: 'IEEE 802 / EUI-48 təsnifatı', detail: 'I/G və U/L bitləri üzrə hesablama (lokal analiz)' },
      { name: 'Şəbəkə məlumatı', detail: DATA_SOURCE[network.sourceId].label },
    ],
  };
}
