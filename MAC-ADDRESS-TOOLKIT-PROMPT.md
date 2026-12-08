# MAC ADDRESS TOOLKIT – PROFESSIONAL NETWORK INTELLIGENCE PLATFORM

Sıfırdan və ya mövcud layihənin strukturunu qoruyaraq peşəkar, müasir, tam funksional **MAC ADDRESS TOOLKIT** adlı veb-platforma hazırla.

Bu layihə universitet təqdimatı üçün hazırlanır. Məqsəd sadəcə MAC ünvanlarını yoxlayan sayt yaratmaq deyil. Məqsəd MAC ünvanları haqqında geniş texniki məlumat toplayan, analiz edən, təhlükəsizlik xüsusiyyətlərini araşdıran və real şəbəkə əməliyyatlarını interaktiv şəkildə nümayiş etdirən professional Network Engineering platforması yaratmaqdır.

Layihə həm vizual, həm də texniki baxımdan yüksək keyfiyyətli olmalıdır.

Bütün interfeys Azərbaycan dilində hazırlanmalıdır.

# 1. MƏCBURİ TEXNOLOGİYALAR VƏ QURAŞDIRMA QAYDALARI

Layihəni yalnız aşağıdakı texnologiyalarla hazırla:

- React
- Vite
- GSAP
- GSAP ScrollTrigger
- Lenis
- React Bits (reactbits.dev)
- Sadə CSS

**QADAĞANDIR:**

- Tailwind CSS
- Bootstrap
- Material UI
- Ant Design
- Framer Motion
- AOS
- Three.js
- Styled Components
- Emotion
- Digər UI və animasiya kitabxanaları
- React Bits komponentlərinin əlavə paket tələb edən variantları

Yalnız tələb olunan paketləri quraşdır:

```bash
npm create vite@latest mac-address-toolkit -- --template react
cd mac-address-toolkit
npm install react react-dom vite gsap lenis
npm run dev
```

React Bits komponentlərini hazır kodları əsasında layihəyə kopyala və uyğunlaşdır.

Əgər komponent əlavə paket tələb edirsə, həmin komponentdən istifadə etmə. Əlavə paket tələb etməyən alternativ seç.

## 1.1 Layihə strukturu

Əvvəlcə layihənin strukturunu hazırla.

Təklif olunan struktur:

```text
mac-address-toolkit/
│
├── public/
│   └── data/
│       └── oui-database.json
│
├── src/
│   ├── components/
│   │   ├── reactbits/
│   │   ├── Navbar/
│   │   ├── Sidebar/
│   │   ├── Dashboard/
│   │   ├── MACValidator/
│   │   ├── MACGenerator/
│   │   ├── MACAnalyzer/
│   │   ├── MACIntelligence/
│   │   ├── OUILookup/
│   │   ├── MACConverter/
│   │   ├── MACComparison/
│   │   ├── BatchAnalyzer/
│   │   ├── MACStructure/
│   │   ├── MACvsIP/
│   │   ├── NetworkSimulator/
│   │   ├── EthernetAnalyzer/
│   │   ├── ARPAnalyzer/
│   │   ├── SpoofingSimulator/
│   │   ├── SecurityScanner/
│   │   ├── TopologyBuilder/
│   │   ├── InterfaceInspector/
│   │   ├── AI Assistant/
│   │   ├── KnowledgeTest/
│   │   └── ReportExport/
│   │
│   ├── hooks/
│   ├── utils/
│   │   ├── macUtils.js
│   │   ├── ouiUtils.js
│   │   ├── networkUtils.js
│   │   └── exportUtils.js
│   │
│   ├── data/
│   ├── styles/
│   ├── App.jsx
│   ├── App.css
│   ├── main.jsx
│   └── index.css
│
├── package.json
└── index.html
```

Lazım olduqda strukturu genişləndirə bilərsən. Hər komponentin öz `.jsx` və `.css` faylı olmalıdır.

# 2. ANİMASİYA VƏ SCROLL SİSTEMİ

Layihənin animasiya sistemi GSAP və Lenis üzərində qurulmalıdır.

### 2.1 Lenis inteqrasiyası

Lenis-i yalnız bir dəfə App səviyyəsində qur.

