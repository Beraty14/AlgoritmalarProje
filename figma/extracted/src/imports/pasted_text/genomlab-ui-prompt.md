# Google Stitch AI İçin GenomLab Kullanıcı Arayüzü (UI) Tasarım İstemi ve Şartnamesi

Bu belge, Google Stitch (2026) yapay zeka destekli UI tasarım aracına verilmek üzere hazırlanmış, eksiksiz ve detaylı bir yönlendirme (prompt) dosyasıdır. Bu dosya, sistemin tüm gereksinimlerini, sayfa yapılarını, tasarım dilini ve "vibe"ını (hissiyatını) Stitch AI'ın anlayacağı formatta detaylandırır.

---

## 1. Vibe Design & Tasarım Dili (Design Tokens)

Stitch AI, tasarımı oluştururken aşağıdaki genel "hissiyat" (vibe) ve tasarım jetonlarını (tokens) temel almalıdır:

*   **Genel Vibe:** "Premium, Klinik, Bilim Kurgu ama Gerçekçi (Sci-Fi Realism), Veri Yoğun ama Minimalist." Tasarım, kullanıcının laboratuvarda veya bir uzay gemisi medikal bölmesinde çalışıyormuş gibi hissetmesini sağlamalı, ancak profesyonel bir tıp yazılımının güvenilirliğini korumalıdır.
*   **Aesthetic (Estetik):** 2026'nın öne çıkan "Dark Glassmorphism" (Liquid Glass) trendi. Koyu arka planlar, bulanık (blur) yarı saydam paneller, derinlik algısı, ışık kırılmaları (refraction) ve elementlerin birbirine geçişleri.
*   **Renk Paleti (Color Tokens):**
    *   `--bg-deep`: `#050810` (Çok koyu, boşluk hissi veren gece mavisi/siyah)
    *   `--bg-panel`: `rgba(15, 20, 35, 0.4)` (Liquid Glass panel arka planı, yüksek blur)
    *   `--accent-primary`: `#00e5a0` (Neon Yeşil - Başarı, Eşleşme, Sağlıklı, Hedef)
    *   `--accent-secondary`: `#3b9eff` (Neon Mavi - Bilgi, İlerleme, Seçim, Normal)
    *   `--accent-danger`: `#ff4d6a` (Neon Kırmızı - Mutasyon, Yüksek Risk, Hata, Silme)
    *   `--accent-warning`: `#ffb020` (Neon Turuncu - Orta Risk, Bekleme, Uyarı)
    *   `--accent-purple`: `#8b5cf6` (Neon Mor - Yapay Zeka İşlemleri, Büyü/Karmaşık Algoritmalar)
    *   `--text-primary`: `#ffffff` (Saf beyaz, yüksek kontrast için)
    *   `--text-secondary`: `#94a3b8` (Mavimsi gri, ikincil metinler için)
*   **Tipografi (Typography):**
    *   Ana Başlıklar ve Arayüz: `Inter` veya `Outfit` (Modern, temiz, okunabilir).
    *   Veri, Dizi (DNA) ve Sayılar: `JetBrains Mono` veya `Fira Code` (Eşit aralıklı, bilimsel, teknik).
*   **Animasyon ve Etkileşim (Micro-animations):**
    *   Butonların ve panellerin üzerine gelindiğinde (hover) yumuşak bir ışık parlaması (glow).
    *   İşlem sırasında sürekli akan, taranan "Scanning Beam" (lazer tarama) efektleri.
    *   Veri yüklenirken sayıların sıfırdan yukarı doğru akıcı bir şekilde sayması (CountUp).

---

## 2. Genel Yerleşim (Master Layout)

Tüm sayfalar ortak bir iskelet üzerine oturmalıdır. Ekran üç ana bölgeye ayrılmalıdır:

### A. Sol Gezinme Menüsü (Sidebar Navigation)
*   **Tasarım:** İnce, yarı saydam, Liquid Glass efektiyle ayrılmış dikey menü.
*   **İçerik:**
    *   **Üst Logo Alanı:** "GenomLab" yazısı ve versiyon (v1.0 GRCh38).
    *   **Analiz Grubu:** "Dizi Analizi (🧬)", "BLAST Arama (🔍)", "BWA-MEM (📊)".
    *   **Veritabanı Grubu:** "ClinVar (🏥)".
    *   **Sistem Grubu:** "Sistem Logları (📝)", "Ayarlar & API (⚙️)".
    *   **Dinamik Menü Elemanı:** Eğer aktif bir analiz varsa, menüde "Pipeline Sonuçları (📋) [LIVE]" badge'i ile belirmeli.
    *   **Alt Durum (Footer):** Backend sunucu bağlantı durumu (Yeşil yanıp sönen nokta: Bağlı, Kırmızı: Bağlantı yok).

### B. Üst Bilgi Çubuğu (Topbar)
*   **Tasarım:** Sayfanın en üstünde yatay, ince bir bant.
*   **İçerik:** Geçerli sayfanın başlığı, breadcrumb (örn: Analiz / Dizi Analizi), saat, ve varsa aktif iş parçacıklarının (jobs) ilerleme durumunu gösteren minik bir gösterge.

