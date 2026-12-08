// Frame-in bayt xəritəsi: hər sahənin mövqeyi, dəyəri və izahı (Ethernet Analyzer və Packet Visualizer üçün).
import { bytesToHex, bytesToIp, bytesToMac } from './frameUtils.js';

export const LAYERS = {
  eth: { label: 'Ethernet (L2)', cls: 'eth' },
  vlan: { label: '802.1Q VLAN', cls: 'vlan' },
  arp: { label: 'ARP', cls: 'arp' },
  ip: { label: 'IPv4 (L3)', cls: 'ip' },
  l4: { label: 'ICMP / UDP / TCP', cls: 'l4' },
  data: { label: 'Məlumat (payload)', cls: 'data' },
  fcs: { label: 'FCS', cls: 'fcs' },
};

const u16 = (b, i) => (b[i] << 8) | b[i + 1];

export function buildFieldMap(bytes, parsed) {
  const f = [];
  const add = (layer, id, label, start, end, value, explain) => end > start && f.push({ layer, id: `${layer}-${id}`, label, start, end, value, explain });
  if (!parsed || bytes.length < 6) return f;
  const dest = bytes.slice(0, 6);
  add('eth', 'dest', 'Destination MAC', 0, 6, bytesToMac(dest), dest.every((x) => x === 255) ? 'Hədəf MAC: broadcast. Frame seqmentdəki bütün cihazlara göndərilir.' : (dest[0] & 1 ? 'Hədəf MAC: multicast (I/G biti 1).' : 'Hədəf MAC: frame-i qəbul etməli olan cihazın (unicast) şəbəkə kartı ünvanı.'));
  if (bytes.length >= 12) add('eth', 'src', 'Source MAC', 6, 12, bytesToMac(bytes.slice(6, 12)), 'Mənbə MAC: frame-i göndərən şəbəkə kartının ünvanı. Switch bu ünvanı MAC Address Table-a öyrənir.');
  let off = 12;
  if (parsed.vlan) {
    add('vlan', 'tag', '802.1Q teq (TPID+TCI)', 12, 16, `VLAN ${parsed.vlan.vid}, PCP ${parsed.vlan.pcp}`, `VLAN teqi: TPID 0x${parsed.vlan.tpid.toString(16).toUpperCase()}, prioritet (PCP) ${parsed.vlan.pcp}, VLAN ID ${parsed.vlan.vid}.`);
    off = 16;
  }
  if (bytes.length >= off + 2) {
    const t = u16(bytes, off);
    add('eth', 'type', parsed.lengthField !== null ? 'Length (802.3)' : 'EtherType', off, off + 2, `0x${t.toString(16).padStart(4, '0').toUpperCase()}${parsed.etherType ? ` (${parsed.etherType.name})` : parsed.lengthField !== null ? ` (${t} bayt)` : ''}`, parsed.lengthField !== null ? 'Bu sahə 1536-dan kiçikdir: EtherType deyil, IEEE 802.3 payload uzunluğudur.' : 'EtherType: payload-un hansı protokola aid olduğunu bildirir (0x0800 IPv4, 0x0806 ARP, 0x86DD IPv6).');
  }
  const base = parsed.headerLen;
  const payloadEnd = base + parsed.payload.length;
  const p = parsed.payload;

  if (parsed.arp?.ok) {
    const a = parsed.arp.fields;
    add('arp', 'htype', 'Hardware type', base, base + 2, `${a.htype}${a.htype === 1 ? ' (Ethernet)' : ''}`, 'Şəbəkə növü: Ethernet üçün 1.');
    add('arp', 'ptype', 'Protocol type', base + 2, base + 4, `0x${a.ptype.toString(16).padStart(4, '0').toUpperCase()}${a.ptype === 0x0800 ? ' (IPv4)' : ''}`, 'Həll olunan protokol ünvanı: IPv4 üçün 0x0800.');
    add('arp', 'hlen', 'Hardware size', base + 4, base + 5, String(a.hlen), 'Hardware (MAC) ünvanının uzunluğu: 6 bayt.');
    add('arp', 'plen', 'Protocol size', base + 5, base + 6, String(a.plen), 'Protokol (IPv4) ünvanının uzunluğu: 4 bayt.');
    add('arp', 'oper', 'Opcode', base + 6, base + 8, `${a.oper} (${a.operName})`, '1 = ARP Request (sorğu), 2 = ARP Reply (cavab).');
    add('arp', 'sha', 'Sender MAC', base + 8, base + 14, a.sha, 'Göndərənin MAC ünvanı. Qəbul edən bunu ARP cache-ə yazır.');
    add('arp', 'spa', 'Sender IP', base + 14, base + 18, a.spa, 'Göndərənin IPv4 ünvanı.');
    add('arp', 'tha', 'Target MAC', base + 18, base + 24, a.tha, a.oper === 1 ? 'Request-də hədəfin MAC-ı naməlumdur, ona görə 00:00:00:00:00:00 yazılır.' : 'Reply-də sorğunu göndərənin MAC ünvanı.');
    add('arp', 'tpa', 'Target IP', base + 24, base + 28, a.tpa, 'MAC ünvanı soruşulan IPv4 ünvanı.');
    if (p.length > 28) add('data', 'pad', 'Padding', base + 28, payloadEnd, `${p.length - 28} bayt`, 'Ethernet minimum frame ölçüsünə (46 bayt payload) çatmaq üçün əlavə edilən doldurma baytları.');
  } else if (parsed.ipv4?.ok) {
    const ip = parsed.ipv4;
    add('ip', 'vihl', 'Version / IHL', base, base + 1, `v${ip.version}, ${ip.ihl} bayt`, 'IP versiyası (4) və başlıq uzunluğu (IHL × 4 bayt).');
    add('ip', 'tos', 'DSCP / ECN', base + 1, base + 2, `0x${ip.tos.toString(16).padStart(2, '0')}`, 'Xidmət keyfiyyəti (QoS) sahəsi.');
    add('ip', 'len', 'Total Length', base + 2, base + 4, `${ip.totalLength} bayt`, 'IP başlığı + məlumatın ümumi uzunluğu.');
    add('ip', 'id', 'Identification', base + 4, base + 6, `0x${ip.id.toString(16).padStart(4, '0')}`, 'Fraqmentləri eyni paketə aid etmək üçün identifikator.');
    add('ip', 'flags', 'Flags / Fragment', base + 6, base + 8, `${ip.df ? 'DF ' : ''}${ip.mf ? 'MF ' : ''}ofs ${ip.fragOffset}`.trim(), 'DF: fraqmentləşdirmə qadağandır. MF: daha fraqment var.');
    add('ip', 'ttl', 'TTL', base + 8, base + 9, String(ip.ttl), 'Time To Live: hər router-dən keçəndə 1 azalır; 0 olduqda paket atılır.');
    add('ip', 'proto', 'Protocol', base + 9, base + 10, `${ip.proto} (${ip.protoName})`, 'Daxildəki protokol: 1 ICMP, 6 TCP, 17 UDP.');
    add('ip', 'csum', 'Header Checksum', base + 10, base + 12, `0x${ip.checksum.toString(16).padStart(4, '0')} ${ip.checksumValid ? '✓' : '✕'}`, ip.checksumValid ? 'IP başlığının checksum-ı düzgündür.' : 'IP başlığının checksum-ı yanlışdır.');
    add('ip', 'src', 'Source IP', base + 12, base + 16, ip.src, 'Mənbə IPv4 ünvanı: uçdan uca eyni qalır (NAT olmadan).');
    add('ip', 'dst', 'Destination IP', base + 16, base + 20, ip.dst, 'Hədəf IPv4 ünvanı.');
    if (ip.ihl > 20) add('ip', 'opt', 'Options', base + 20, base + ip.ihl, `${ip.ihl - 20} bayt`, 'IP başlıq seçimləri.');
    const l4 = base + ip.ihl;
    const l4end = Math.min(l4 + ip.payload.length, payloadEnd);
    if (ip.icmp) {
      const ic = ip.icmp;
      add('l4', 'icmptype', 'ICMP Type', l4, l4 + 1, `${ic.type} (${ic.typeName})`, '8 = Echo Request (ping sorğusu), 0 = Echo Reply.');
      add('l4', 'icmpcode', 'ICMP Code', l4 + 1, l4 + 2, String(ic.code), 'Tipin alt kodu.');
      add('l4', 'icmpsum', 'ICMP Checksum', l4 + 2, l4 + 4, ic.checksumValid ? 'düzgün ✓' : 'yanlış ✕', 'ICMP mesajının checksum-ı.');
      if (ic.id !== undefined) {
        add('l4', 'icmpid', 'Identifier', l4 + 4, l4 + 6, String(ic.id), 'Echo sessiyasının identifikatoru.');
        add('l4', 'icmpseq', 'Sequence', l4 + 6, l4 + 8, String(ic.seq), 'Echo ardıcıllıq nömrəsi.');
      }
      add('data', 'icmpdata', 'ICMP data', l4 + 8, l4end, `${Math.max(0, l4end - l4 - 8)} bayt`, 'Echo məlumatı (adətən təkrarlanan simvollar).');
    } else if (ip.ports) {
      add('l4', 'sport', `${ip.protoName} Source Port`, l4, l4 + 2, String(ip.ports.src), 'Mənbə port nömrəsi.');
      add('l4', 'dport', `${ip.protoName} Destination Port`, l4 + 2, l4 + 4, String(ip.ports.dst), 'Hədəf port nömrəsi.');
      add('data', 'l4rest', `${ip.protoName} qalan hissə`, l4 + 4, l4end, `${Math.max(0, l4end - l4 - 4)} bayt`, 'Protokolun qalan başlığı və məlumat.');
    } else add('data', 'ipdata', 'IP payload', l4, l4end, `${Math.max(0, l4end - l4)} bayt`, 'Daxil protokolun məlumatı.');
    if (l4end < payloadEnd) add('data', 'pad', 'Padding', l4end, payloadEnd, `${payloadEnd - l4end} bayt`, 'Minimum frame ölçüsü üçün doldurma baytları.');
  } else {
    add('data', 'payload', 'Payload', base, payloadEnd, `${p.length} bayt`, 'Frame-in daşıdığı məlumat (bu protokol ətraflı təhlil olunmur).');
  }
  if (parsed.fcs?.present) add('fcs', 'fcs', 'FCS (CRC-32)', bytes.length - 4, bytes.length, `0x${parsed.fcs.value.toString(16).padStart(8, '0').toUpperCase()} ${parsed.fcs.valid ? '✓' : '✕'}`, parsed.fcs.valid ? 'Frame Check Sequence: CRC-32 hesablanan qiymətlə üst-üstə düşür, frame zədələnməyib.' : 'FCS hesablanan CRC-32 ilə üst-üstə düşmür.');
  return f;
}

export { bytesToHex, bytesToIp };