Aşağıdakı inteqrasiya qaydalarına əməl et:

- Lenis bütün sayt üçün vahid smooth scrolling təmin etsin.
- GSAP ScrollTrigger ilə inteqrasiya olunsun.
- `ScrollTrigger.update` Lenis scroll hadisəsinə bağlansın.
- `gsap.ticker` vasitəsilə sinxronlaşdırılsın.
- `gsap.ticker.lagSmoothing(0)` istifadə edilsin.
- Komponent unmount olduqda bütün event listener-lər və ticker callback-ləri təmizlənsin.

### 2.2 GSAP animasiyaları

Bütün scroll animasiyaları yalnız GSAP ScrollTrigger ilə həyata keçirilsin.

- Section reveal animasiyaları.
- Kartların görünmə effektləri.
- Mətn animasiyaları.
- Dashboard elementlərinin daxilolma effektləri.
- Parallax effektləri.
- Scroll əsaslı keçidlər.
- Hero animasiyaları.

Animasiya üçün `gsap.context()` istifadə et və cleanup həyata keçir.

React komponentlərində animasiya lifecycle-ını düzgün idarə et. `useGSAP` və Framer Motion istifadə etmə.

### 2.3 React Bits komponentləri

Mətn animasiyaları, fon effektləri, kartlar, hover effektləri və digər hazır vizual effektlər üçün yalnız React Bits komponentlərindən istifadə et.

React Bits kodlarını:

`src/components/reactbits/`

qovluğuna yerləşdir.

Komponentlərin CSS-lərini də layihəyə uyğunlaşdır.

Əlavə paket tələb edən komponentləri istifadə etmə.

### 2.4 CSS qaydaları

- Hər komponentin ayrıca CSS faylı olsun.
- Ümumi dəyişənlər `index.css` daxilində saxlanılsın.
- Təkrar CSS minimuma endirilsin.
- Responsive dizayn təmin edilsin.
- Animasiya və hover effektləri optimallaşdırılsın.
- Heç bir əlavə CSS framework istifadə edilməsin.

# 3. DİZAYN VƏ VİZUAL KONSEPT

Sayt müasir Cybersecurity / Network Engineering atmosferində olmalıdır.

Dizayn xüsusiyyətləri:

- Tünd, professional fon.
- Mavi və bənövşəyi neon detalları.
- Glassmorphism elementləri.
- Professional dashboard.
- İnteraktiv statistika kartları.
- Şəbəkə xətləri və texnoloji fon elementləri.
- Yumşaq hover effektləri.
- GSAP ilə animasiyalı bölmələr.
- Müasir sidebar və navbar.
- Responsive interfeys.
- Səliqəli və oxunaqlı tipografiya.

Sayt adi admin panelinə bənzəməməlidir. Real cybersecurity proqramı təsiri yaratmalıdır.

# 4. MAC TOOLS

### 4.1 MAC Validator

- MAC ünvanının formatını yoxlasın.
- Yanlış formatları müəyyən etsin.
- EUI-48 formatını dəstəkləsin.
- Düzgün və yanlış nəticəni göstərsin.
- Unicast, Multicast və Broadcast təsnifatı aparsın.
- Universal və Locally Administered xüsusiyyətlərini müəyyən etsin.

### 4.2 MAC Generator

- Təsadüfi MAC ünvanı yaratsın.
- Unicast və Multicast seçimi olsun.
- Universal və Locally Administered seçimi olsun.
- Seçilmiş xüsusiyyətlərə uyğun düzgün MAC yaratsın.
- Ünvanı kopyalamaq mümkün olsun.

### 4.3 MAC Analyzer

- MAC ünvanını 6 bayta bölsün.
- 48 bitlik quruluşunu göstərsin.
- Binary və Hexadecimal qarşılığını göstərsin.
- OUI və cihaz identifikatorunu ayırsın.
- Hər baytın funksiyasını izah etsin.
- I/G və U/L bitlərini analiz etsin.

### 4.4 OUI Lookup

- İlk 3 bayta əsasən istehsalçını müəyyən etsin.
- IEEE OUI məlumat bazasından istifadə etsin.
- Lokal məlumat bazası alternativi olsun.
- İstehsalçı tapılmadıqda naməlum göstərilsin.
- Digər qeydiyyatlı OUI prefikslərini göstərə bilsin.
- Məlumat bazasının yenilənmə tarixini göstərsin.

