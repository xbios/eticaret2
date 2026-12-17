# ADR-002: Hazır paket mi, özel geliştirme mi?

18 Aralık 2026 · Karar verici: @Erol · İş: KARTON-1

## Karar

**Durum:** Önerildi, onay bekliyor.

**Öneri:** Yerli hazır e-ticaret paketiyle başlanır; özel geliştirmeye geçilmez. Paket, sözleşme imzalanmadan önce deneme hesabında ADR-001'e karşı sınanır.

1. **En az iki yerli paket denenir.** Aday listesi ikas, Ticimax, IdeaSoft ve T-Soft'tur. Her biri aşağıdaki "Eleme kriterleri" ve "Puanlama" tablolarıyla değerlendirilir.
2. **Eleme kriterini geçemeyen paket alınmaz.** Hiçbiri geçemezse bu ADR "Reddedildi" olur ve özel geliştirme yeni bir ADR ile yeniden açılır.
3. **Mevcut kod prototip olarak arşivlenir.** React mağaza ve `node:http` API yeni özellik almaz; ekran akışları ve testleri paket yapılandırmasında referans olarak kullanılır.
4. **Paketin yetmediği yer eklenti veya küçük bir yan servisle kapatılır.** Paketin çekirdeği değiştirilmez; yan servis paketin resmi API'sini kullanır.

## Bağlam

ADR-001 mağaza ve admin kapsamını belirledi, ama bunun hazır paketle mi yoksa sıfırdan mı kurulacağını bu ADR'ye bıraktı. ADR-001'e göre bir paket seçilirse Bölüm A ve B değerlendirme listesi olarak kullanılır.

Bugünkü durum:

- Repoda yaklaşık 4.000 satırlık bir prototip var: React mağaza, `/admin` altında ürün ve kullanıcı yönetimi, SQL Server, düz `node:http` API. Ürün, kullanıcı, sepet, favori ve adres tabloları var; sipariş, ödeme, kargo, fatura, iade, kupon ve yasal metin altyapısı yok.
- ADR-001 MVP'si 12 mağaza sayfası, 13 admin modülü ve en az beş dış entegrasyon (ödeme, kargo, e-fatura/e-arşiv, İYS, e-posta/SMS) istiyor. Yasal tablodaki maddeler eksikse site yayına alınamıyor.
- README'ye göre ürünler mobilya. Bu, ağır ve hacimli kargo (desi), teslim süresi ve muhtemelen montaj demek. Ürün türü henüz resmi olarak kapanmadı (KARTON-2).

Bu ADR şu varsayımlarla yazıldı. Biri değişirse karar yeniden değerlendirilir:

- Ekip küçük; mağazayı geliştirecek ve 7/24 işletecek ayrı bir yazılım ekibi yok.
- İlk hedef, yasal olarak eksiksiz bir siteyi mümkün olan en kısa sürede açmak.
- Tek satıcı, Türkiye, TL, tüketiciye satış (ADR-001 varsayımları).

## Değerlendirilen seçenekler

| Seçenek | Artısı | Eksisi | Sonuç |
| --- | --- | --- | --- |
| **A. Yerli hazır paket** (ikas, Ticimax, IdeaSoft, T-Soft) | Sanal POS, kargo, e-fatura, pazaryeri entegrasyonları ve admin hazır; mevzuat değişikliklerini sağlayıcı izler; satış komisyonu yok | Yıllık ücret; özelleştirme ve veri taşıma sınırlı; rol, denetim kaydı ve yasal metin sürümü gibi ADR-001 maddeleri pakete göre değişir | **Önerilen** |
| **B. Shopify** | Olgun platform, geniş tema ve uygulama mağazası | Shopify Payments Türkiye'de yok; harici ödeme altyapısında pakete göre %0,2–2 ek işlem ücreti; e-fatura ve yasal gereklilikler ücretli uygulamalarla; ücretler dövizle | Elendi |
| **C. Açık kaynak headless** (ör. Medusa) + mevcut React mağaza | TypeScript, ekibin bildiği yığın; kod ve veri bizde; admin hazır gelir | Türkiye entegrasyonları zayıf (iyzico için tek, az kullanılan topluluk eklentisi; PayTR yok); e-fatura, kargo, İYS sıfırdan; barındırma ve güvenlik bizde | Elendi |
| **D. Tam özel geliştirme** (mevcut kodu genişletmek) | Tam kontrol; ADR-001'in her maddesi birebir uygulanır; lisans ücreti yok | MVP için 13 admin modülü, ödeme/kargo/fatura/İYS entegrasyonları, 2FA, denetim kaydı ve yasal metin sürümleme sıfırdan; mevzuat takibi ve güvenlik açıkları bizim sorumluluğumuz; yayın tarihi en geç olan seçenek | Elendi, A başarısız olursa yeniden açılır |