### C. Ana Çalışma Alanı (Infinite Canvas / Workspace)
*   Tasarım: Sağ tarafı tamamen kaplayan, koyu arka plana sahip (`#050810`), içeriğin Liquid Glass paneller (kartlar) içinde sunulduğu bölge. Kaydırılabilir (scrollable) ve paneller arası boşlukların (gap) bol olduğu ferah bir alan.

---

## 3. Sayfa Sayfa UI Yönergeleri (Screens)

Stitch AI, aşağıdaki her bir görünümü (view) ayrı bir ekran tasarımı veya "State" olarak oluşturmalıdır.

### Sayfa 1: Sequence Input (Dizi Analizi ve Pipeline Giriş Ekranı)
Bu sayfa kullanıcının DNA verilerini girdiği ana analiz başlatma merkezidir.
*   **Sol Taraf (Giriş Paneli - Panel 1):**
    *   **Tab Sistemi:** Üç seçenekli geçiş (Metin | Dosya Yükle | 🔍 Otomatik). Aktif olan sekme belirgin olmalı.
    *   *Metin Modu:* İki adet büyük, monospace fontlu `<textarea>` (Sorgu Dizisi ve Referans Dizisi).
    *   *Dosya Yükle Modu:* Hasta DNA (FASTQ) ve Referans Genom (FASTA) için sürükle-bırak destekli dosya yükleme kutuları.
    *   *Otomatik Mod:* Tek dosya yükleme alanı (Hasta DNA). Üzerinde "Sistem, yerleşik referanslarla k-mer benzerlik analizi yaparak en uygun referansı otomatik bulur" yazan dikkat çekici mor/mavi tonlu bir bilgi kutusu.
*   **Sol Alt (Parametreler Paneli - Panel 2):**
    *   Hizalama algoritması seçici (Dropdown: Smith-Waterman vs Needleman-Wunsch).
    *   Match, Mismatch, Gap penalty için üçlü sayı giriş kutuları (yan yana).
    *   Gerçek Veri Modu anahtarı (Switch): Açık olduğunda NCBI ve ClinVar logoları hafifçe belirmeli.
    *   **Aksiyon Butonları:** "Sadece Hizalama" (İkincil) ve "⚡ Tam Pipeline Başlat" (Birincil, gradient, parlak). Butona basıldığında neon renkli bir ilerleme çubuğu (Progress Bar) panelin altına doğru genişlemeli.
*   **Sağ Taraf (Senaryolar ve Adımlar Panelleri):**
    *   Ön tanımlı senaryoları (Örn: HBB Orak Hücre, BRCA1 Kanser) içeren tıklanabilir liste kartları.
    *   Pipeline adımlarını gösteren minimalist bir "Stepper" (01 Hizalama, 02 Varyant Tespiti... şeklinde sıralı liste).

### Sayfa 2: Pipeline View (Kapsamlı Analiz Sonuçları Dashboard'u)
Bu sayfa, işlenen verinin gösterildiği "Sinematik Dashboard"dur. Karmaşık veriler görselleştirilmelidir.
*   **Üst Metrikler (Animated Metrics):**
    *   Yatay olarak dizilmiş 4 büyük kart: Hizalama Skoru, Kimlik Oranı (%), Toplam Varyant Sayısı, Çalışma Süresi (ms). Sayılar büyük ve parlak olmalı (örn. Eşleşme Oranı yeşil).
*   **Sekme Gezinmesi (Tabs):**
    *   Sayfa ortasında yatay menü: [Hizalama] [🧬 3D DNA] [DP Matrisi] [📊 Grafikler] [Varyantlar] [VCF] [ClinVar] [Risk Tahmini]
*   **Tab İçerikleri (Her biri ayrı tasarlanacak paneller):**
    *   **Hizalama Sekmesi:** Çok uzun DNA dizilerinin mutasyon bölgelerine göre gruplanmış pencereleri (Mutation Windows). Eşleşen harfler gri/beyaz, mutasyonlu (farklı) harfler kırmızı ve yeşil arka planlarla vurgulanmış monospace metinler.
    *   **🧬 3D DNA Sekmesi:** Ortasında karanlık uzay boşluğunda dönen 3 boyutlu bir DNA sarmalı modeli (WebGL Canvas). Mutasyon noktaları sarmal üzerinde parlayan kırmızı noktalar olarak işaretlenmeli. Yanında "DETECTED MUTATIONS" yazan bir legend.
    *   **📊 Grafikler (Sinematik Analiz):**
        *   Varyant Tip Dağılımı: Ortası boş, dönen parlak halkalara sahip Donut Chart (SNP, INS, DEL oranları).
        *   Gen Bazlı Risk Bar Chart: Aşağıdan yukarı doğru yükselen neon çubuklar.
        *   ML Karar Ağacı (Neural Net): Yapay zeka katmanlarını (Input, Hidden, Output) temsil eden, birbirine akan ışıklı çizgilerle bağlı noktalar.
    *   **ClinVar Sekmesi:** Veritabanı eşleşmelerini listeleyen kartlar. Her kartta Hastalık Adı, Gen, rsID ve CADD/REVEL gibi patoloji skorlarını gösteren mini ilerleme çubukları.
    *   **Risk Tahmini Sekmesi:** Yarı-dairesel büyük bir hız göstergesi (Gauge Chart). Ortasında "Genel Risk Skoru" (Örn: %85). Altında en yüksek riskli hastalıkların listesi ve yapay zekanın "Klinik Önerileri" (Madde madde).