### 4.5 MAC Converter

- Colon, Hyphen və Dot formatlarını dəstəkləsin.
- MAC ünvanlarını müxtəlif formatlara çevirsin.
- Nəticəni kopyalamaq mümkün olsun.

### 4.6 MAC Comparison

- İki MAC ünvanını müqayisə etsin.
- Eyni olub-olmadığını müəyyən etsin.
- Fərqli bit və baytları vizual göstərsin.
- OUI uyğunluğunu yoxlasın.

### 4.7 MAC Batch Analyzer

- Eyni anda çoxlu MAC ünvanı daxil etmək mümkün olsun.
- Ünvanları ayrı-ayrılıqda analiz etsin.
- Nəticələri cədvəldə göstərsin.
- Təkrarlanan MAC ünvanlarını aşkarlasın.
- CSV və JSON ixracı olsun.

# 5. MAC INTELLIGENCE – ADVANCED ANALYSIS SYSTEM

Bu modul layihənin əsas prioritetidir.

İstifadəçi MAC ünvanı daxil etdikdə sistem həmin ünvan haqqında əldə edilə bilən bütün texniki məlumatları toplasın, analiz etsin və professional hesabat hazırlasın.

### 5.1 MAC Identity

- Tam MAC ünvanı.
- OUI prefiksi.
- İstehsalçı adı.
- EUI-48 uyğunluğu.
- Ünvan formatı.
- İlk və son bayt.
- IEEE qeydiyyat məlumatları.
- OUI qeydiyyat növü.

### 5.2 Hardware Analysis

- 48 bitlik Binary qarşılığı.
- Hexadecimal qarşılığı.
- 6 baytın ayrıca analizi.
- İlk 24 bitin OUI hissəsi.
- Son 24 bitin cihaz identifikatoru hissəsi.
- I/G bit analizi.
- U/L bit analizi.
- Unicast / Multicast təsnifatı.
- Universal / Locally Administered təsnifatı.
- Xüsusi MAC ünvanlarının aşkarlanması.

### 5.3 Manufacturer Intelligence

- İstehsalçının adı.
- IEEE qeydiyyat məlumatları.
- İstehsalçıya aid digər OUI prefiksləri.
- OUI qeydiyyat tipi.
- Məlumat bazasının yenilənmə tarixi.
- Naməlum istehsalçıların düzgün göstərilməsi.

### 5.4 Security Analysis

- Locally Administered aşkarlanması.
- Multicast aşkarlanması.
- Broadcast aşkarlanması.
- Randomized MAC xüsusiyyətlərinin analizi.
- MAC format anomaliyaları.
- Təkrarlanan MAC ünvanlarının aşkarlanması.
- Şübhəli xüsusiyyətlərin müəyyənləşdirilməsi.
- Təhlükəsizlik hesabatı.

Hər yoxlama üçün nəticə, izah və aşkarlanma səbəbi göstərilsin.

Təkcə MAC ünvanına əsasən spoofing və ya cihazın təhlükəyə məruz qalması sübut edilməməlidir.

### 5.5 Network Intelligence

İstifadəçinin təqdim etdiyi şəbəkə məlumatları əsasında:

- MAC və IP uyğunluğu.
- ARP cədvəlinin analizi.
- Şəbəkə interfeyslərinin məlumatları.
- Switch MAC Address Table analizi.
- Təkrarlanan MAC ünvanlarının aşkarlanması.
- MAC ünvanının Switch portunda öyrənilməsinin göstərilməsi.

Real şəbəkə məlumatı ilə simulyasiya məlumatını fərqləndir.

# 6. MAC INTELLIGENCE DASHBOARD

Analiz nəticələri professional dashboard-da göstərilsin.

Bölmələr:

1. Overview.
2. Hardware Details.
3. Manufacturer.
4. Security Report.
5. Network Information.
6. OUI Database.
7. Analysis History.
8. Export Report.

Hər bölmə istifadəçinin daxil etdiyi MAC ünvanına uyğun dinamik məlumat göstərsin.

# 7. MAC STRUCTURE

