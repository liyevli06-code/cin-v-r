// Knowledge Test sual bankı. Hər sessiyada 14 sualdan 10-u təsadüfi seçilir, variantlar qarışdırılır.
export const QUESTIONS = [
  { q: 'MAC (EUI-48) ünvanı neçə bitdən ibarətdir?', options: ['32 bit', '48 bit', '64 bit', '128 bit'], correct: 1, explain: 'EUI-48 formatında MAC ünvanı 48 bit, yəni 6 baytdır. 32 bit IPv4, 128 bit isə IPv6 ünvanının uzunluğudur.' },
  { q: 'MAC ünvanının ilk 24 biti nəyi bildirir?', options: ['Cihazın seriya nömrəsini', 'OUI: IEEE tərəfindən istehsalçıya verilən identifikatoru', 'Cihazın IP ünvanını', 'VLAN nömrəsini'], correct: 1, explain: 'İlk 3 bayt OUI (Organizationally Unique Identifier) adlanır və istehsalçını müəyyən edir. Son 24 bit isə istehsalçının verdiyi cihaz identifikatorudur.' },
  { q: 'İlk baytın ən az əhəmiyyətli biti (I/G) 1-dirsə, ünvan necə təsnif olunur?', options: ['Unicast', 'Multicast və ya broadcast (qrup ünvanı)', 'Locally administered', 'Etibarsız'], correct: 1, explain: 'I/G (Individual/Group) biti 0 olduqda ünvan unicast, 1 olduqda qrup (multicast/broadcast) ünvanıdır.' },
  { q: 'U/L biti 1-dirsə nə deməkdir?', options: ['Ünvan IEEE tərəfindən qlobal təyin olunub', 'Ünvan lokal olaraq (proqram və ya administrator tərəfindən) təyin olunub', 'Ünvan broadcast-dır', 'Ünvan multicast-dır'], correct: 1, explain: 'U/L (Universal/Local) biti 1 olduqda ünvan Locally Administered sayılır. Virtual maşınlar və randomized Wi-Fi ünvanları buna misaldır.' },
  { q: 'Broadcast MAC ünvanı hansıdır?', options: ['00:00:00:00:00:00', '01:00:5E:00:00:01', 'FF:FF:FF:FF:FF:FF', '255.255.255.255'], correct: 2, explain: 'Broadcast frame-in hədəf ünvanı bütün bitləri 1 olan FF:FF:FF:FF:FF:FF-dir. 255.255.255.255 isə IPv4 limited broadcast ünvanıdır.' },
  { q: 'Switch MAC Address Table-ı necə doldurur?', options: ['Administrator əllə yazır', 'Gələn frame-lərin source MAC ünvanını giriş portu ilə birlikdə öyrənir', 'DNS serverdən alır', 'Hədəf MAC ünvanına görə'], correct: 1, explain: 'Switch hər gələn frame-in source MAC ünvanını həmin frame-in gəldiyi porta bağlayaraq cədvələ yazır. Bu proses MAC learning adlanır.' },
  { q: 'Switch frame-in hədəf MAC ünvanını cədvəldə tapmasa nə edir?', options: ['Frame-i atır', 'Frame-i giriş portundan başqa bütün portlara göndərir (flood)', 'Frame-i yalnız routerə göndərir', 'Göndərənə xəta qaytarır'], correct: 1, explain: 'Naməlum unicast frame üçün switch flood edir: frame giriş portu istisna olmaqla bütün portlara yayılır.' },
  { q: 'ARP protokolu nə üçün istifadə olunur?', options: ['Domen adından IP ünvan tapmaq üçün', 'IPv4 ünvanına uyğun MAC ünvanı tapmaq üçün', 'IP ünvanları avtomatik vermək üçün', 'Marşrutları yaymaq üçün'], correct: 1, explain: 'ARP (Address Resolution Protocol) eyni lokal şəbəkədə IPv4 ünvanına uyğun MAC ünvanını tapır. DNS ad→IP, DHCP isə IP vermək üçündür.' },
  { q: 'MAC ünvanları OSI modelinin hansı qatında istifadə olunur?', options: ['1-ci qat (Physical)', '2-ci qat (Data Link)', '3-cü qat (Network)', '4-cü qat (Transport)'], correct: 1, explain: 'MAC ünvanı 2-ci qat (Data Link) ünvanıdır, IP ünvanı isə 3-cü qatdadır (Network).' },
  { q: 'Paket router-dən keçərkən hansı ünvanlar dəyişir (NAT olmadan)?', options: ['Yalnız IP ünvanlar', 'MAC ünvanlar dəyişir, source və destination IP ünvanlar qalır', 'Hər ikisi dəyişir', 'Heç biri dəyişmir'], correct: 1, explain: 'Router hər hop-da Ethernet başlığını yenidən yazır (yeni source/destination MAC), IP ünvanlar isə (NAT olmadıqda) uçdan uca eyni qalır. Yalnız TTL azalır.' },
  { q: 'EtherType sahəsi 0x0800 hansı protokolu göstərir?', options: ['ARP', 'IPv4', 'IPv6', 'LLDP'], correct: 1, explain: '0x0800 IPv4, 0x0806 ARP, 0x86DD IPv6, 0x88CC isə LLDP üçündür.' },
  { q: 'Ethernet frame-in sonundakı FCS nə üçündür?', options: ['Şifrələmə', 'CRC-32 ilə ötürülmə xətalarını aşkar etmək', 'Frame-i ardıcıl nömrələmək', 'VLAN müəyyən etmək'], correct: 1, explain: 'FCS (Frame Check Sequence) CRC-32 qiymətidir. Qəbul edən tərəf onu yenidən hesablayır, uyğun gəlmirsə frame zədələnmiş sayılır və atılır.' },
  { q: 'Müasir telefonların Wi-Fi gizlilik rejimində istifadə etdiyi “randomized MAC” adətən nə ilə tanınır?', options: ['U/L biti 1 (locally administered) və I/G biti 0 (unicast)', 'Bütün bitləri 1', 'Həmişə 00:00:00 ilə başlayır', 'Multicast olur'], correct: 0, explain: 'Randomized MAC ünvanlar lokal təyin olunur (U/L=1) və unicast olur (I/G=0), yəni ilk baytın ikinci hex rəqəmi 2, 6, A və ya E olur. Lakin virtual maşınlar da eyni xüsusiyyəti daşıya bilər.' },
  { q: 'MAC ünvanı 01:00:5E ilə başlayırsa bu nəyi göstərir?', options: ['Cisco cihazı', 'IPv4 multicast üçün istifadə olunan MAC', 'Broadcast ünvanı', 'Locally administered ünvan'], correct: 1, explain: '01:00:5E prefiksi IPv4 multicast ünvanlarının MAC-a çevrilməsi üçün ayrılıb (RFC 1112). IPv6 multicast üçün isə 33:33 prefiksi istifadə olunur.' },
];

const shuffle = (arr, rng) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** 10 təsadüfi sual seçir və hər sualın variantlarını qarışdırır (düzgün cavab izlənir). */
export function buildQuiz(rng = Math.random, count = 10) {
  return shuffle(QUESTIONS, rng)
    .slice(0, count)
    .map((q) => {
      const order = shuffle(q.options.map((text, i) => ({ text, ok: i === q.correct })), rng);
      return { q: q.q, options: order.map((o) => o.text), correct: order.findIndex((o) => o.ok), explain: q.explain };
    });
}