### Sayfa 3: BLAST ve BWA-MEM Görünümleri
Bu sayfalar arama ve hizalama simülasyonları içindir. İki kolonlu yapı.
*   **Sol Kolon:**
    *   Veri giriş formları: Genom referansı (textarea), Sorgu dizisi, Word Size / Seed Boyutu, Read Sayısı.
    *   Arama/Hizalama başlat butonu.
*   **Sağ Kolon (Sonuçlar):**
    *   Hızlı metrikler (Hit Sayısı, Mapping Rate).
    *   Kısa okumaların (reads) nereye hizalandığını gösteren liste kartları. Başarılı eşleşmeler yeşil tikli ve MAPQ skorlu, eşleşmeyenler kırmızı.
    *   BWA için BWT (Burrows-Wheeler Transform) çıktısını gösteren terminal stili siyah monospace kutu.

### Sayfa 4: ClinVar Veritabanı Tarayıcısı (Browser)
*   **Üst Bölüm:** Arama çubuğu (Gen, hastalık, rsID).
*   **Orta Bölüm:** Tüm varyantları listeleyen geniş, okunabilir, zebra desenli arka plana sahip bir veri tablosu (Data Table). Tablo sütunları: Gen (Yeşil), rsID, Chr, Ref/Alt, Sınıf (Patojenik etiketleri hap/pill şeklinde), Hastalık.
*   **Alt Bölüm (Açılır Detay Paneli):** Tablodan bir satıra tıklandığında alttan veya sağdan kayarak açılan (Slide-in) "Varyant Detay" kartı. Bu kartta CADD, REVEL, SIFT skorlarının yan yana yatay barlarla görselleştirilmesi.

### Sayfa 5: Sistem Ayarları ve Monitör
*   **Sistem Bağlantı Durumu:** FastAPI Backend, NCBI ClinVar, PubMed, Ensembl API'lerinin bağlantı durumlarını (Bağlı, Bağlantı Yok) gösteren 4'lü ızgara (grid) kart yapısı. Her kartta durum ikonu, milisaniye cinsinden gecikme süresi ve ping durumu.
*   **Sistem Logları (Ayrı Sekme/Sayfa):** Terminal hissi veren, tamamen siyah bir kutu içinde, zaman damgalı akan yazılar (Loglar). `[INFO]`, `[WARN]`, `[ERROR]` etiketleri kendi renklerinde (Mavi, Sarı, Kırmızı) renklendirilmiş olmalı.

---

## 4. Gelişmiş Stitch Beklentileri (Prompt Talimatları)

Stitch AI, tasarımı oluştururken şu kritik kuralları izlemelidir:
1.  **Etkileşim (Prototyping):** Menüdeki her eleman ilgili sayfaya bağlanmalı (Interactive hotspots). Özellikle "Pipeline Başlat" butonuna basıldığında bir yükleme (loading state) ekranına geçiş yapılmalı ve ardından "Pipeline View" sayfası açılmalıdır.
2.  **Veri Zenginliği:** Tasarımları boş bırakma. Mutlaka sahte ama gerçekçi biyoinformatik verileri kullan (Örn: rs334, HBB Geni, %98.4 Identity, CADD Skoru: 24.7).
3.  **Bileşen (Component) Mimarisi:** Butonlar, veri tabloları, göstergeler (gauge) ve bilgi kartları (cards) tutarlı bir sistemden (DESIGN.md tokens) gelmeli. Bir butonun yuvarlaklığı (border-radius: 8px) ile kartın yuvarlaklığı uyumlu olmalıdır.
4.  **Glassmorphism Uygulaması:** Arka planda uzay veya koyu DNA sarmalı hissiyatı veren çok karanlık bulanık bir resim kullan. Panellerin arka planını `rgba(20, 25, 40, 0.4)` ve `backdrop-filter: blur(16px)` ile oluştur. Sınırları (borders) incecik (`1px solid rgba(255,255,255,0.08)`) belirginleştir.

**Sonuç Çıktısı Beklentisi:** Yukarıdaki özelliklerin tamamını barındıran, Figma'ya veya React/Tailwind koduna export edilebilir, birbiriyle bağlantılı 5 farklı ekranın "Canvas" üzerinde dizilmiş hali. Yüksek çözünürlüklü, karanlık temalı, profesyonel klinik biyoinformatik platform arayüzü.