- 48 bitlik MAC quruluşunu vizual göstər.
- OUI və cihaz identifikatorunu fərqləndir.
- I/G və U/L bitlərini ayrıca göstər.
- Bitlərin üzərinə klik etdikdə izah açılsın.
- GSAP ilə animasiyalı izah sistemi yarat.
- Hər bitin funksiyasını öyrədən interaktiv sistem hazırla.

# 8. MAC VS IP

MAC və IP ünvanlarını vizual müqayisə et.

- OSI modellərindəki rolları.
- MAC və IP fərqləri.
- Ünvanların təyinatı.
- Şəbəkədə istifadə qaydaları.
- Real texniki müqayisə.
- Praktiki nümunələr.

# 9. NETWORK SIMULATOR

İnteraktiv şəbəkə simulyatoru yarat.

Ekranda 3 kompüter və 1 Switch olsun.

- Hər kompüterin fərqli MAC və IP ünvanı olsun.
- Göndərən və qəbul edən kompüteri seçmək mümkün olsun.
- Məlumat göndərmə funksiyası olsun.
- Ethernet Frame animasiyası göstərilsin.
- Switch-in MAC Address Table yaratması nümayiş etdirilsin.
- Switch-in MAC öyrənmə prosesi göstərilsin.
- Unicast və Broadcast davranışları fərqli animasiya ilə göstərilsin.
- MAC cədvəli əməliyyat zamanı dəyişsin.
- Reset düyməsi olsun.
- Əməliyyatlar addım-addım izah edilsin.

# 10. ETHERNET FRAME ANALYZER

İstifadəçi Ethernet Frame məlumatı daxil edə və ya HEX formatında məlumat yükləyə bilsin.

Analiz ediləcək hissələr:

- Destination MAC.
- Source MAC.
- EtherType.
- Payload.
- FCS.

Frame düzgün parse edilsin. Natamam və etibarsız məlumatlar göstərilsin.

# 11. ARP ANALYZER

- ARP məlumatlarını analiz et.
- ARP Request və ARP Reply fərqini göstər.
- Sender MAC və Target MAC məlumatlarını ayır.
- Sender IP və Target IP məlumatlarını göstər.
- ARP Cache cədvəlini nümayiş etdir.
- ARP Simulator ilə inteqrasiya et.

# 12. MAC SPOOFING SIMULATOR

Real kompüterin MAC ünvanını dəyişdirmədən virtual simulyasiya yarat.

- Virtual cihaz seçimi.
- Mövcud MAC ünvanı.
- Yeni virtual MAC ünvanı.
- Əvvəlki və sonrakı vəziyyətin müqayisəsi.
- Dəyişiklik tarixçəsi.
- Switch MAC cədvəlinə təsirinin simulyasiyası.

# 13. MAC SECURITY SCANNER

- MAC formatının yoxlanılması.
- Unicast və Multicast analizi.
- Universal və Local analizi.
- Broadcast aşkarlanması.
- MAC təkrarlarının yoxlanılması.
- Şübhəli xüsusiyyətlərin müəyyənləşdirilməsi.
- Təhlükəsizlik hesabatı.

Sübut olunmamış riskləri real təhlükə kimi təqdim etmə.

# 14. NETWORK TOPOLOGY BUILDER

İstifadəçi özü virtual şəbəkə qura bilsin.

- Kompüter əlavə et.
- Switch əlavə et.
- Router əlavə et.
- Cihazları birləşdir.
- MAC və IP ünvanlarını təyin et.
- Cihazları sil və yerləşdir.
- Şəbəkəni işə sal.
- Cihazlar arasında məlumat göndər.
- Şəbəkə topologiyasını yadda saxla.

# 15. NETWORK INTERFACE INSPECTOR

İstifadəçinin kompüterindəki şəbəkə interfeyslərini göstər.

- İnterfeys adı.
- MAC ünvanı.
- IP ünvanı.
- İnterfeys vəziyyəti.
- Aktiv və deaktiv bağlantılar.

Brauzer məhdudiyyətlərinə görə lokal agent və ya ayrıca backend mexanizmi nəzərdə tut. Adi JavaScript-in əldə edə bilmədiyi məlumatları real kimi göstərmə.

# 16. MAC ADDRESS HISTORY

