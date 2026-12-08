// Platformanın modul xəritəsi.
export const MODULE_GROUPS = [
  { id: 'core', label: 'Əsas' },
  { id: 'tools', label: 'MAC alətləri' },
  { id: 'analysis', label: 'Şəbəkə təhlili' },
  { id: 'lab', label: 'Şəbəkə laboratoriyası' },
  { id: 'security', label: 'Təhlükəsizlik və təhsil' },
];

const M = (id, group, label, icon, phase, description, ready = true) => ({ id, group, label, icon, phase, description, ready });

export const MODULES = [
  M('dashboard', 'core', 'Ana səhifə', '◈', 1, 'Platformaya ümumi baxış və sürətli analiz.'),
  M('intelligence', 'core', 'MAC Intelligence', '⌬', 1, 'MAC ünvanı üzrə tam texniki analiz, istehsalçı və təhlükəsizlik hesabatı.'),

  M('validator', 'tools', 'MAC Validator', '✓', 2, 'Format yoxlaması və təsnifat.'),
  M('generator', 'tools', 'MAC Generator', '⚙', 2, 'Seçilmiş xüsusiyyətlərə uyğun MAC yaratma.'),
  M('analyzer', 'tools', 'MAC Analyzer', '⌗', 2, '48 bitlik quruluşun bayt-bayt analizi.'),
  M('oui', 'tools', 'OUI Lookup', '⌕', 2, 'İstehsalçı axtarışı və Vendor Explorer.'),
  M('converter', 'tools', 'MAC Converter', '⇄', 2, 'Colon, Hyphen və Dot formatları.'),
  M('comparison', 'tools', 'MAC Comparison', '≋', 2, 'İki ünvanın bit səviyyəsində müqayisəsi.'),
  M('batch', 'tools', 'Batch Analyzer', '▤', 2, 'Çoxlu ünvanın eyni anda analizi.'),
  M('structure', 'tools', 'MAC Structure', '▥', 2, '48 bitlik quruluşun interaktiv izahı.'),
  M('macvsip', 'tools', 'MAC vs IP', '⇅', 2, 'MAC və IP ünvanlarının müqayisəsi.'),

  M('ethernet', 'analysis', 'Ethernet Frame Analyzer', '▭', 3, 'HEX frame təhlili.', false),
  M('arp', 'analysis', 'ARP Analyzer', '⇋', 3, 'ARP Request/Reply analizi və simulyatoru.', false),
  M('mactable', 'analysis', 'MAC Address Table', '☰', 3, 'Switch MAC cədvəli analizi.', false),
  M('interfaces', 'analysis', 'Interface Inspector', '⎔', 3, 'Şəbəkə interfeysləri (lokal agent ilə).', false),
  M('packet', 'analysis', 'Packet Visualizer', '▦', 3, 'Paket strukturunun vizual izahı.', false),

  M('simulator', 'lab', 'Network Simulator', '◉', 4, '3 PC + Switch simulyasiyası.', false),
  M('topology', 'lab', 'Topology Builder', '⬡', 4, 'Öz virtual şəbəkənizi qurun.', false),
  M('spoofing', 'lab', 'Spoofing Simulator', '☍', 4, 'Virtual MAC dəyişmə simulyasiyası.', false),
  M('timeline', 'lab', 'Event Timeline', '⏱', 4, 'Şəbəkə hadisələrinin zaman xətti.', false),

  M('scanner', 'security', 'Security Scanner', '⛨', 5, 'MAC təhlükəsizlik skaneri.', false),
  M('assistant', 'security', 'AI Network Assistant', '✦', 5, 'Süni intellekt köməkçisi.', false),
  M('test', 'security', 'Knowledge Test', '?', 5, '10 suallıq interaktiv test.', false),
  M('learning', 'security', 'Learning Mode', '✎', 5, 'Addım-addım dərs rejimi.', false),
];

export const getModule = (id) => MODULES.find((m) => m.id === id);
export const isReady = (id) => !!getModule(id)?.ready;

export const PHASES = {
  1: 'Mərhələ 1 – MAC Intelligence',
  2: 'Mərhələ 2 – MAC Tools',
  3: 'Mərhələ 3 – Network Analysis',
  4: 'Mərhələ 4 – Network Laboratory',
  5: 'Mərhələ 5 – Security və AI',
};
