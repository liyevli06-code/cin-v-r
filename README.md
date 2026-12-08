# MAC ADDRESS TOOLKIT

MAC ünvanları üzrə Network Intelligence platforması (React + Vite + GSAP + Lenis, sadə CSS).

## İşə salma
```bash
npm install
npm run dev      # inkişaf
npm run build    # istehsal (Vercel-ə hazırdır)
npm test         # utils testləri
```

## Vəziyyət
- **Mərhələ 1 – MAC Intelligence: hazırdır** (Overview, Hardware, Manufacturer, Security, Network, OUI Database, History, Export PDF/JSON/CSV).
- Mərhələ 2–5 modulları (Validator, Generator, Simulator, Scanner, AI Assistant və s.) növbəti mərhələlərdə əlavə olunacaq; sidebar-da solğun göstərilir.

## Məlumat mənbələri
- **OUI**: IEEE Registration Authority (MA-L/MA-M/MA-S), `oui-data` paketinin JSON surəti. Yeniləmək üçün: `node scripts/build-oui.mjs <oui-data/index.json> <versiya> <tarix>`.
- **Şəbəkə məlumatı** (ARP, switch cədvəli) yalnız istifadəçinin yapışdırdığı mətndir. Brauzer real şəbəkə məlumatı əldə edə bilmir. Simulyasiya nümunələri həmişə «SİMULYASİYA» etiketi ilə göstərilir.