- Əvvəl analiz edilmiş MAC ünvanlarını saxla.
- Tarix və saat göstər.
- Əvvəlki analizləri yenidən aç.
- Tarixçəni sil.
- Əvvəlki analizlərlə müqayisə apar.

# 17. REPORT EXPORT

- PDF hesabat.
- JSON məlumatları.
- CSV cədvəli.

Hesabatda MAC ünvanı, istehsalçı, texniki analiz, təhlükəsizlik nəticələri və məlumat mənbələri göstərilsin.

İxrac funksiyaları həqiqətən işləsin.

# 18. KNOWLEDGE TEST

MAC ünvanları haqqında 10 suallıq interaktiv test yarat.

- Xal sistemi.
- Düzgün və yanlış cavab bildirişi.
- Nəticə ekranı.
- Yenidən başlama.
- Düzgün cavabların izahı.
- Sualların təsadüfi sıralanması.

# 19. AI NETWORK ASSISTANT

Sayta süni intellekt köməkçisi əlavə et.

İstifadəçi MAC, Ethernet, Switch, ARP, OUI və şəbəkə təhlükəsizliyi haqqında sərbəst suallar verə bilsin.

AI:

- Sərbəst sualları başa düşsün.
- Texniki cavablar versin.
- MAC Intelligence nəticələrini izah etsin.
- İstifadəçinin analiz nəticələri ilə bağlı suallarını cavablandırsın.
- Hazır sual siyahısı ilə məhdudlaşmasın.
- Azərbaycan dilində cavab versin.
- Söhbət kontekstini nəzərə alsın.

API açarlarını frontend kodunda saxlama. Təhlükəsiz server-side inteqrasiya qur. API olmadıqda bunu açıq bildir.

# 20. ƏLAVƏ PEŞƏKAR FUNKSİYALAR

Platformanın imkanlarını daha da genişləndirmək üçün aşağıdakı funksiyaları da nəzərdə tut:

### 20.1 MAC Vendor Database Explorer

- İstehsalçıları axtarmaq.
- OUI prefikslərini araşdırmaq.
- İstehsalçıya aid OUI qeydlərini göstərmək.
- Lokal IEEE məlumat bazası ilə işləmək.

### 20.2 Packet Visualizer

- Ethernet paketinin strukturunu vizual göstərmək.
- Header və Payload hissələrini fərqləndirmək.
- Paket məlumatlarını addım-addım izah etmək.

### 20.3 Network Event Timeline

- Şəbəkə əməliyyatlarının tarixçəsi.
- MAC öyrənmə hadisələri.
- Frame göndərilmə hadisələri.
- ARP sorğuları.
- Simulyasiya hadisələrinin zaman xətti.

### 20.4 Learning Mode

- MAC ünvanlarını addım-addım öyrədən dərs rejimi.
- İnteraktiv nümunələr.
- Vizual izahlar.
- Kiçik yoxlama tapşırıqları.

# 21. TEXNİKİ KEYFİYYƏT TƏLƏBLƏRİ

1. Bütün düymələr işlək olmalıdır.
2. Heç bir bölmə boş və dekorativ qalmamalıdır.
3. Bütün formalar real nəticə qaytarmalıdır.
4. Məlumat tapılmadıqda naməlum göstərilməlidir.
5. Real məlumat və simulyasiya məlumatı fərqləndirilməlidir.
6. Kod komponentlərə bölünməlidir.
7. Hər komponentin ayrıca CSS faylı olmalıdır.
8. Kod təkrarı minimuma endirilməlidir.
9. Bütün funksiyalar bir-biri ilə inteqrasiya olunmalıdır.
10. Responsive dizayn qorunmalıdır.
11. OUI üçün IEEE məlumat bazasından istifadə edilməlidir.
12. Xətalar düzgün idarə edilməlidir.
13. Vercel deployment mümkün olmalıdır.
14. API açarları frontend-də saxlanılmamalıdır.
15. Lazımsız kitabxanalardan istifadə edilməməlidir.
16. GSAP animasiyalarında cleanup mütləq olmalıdır.
17. Lenis yalnız bir dəfə qurulmalıdır.
18. ScrollTrigger ilə Lenis sinxron işləməlidir.

