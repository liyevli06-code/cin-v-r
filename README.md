# MAC ADDRESS TOOLKIT

MAC ünvanları üzrə Network Intelligence platforması. Stek: React + Vite + GSAP/ScrollTrigger + Lenis, sadə CSS (başqa UI/animasiya kitabxanası yoxdur).

## İşə salma
```bash
npm install
npm run dev      # inkişaf (http://localhost:5173)
npm run build    # istehsal (Vercel-ə hazırdır)
npm test         # vahid testlər (node --test)
```

## Modullar (24)
- **Əsas**: Dashboard, MAC Intelligence (Overview, Hardware, Manufacturer, Security, Network, OUI Database, History, PDF/JSON/CSV ixrac).
- **MAC alətləri**: Generator, Validator, Analyzer, OUI Lookup, Converter, Comparison, Batch Analyzer, MAC Structure, MAC vs IP.
- **Şəbəkə təhlili**: Ethernet Frame Analyzer, ARP Analyzer (+ARP Simulator), MAC Address Table, Interface Inspector, Packet Visualizer.
- **Şəbəkə laboratoriyası** (hamısı SİMULYASİYA): Network Simulator, Topology Builder, Spoofing Simulator, Event Timeline.
- **Təhlükəsizlik və təhsil**: Security Scanner, AI Assistant, Knowledge Test, Learning Mode.

## Real məlumat və simulyasiya
- **OUI**: IEEE Registration Authority (MA-L/MA-M/MA-S), `oui-data` paketinin JSON surəti. Yeniləmək: `node scripts/build-oui.mjs <oui-data/index.json> <versiya> <tarix>`.
- **ARP / switch cədvəli** yalnız istifadəçinin yapışdırdığı mətndir. Brauzer real şəbəkə məlumatı oxuya bilmir. Nümunələr və laboratoriya nəticələri həmişə «SİMULYASİYA» etiketi daşıyır.
- **Interface Inspector** real interfeys məlumatını yalnız lokal agentdən alır: `node agent/interface-agent.mjs` (127.0.0.1, token tələb edir, yalnız oxuyur). Agent işləmirsə, səbəb açıq göstərilir.

## AI Assistant
API açarı **yalnız server tərəfində** saxlanılır (`/api/chat`, Vercel serverless funksiyası; lokalda Vite middleware).
- Vercel: Project Settings → Environment Variables: `ANTHROPIC_API_KEY` (istəyə bağlı `ANTHROPIC_MODEL`).
- Lokal: `.env.example` faylını `.env` kimi kopyalayın.
- Açar yoxdursa, köməkçi açıq «konfiqurasiya olunmayıb» mesajı göstərir, qalan sayt işləyir. `VITE_` prefiksi ilə açar yazmayın.

## Vercel
Framework: Vite, build `npm run build`, çıxış `dist`. `api/` qovluğu avtomatik serverless funksiya kimi yerləşdirilir.