A ile D arasındaki asıl fark, yayın ön koşulu olan işin kimde olduğudur. A'da ödeme, kargo, fatura ve bildirim entegrasyonları paketle gelir; bize yapılandırma ve içerik kalır. D'de bunların hepsi ilk sürümden önce yazılmalı, test edilmeli ve işletilmelidir.

## Eleme kriterleri

Deneme hesabında her paket için doğrulanır. Biri bile karşılanmıyorsa ve eklentiyle de kapanmıyorsa paket alınmaz.

| Kriter | ADR-001 kaynağı | Nasıl doğrulanır |
| --- | --- | --- |
| Misafir alışverişi | Karar 3 | Üye olmadan uçtan uca sipariş |
| Kart verisi sağlayıcıda kalır, 3D Secure | Karar 2 | Ödeme formunun ödeme kuruluşu sayfasında veya iframe'inde açıldığı görülür |
| Sipariş, onaylanan yasal metnin o günkü sürümüne bağlanır | Karar 4 | Metin değiştirildikten sonra eski siparişte eski metin görünür |
| Sipariş anındaki ad, fiyat, KDV ve adres dondurulur | Karar 5 | Ürün fiyatı değiştirildikten sonra eski sipariş değişmez |
| Ön bilgilendirme onayı ve "Ödeme yükümlülüğüyle sipariş ver" düğmesi | Yasal zorunluluklar | Ödeme adımı ekran görüntüsü |
| Müşterinin başlattığı iptal ve 14 günlük cayma; kısmi geri ödeme | Bölüm A, B | Deneme siparişiyle iade akışı |
| E-fatura/e-arşiv ve iade faturası | Bölüm B Fatura | Seçilecek sağlayıcıyla (KARTON-2) entegrasyon listesi |
| İYS eşitlemesi; işaretsiz gelen izin kutusu | Yasal zorunluluklar | Kayıt ve ödeme formları |
| Zorunlu olmayan çerezler varsayılan kapalı | Yasal zorunluluklar | Çerez paneli |
| Personel başına hesap, iki adımlı doğrulama | Güvenlik kuralları | Admin kullanıcı ayarları |
| Ürün, müşteri ve sipariş verisinin tam dışa aktarımı | Çıkış maliyeti | Excel/API dışa aktarma denemesi |

## Puanlama

Eleme kriterlerini geçen paketler 1–5 arası puanlanır; ağırlıklar karar toplantısında kesinleşir.

| Ölçüt | Not |
| --- | --- |
| Roller ADR-001 matrisine ne kadar yakın tanımlanabiliyor | Örn. Muhasebe rolünün yalnız fatura bilgisini görmesi |
| Denetim kaydı (kim, neyi, ne zaman) | Silinemez olması |
| Ağır ve hacimli kargo | Desi bazlı ücret, anlaşmalı veya kendi dağıtım ağı, montaj notu |
| Ürün detayında teslim süresi ve cayma istisnası alanı | Mobilyada özel ölçü/üretim ürünleri istisna olabilir |
| Tema: mobil hız (LCP), WCAG 2.2 AA, schema.org, site haritası | Lighthouse ile ölçülür |
| Açık API ve webhook | Yan servis ihtiyacı için |
| Sözleşme | Fiyat artış koşulu, SLA, veri sahipliği, KVKK veri işleyen sözleşmesi, sunucu konumu |
| 3 yıllık toplam maliyet | Paket, tema, eklentiler, sanal POS komisyonu, ajans |

## Maliyet görünümü

Aralık 2026 itibarıyla kaynaklardaki giriş paketi fiyatları yıllık yaklaşık 35.000–75.000 TL arasında. Kaynaklar birbiriyle çelişiyor, kampanyalar sık değişiyor ve bazı sağlayıcılar KDV dahil, bazıları KDV hariç yayınlıyor. Kararda yalnızca sağlayıcılardan alınan yazılı teklif kullanılır.

