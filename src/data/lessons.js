// Learning Mode: addım-addım dərslər. demo sahəsi hansı interaktiv nümunənin göstəriləcəyini bildirir.
export const LESSONS = [
  {
    id: 'what',
    title: '1. MAC ünvanı nədir?',
    demo: 'bits',
    body: [
      'MAC (Media Access Control) ünvanı şəbəkə interfeysinə (Ethernet kartı, Wi-Fi adapteri) verilən 48 bitlik (6 baytlıq) identifikatordur. Adətən 6 hex bayt kimi yazılır: 3C:5A:B4:12:34:56.',
      'Switch-lər MAC ünvanlarına əsasən frame-ləri düzgün cihaza göndərir. Buna görə MAC ünvanı OSI modelinin 2-ci qatının (Data Link) ünvanıdır.',
      'Aşağıda ünvanı dəyişin: hər bayt 8 bitə açılır. Bitlərə klikləyin və izaha baxın.',
    ],
    task: { q: 'Bir MAC ünvanında neçə bayt var?', options: ['4', '6', '8', '16'], correct: 1, explain: '48 bit ÷ 8 = 6 bayt.' },
  },
  {
    id: 'igul',
    title: '2. I/G və U/L bitləri',
    demo: 'igul',
    body: [
      'İlk baytın iki xüsusi biti var. I/G biti (ən sağdakı) ünvanın tək cihaza (unicast, 0) yoxsa qrupa (multicast/broadcast, 1) aid olduğunu bildirir.',
      'U/L biti (sağdan ikinci) ünvanın IEEE-nin təyin etdiyi qlobal (0) yoxsa lokal təyin olunmuş (1) olduğunu göstərir.',
      'Aşağıdakı iki düyməni dəyişin və ilk baytın, təsnifatın necə dəyişdiyinə baxın.',
    ],
    task: { q: 'İlk bayt 0x02 olan ünvan necə təsnif olunur?', options: ['Unicast, universal', 'Unicast, locally administered', 'Multicast, universal', 'Broadcast'], correct: 1, explain: '0x02 = 00000010: I/G = 0 (unicast), U/L = 1 (locally administered).' },
  },
  {
    id: 'oui',
    title: '3. OUI və istehsalçı',
    demo: 'oui',
    body: [
      'Ünvanın ilk 24 biti OUI adlanır. IEEE bu prefiksləri istehsalçılara satır/verir və açıq reyestrdə saxlayır. Ona görə ünvana baxıb cihazın istehsalçısını təxmin etmək mümkündür.',
      'Lakin lokal təyin olunmuş (U/L=1) ünvanlarda OUI istehsalçını bildirmir və istənilən proqram ünvanı dəyişə bilər. OUI yalnız göstəricidir, sübut deyil.',
      'Aşağıya 6 hex simvollu prefiks daxil edib IEEE bazasında axtarın.',
    ],
    task: { q: 'Locally administered ünvanın OUI-si nəyi göstərir?', options: ['Həmişə real istehsalçını', 'İstehsalçını müəyyən etmir', 'Həmişə VMware-i', 'IP ünvanı'], correct: 1, explain: 'U/L=1 olduqda ünvan istehsalçının OUI-si ilə yaradılmayıb, buna görə OUI axtarışı istehsalçını göstərmir.' },
  },
  {
    id: 'switch',
    title: '4. Switch MAC öyrənməsi',
    demo: 'switch',
    body: [
      'Switch başlanğıcda cihazların harada olduğunu bilmir. Hər gələn frame-in source MAC ünvanını giriş portu ilə cədvələ yazır (öyrənir).',
      'Hədəf MAC cədvəldə varsa frame yalnız həmin porta göndərilir (unicast forward). Yoxdursa, və ya hədəf broadcast-dırsa, frame giriş portundan başqa bütün portlara yayılır (flood).',
      '«PC1 → PC2 ping» düyməsini basın: ilk dəfə flood, ikinci dəfə unicast olur. Cədvəlin dəyişməsinə baxın.',
    ],
    task: { q: 'Switch hədəf MAC-ı cədvəldə tapmasa nə edir?', options: ['Atır', 'Giriş portundan başqa bütün portlara yayır', 'Yalnız routerə göndərir', 'Cədvəli silir'], correct: 1, explain: 'Naməlum unicast frame flood olunur. Cavab gəldikdə switch cavab verənin MAC-ını da öyrənir.' },
  },
  {
    id: 'arp',
    title: '5. ARP: IP-dən MAC-a',
    demo: 'arp',
    body: [
      'Cihaz IP ünvanını bilir, amma frame göndərmək üçün hədəfin MAC ünvanı lazımdır. ARP Request (broadcast) bütün cihazlardan soruşur: «Bu IP kimindir?»',
      'IP-nin sahibi ARP Reply (unicast) ilə öz MAC ünvanını bildirir. Cavab cihazın ARP cache-ində saxlanılır və növbəti dəfə sorğu lazım olmur.',
      '«ARP-ı işlət» düyməsi PC1-in PC3-ün MAC-ını necə tapdığını göstərir.',
    ],
    task: { q: 'ARP Request hansı hədəf MAC ünvanı ilə göndərilir?', options: ['Hədəf cihazın MAC-ı', 'FF:FF:FF:FF:FF:FF (broadcast)', '00:00:00:00:00:00', 'Routerin MAC-ı'], correct: 1, explain: 'Hədəfin MAC-ı məlum olmadığı üçün ARP Request broadcast frame ilə göndərilir.' },
  },
  {
    id: 'frame',
    title: '6. Ethernet frame quruluşu',
    demo: 'frame',
    body: [
      'Ethernet frame-in başlığı 14 baytdır: 6 bayt hədəf MAC, 6 bayt mənbə MAC və 2 bayt EtherType (daxildəki protokol: 0x0800 IPv4, 0x0806 ARP). Sonra payload gəlir və sonda 4 baytlıq FCS (CRC-32) yerləşir.',
      'Aşağıda nümunə ARP frame bayt-bayt rənglənib. Hissələrin üzərinə klikləyin.',
    ],
    task: { q: 'Ethernet başlığı neçə baytdır (VLAN teqi olmadan)?', options: ['6', '12', '14', '18'], correct: 2, explain: '6 (destination) + 6 (source) + 2 (EtherType) = 14 bayt.' },
  },
];
