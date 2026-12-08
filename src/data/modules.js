// Platformanın modul xəritəsi. `ready: false` olan modullar sonrakı mərhələlərdə hazırlanır.
export const MODULE_GROUPS = [
  { id: 'core', label: 'Əsas' },
  { id: 'tools', label: 'MAC alətləri' },
  { id: 'analysis', label: 'Şəbəkə təhlili' },
  { id: 'lab', label: 'Şəbəkə laboratoriyası' },
  { id: 'security', label: 'Təhlükəsizlik və təhsil' },
];

export const MODULES = [
  { id: 'dashboard', group: 'core', label: 'Ana səhifə', short: 'Dashboard', icon: '◈', ready: true, phase: 1, description: 'Platformaya ümumi baxış və sürətli analiz.' },
  { id: 'intelligence', group: 'core', label: 'MAC Intelligence', short: 'Intelligence', icon: '⌬', ready: true, phase: 1, description: 'MAC ünvanı üzrə tam texniki analiz, istehsalçı və təhlükəsizlik hesabatı.' },

  { id: 'validator', group: 'tools', label: 'MAC Validator', icon: '✓', ready: false, phase: 2, description: 'Format yoxlaması və təsnifat.' },
  { id: 'generator', group: 'tools', label: 'MAC Generator', icon: '⚙', ready: false, phase: 2, description: 'Seçilmiş xüsusiyyətlərə uyğun MAC yaratma.' },
  { id: 'analyzer', group: 'tools', label: 'MAC Analyzer', icon: '⌗', ready: false, phase: 2, description: '48 bitlik quruluşun bayt-bayt analizi.' },
  { id: 'oui', group: 'tools', label: 'OUI Lookup', icon: '⌕', ready: false, phase: 2, description: 'İstehsalçı axtarışı və Vendor Explorer.' },
  { id: 'converter', group: 'tools', label: 'MAC Converter', icon: '⇄', ready: false, phase: 2, description: 'Colon, Hyphen və Dot formatları.' },
  { id: 'comparison', group: 'tools', label: 'MAC Comparison', icon: '≋', ready: false, phase: 2, description: 'İki ünvanın bit səviyyəsində müqayisəsi.' },
  { id: 'batch', group: 'tools', label: 'Batch Analyzer', icon: '▤', ready: false, phase: 2, description: 'Çoxlu ünvanın eyni anda analizi.' },

  { id: 'ethernet', group: 'analysis', label: 'Ethernet Frame Analyzer', icon: '▭', ready: false, phase: 3, description: 'HEX frame təhlili.' },
  { id: 'arp', group: 'analysis', label: 'ARP Analyzer', icon: '⇋', ready: false, phase: 3, description: 'ARP Request/Reply analizi.' },
  { id: 'interfaces', group: 'analysis', label: 'Interface Inspector', icon: '⎔', ready: false, phase: 3, description: 'Şəbəkə interfeysləri (lokal agent ilə).' },
  { id: 'packet', group: 'analysis', label: 'Packet Visualizer', icon: '▦', ready: false, phase: 3, description: 'Paket strukturunun vizual izahı.' },

  { id: 'simulator', group: 'lab', label: 'Network Simulator', icon: '◉', ready: false, phase: 4, description: '3 PC + Switch simulyasiyası.' },
  { id: 'topology', group: 'lab', label: 'Topology Builder', icon: '⬡', ready: false, phase: 4, description: 'Öz virtual şəbəkənizi qurun.' },
  { id: 'spoofing', group: 'lab', label: 'Spoofing Simulator', icon: '☍', ready: false, phase: 4, description: 'Virtual MAC dəyişmə simulyasiyası.' },
  { id: 'timeline', group: 'lab', label: 'Event Timeline', icon: '⏱', ready: false, phase: 4, description: 'Şəbəkə hadisələrinin zaman xətti.' },

  { id: 'scanner', group: 'security', label: 'Security Scanner', icon: '⛨', ready: false, phase: 5, description: 'MAC təhlükəsizlik skaneri.' },
  { id: 'assistant', group: 'security', label: 'AI Network Assistant', icon: '✦', ready: false, phase: 5, description: 'Süni intellekt köməkçisi.' },
  { id: 'test', group: 'security', label: 'Knowledge Test', icon: '?', ready: false, phase: 5, description: '10 suallıq interaktiv test.' },
  { id: 'learning', group: 'security', label: 'Learning Mode', icon: '✎', ready: false, phase: 5, description: 'Addım-addım dərs rejimi.' },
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