| Kalem | A. Yerli paket | D. Özel geliştirme |
| --- | --- | --- |
| Lisans | Yıllık paket ücreti, üst pakete geçişte artar | Yok |
| Geliştirme | Tema ve yapılandırma; gerekirse ajans | ADR-001 MVP'nin tamamı |
| Barındırma ve güvenlik | Pakete dahil | Sunucu, yedek, izleme, güvenlik güncellemeleri bizde |
| Ödeme | Sanal POS komisyonu (sözleşmeyle) | Aynı |
| Mevzuat takibi | Sağlayıcı | Biz |
| Çıkış | Veri dışa aktarımı ve yeniden kurulum | Yok |

## Sonuçlar

**Kazanımlar**

- Yayın tarihi en erken seçenek; ekip zamanı içeriğe, ürün verisine ve yasal hazırlığa kalır.
- Ödeme, kargo, e-fatura ve İYS entegrasyonlarının bakımı ve mevzuat değişiklikleri sağlayıcıdadır.
- Kart verisi hiç bizim sistemimize girmez; PCI DSS yükü en düşük düzeydedir.

**Bedeller ve önlemler**

- **Sağlayıcıya bağımlılık.** Önlem: tam veri dışa aktarımı eleme kriteridir; sözleşmede veri sahipliği ve fiyat artış koşulu aranır.
- **ADR-001'in bazı maddeleri pakette birebir olmayabilir** (rol matrisi, denetim kaydı). Önlem: eleme kriteri olmayanlar puanlanır; açık kalan farklar ADR-001'e not düşülerek kabul edilir veya yan servisle kapatılır.
- **Özelleştirme sınırı.** Mobilyaya özgü akışlar (özel ölçü, montaj randevusu) pakette yoksa yan servis veya eklenti gerekir. Önlem: denemede bu akışlar da denenir.
- **Mevcut prototip emeği kullanılmaz.** Önlem: akışlar ve testler paket yapılandırmasında kabul ölçütü olarak kullanılır. Yaklaşık 4.000 satır, ADR-001 kapsamının küçük bir kısmıdır; karar bu emeğe göre verilmez.

**Kanbana etkisi (kabul edilirse)**

- KARTON-4 (uygulamaları ayırma), KARTON-5 (migration), KARTON-6 (veri modeli), KARTON-7 (admin yetki altyapısı) ve KARTON-8 (dış servis kuyruğu) kapanır; bunları paket karşılar.
- Faz 2 ve Faz 3 işleri "geliştir" yerine "yapılandır ve doğrula" işlerine dönüşür.
- Yeni işler açılır: paket denemesi ve puanlama, sözleşme, tema, ürün verisi aktarımı, prototipin arşivlenmesi.

## Yeniden değerlendirme koşulları

Aşağıdakilerden biri olursa özel geliştirme (D) veya headless (C) yeniden açılır:

- Hiçbir paket eleme kriterlerini geçemez.
- KARTON-2'de B2B fiyat, çoklu dil veya yurt dışı satış "evet" olur ve paket bunu karşılayamaz.
- Ciro büyüdükçe paket ve eklenti maliyeti, kendi ekibini işletmenin maliyetini aşar.
- Mobilyaya özgü akışlar yan servisle kapatılamayacak kadar büyür.

## Açık kararlar

- [ ] Hangi iki veya üç paket denenecek?
- [ ] Puanlama ağırlıkları ve karar toplantısı tarihi.
- [ ] Ajansla mı çalışılacak, tema ve kurulum kendi içimizde mi yapılacak?
- [ ] Mevcut prototip repoda arşiv dalına mı taşınacak, yoksa `main`'de mi kalacak?

## Kaynaklar

- [IdeaSoft, Ticimax ve ikas karşılaştırması 2026 — webaction](https://webaction.com.tr/e-ticaret-paketleri-karsilastirma/)
- [E-ticaret altyapısı fiyatları 2026 — Eticaret Radarı](https://eticaretradari.com/blog/e-ticaret-altyapisi-fiyatlari-2026/)
- [E-ticaret paketleri 2026 — BirFatura](https://birfatura.com/e-ticaret-paketleri-e-ticaret-yazilimi/)
- [Shopify iyzico entegrasyonu rehberi 2026 — Cornex Studio](https://cornexstudio.com/blog/shopify-iyzico-entegrasyonu)
- [medusa-payment-iyzico — pkgstats](https://www.pkgstats.com/pkg:medusa-payment-iyzico)