# 22. LAYİHƏNİN MƏRHƏLƏLİ HAZIRLANMASI – ÇOX VACİB

Bütün layihəni bir dəfəyə hazırlamağa çalışma. Layihəni mərhələlərə böl və hər mərhələni tam işlək vəziyyətə gətirdikdən sonra növbəti mərhələyə keç.

### Mərhələ 1 – MAC Intelligence

- İlk olaraq MAC Intelligence modulunu hazırla.
- Bütün analiz funksiyalarını işlək vəziyyətə gətir.
- IEEE OUI məlumat bazasını inteqrasiya et.
- Analiz nəticələrinin düzgünlüyünü yoxla.
- Bütün nəticələrin real məlumatlara əsaslandığını test et.
- Dashboard-u tamamla.

### Mərhələ 2 – MAC Tools

- Validator.
- Generator.
- Analyzer.
- Converter.
- Comparison.
- Batch Analyzer.

Bütün funksiyaları test et.

### Mərhələ 3 – Network Analysis

- Ethernet Frame Analyzer.
- ARP Analyzer.
- Network Interface Inspector.
- MAC Address Table.
- Packet Visualizer.

### Mərhələ 4 – Network Laboratory

- Network Simulator.
- Network Topology Builder.
- MAC Spoofing Simulator.
- Network Event Timeline.

### Mərhələ 5 – Security və AI

- MAC Security Scanner.
- AI Network Assistant.
- Knowledge Test.
- Learning Mode.

### Mərhələ 6 – Yekunlaşdırma

- Bütün modulları inteqrasiya et.
- Dizayn və responsive uyğunluğu yoxla.
- Bütün düymələri və funksiyaları test et.
- Xətaları aradan qaldır.
- PDF, JSON və CSV ixracını yoxla.
- GSAP və Lenis animasiyalarını yoxla.
- Vercel deployment üçün hazırla.

# 23. İCRA QAYDASI VƏ LAYİHƏNİN QORUNMASI

İşə başlamazdan əvvəl mövcud layihənin fayl strukturunu, package.json faylını və istifadə olunan texnologiyaları analiz et.

Əgər layihə artıq mövcuddursa:

- Mövcud kodu səbəbsiz silmə.
- Mövcud komponentləri yoxlamadan yenisini yaratma.
- Mövcud dizayn sistemini qorumaqla təkmilləşdir.
- Eyni funksiyanı təkrar yaratma.
- Əvvəlki işlək modulları pozma.

Hər mərhələnin sonunda:

1. Kodları yoxla.
2. Funksional testlər apar.
3. Mövcud xətaları düzəlt.
4. Əvvəlki modulların işləkliyini yoxla.
5. Görülən işlər haqqında qısa hesabat təqdim et.
6. Növbəti mərhələyə keç.

İşləməyən funksiyanı hazır kimi təqdim etmə.

Əgər layihənin həcminə görə bir cavabda tamamlamaq mümkün deyilsə, işi dayandırmadan mərhələli şəkildə davam etdir. Mövcud faylları və kod strukturunu qoru.

**ƏSAS PRIORİTET:** MAC Intelligence modulunun keyfiyyəti və düzgün işləməsi bütün digər modullardan daha vacibdir.

# 24. YEKUN MƏQSƏD

MAC ADDRESS TOOLKIT sadəcə MAC ünvanını yoxlayan sayt deyil.

Bu, MAC ünvanları üzrə geniş texniki məlumat toplayan, istehsalçını müəyyənləşdirən, hardware xüsusiyyətlərini analiz edən, təhlükəsizlik yoxlaması aparan, şəbəkə məlumatlarını araşdıran və interaktiv Network Laboratory təqdim edən professional Network Intelligence platforması olmalıdır.

Vizual olaraq müasir Cybersecurity platforması təsiri yaratmalı, texniki baxımdan düzgün işləməli və universitet təqdimatında nümayiş etdiriləcək səviyyədə hazırlanmalıdır.

**İLK TAPŞIRIQ:** Əvvəlcə layihənin strukturunu analiz et, quraşdırma əmrlərini və əsas faylları hazırla. Sonra Mərhələ 1 – MAC Intelligence modulunun hazırlanmasına başla. Bütün layihəni birdən yaratmağa çalışma.