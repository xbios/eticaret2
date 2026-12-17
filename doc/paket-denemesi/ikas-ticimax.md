# Paket denemesi: ikas ve Ticimax

18 Aralık 2026 · İş: KARTON-23 · Dayanak: ADR-001, ADR-002

ADR-002'ye göre ikas ve Ticimax, sözleşmeden önce deneme hesabında ADR-001'e karşı sınanır. Bu belge üç bölümden oluşur:

1. **Masa başı ön değerlendirme:** sağlayıcıların belgelerinin ve üçüncü taraf rehberlerin her kriter hakkında ne söylediği.
2. **Deneme senaryoları:** deneme hesabında adım adım ne yapılacağı ve neye bakılacağı.
3. **Sonuç tablosu:** deneme sırasında doldurulur.

Ön değerlendirme yalnızca hangi noktanın riskli olduğunu gösterir. Karar deneme sonucuna ve sağlayıcının yazılı cevabına göre verilir.

## Ön koşullar

- [ ] **ikas:** Ücretsiz Start paketiyle hesap açılır (100 ürüne kadar). Ödeme, e-fatura veya personel özellikleri Start'ta kısıtlıysa sağlayıcıdan üst paket için deneme istenir.
- [ ] **Ticimax:** Demo veya deneme hesabı satış ekibinden istenir. Deneme panelinin, alınacak paketle aynı özellikleri gösterdiği yazılı olarak teyit edilir.
- [ ] Her iki hesapta aynı örnek veri kullanılır: 5 mobilya ürünü (1'i varyantlı, 1'i özel ölçü/cayma istisnası adayı, 1'i 100+ desi), 2 kategori, 1 kupon.
- [ ] Ekran görüntüleri `doc/paket-denemesi/kanit/<paket>/<kriter-no>.png` adıyla saklanır.
- [ ] Bölümün sonundaki sorular iki sağlayıcıya da yazılı gönderilir.

## 1. Masa başı ön değerlendirme

Gösterim: **Var** = belgede açıkça yazıyor · **Kısmen** = var ama ADR-001'in istediğinden farklı ya da belirsiz · **Bulunamadı** = belgede yok, denemede bakılacak.

### Eleme kriterleri (ADR-002)

| # | Kriter | ikas | Ticimax |
| --- | --- | --- | --- |
| E1 | Misafir alışverişi | Bulunamadı | **Var.** Genel Ayarlar'da "Üyeliksiz Alışveriş Aktif" seçeneği; misafir iptal/iade için ayrı sayfa [T3] |
| E2 | Kart verisi ödeme kuruluşunda, 3D Secure | Bulunamadı. Kart formunun ödeme kuruluşunda mı yoksa paketin kendi sayfasında mı açıldığı denemede görülecek | Bulunamadı. Aynı kontrol |
| E3 | Sipariş, onaylanan yasal metnin o günkü sürümüne bağlanır | **Bulunamadı** | **Bulunamadı** |
| E4 | Sipariş anındaki ad, fiyat, KDV ve adres dondurulur | Bulunamadı (sektörde yaygın) | Bulunamadı (sektörde yaygın) |
| E5 | Ön bilgilendirme onayı, "Ödeme yükümlülüğüyle sipariş ver" düğmesi | Bulunamadı | Bulunamadı |
| E6 | Müşterinin başlattığı iptal ve cayma; kısmi geri ödeme | **Var.** Müşteri siteden iade talebi açabilir, otomatik onay seçeneği var; kısmi iade var. Para iadesi otomatik değil, 14 gün takibi bizde [I3] | **Var.** İade kargo modülüyle otomatik iade kodu, kısmi iade [T4] |
| E7 | E-fatura/e-arşiv ve iade faturası | **Var.** Uygulama Mağazası'ndan entegratör: Paraşüt, Sovos, QNB eSolutions, EDM [I3] | **Kısmen.** Paraşüt ve BirFatura entegrasyonları var [T7]; iade faturasının otomatik kesildiği yalnızca bir ajans sitesinde yazıyor |
| E8 | İYS eşitlemesi; işaretsiz gelen izin kutusu | Bulunamadı | **Var.** Genel Ayarlar'da İYS ayarı; SMS ve e-posta izinleri İYS'ye gönderilir [T3] |
| E9 | Zorunlu olmayan çerezler varsayılan kapalı | Bulunamadı | **Kısmen.** Çerez paneli olduğu görülüyor; mağaza için ayrıca ücretli Mobildev çerez yönetimi öneriliyor [T5] |
| E10 | Personel başına hesap, iki adımlı doğrulama | **Kısmen.** Personel hesapları ve roller var; 2FA var (Authenticator). Tüm personel için zorunlu kılınabildiği belirsiz [I1, I2] | **Kısmen.** Yetki grupları var; 2FA var (SMS veya Authenticator). Zorunlu olup olmadığı konusunda kaynaklar çelişiyor [T1, T2] |
| E11 | Ürün, müşteri ve sipariş verisinin tam dışa aktarımı | **Var.** GraphQL Admin API ürün, varyant, sipariş, müşteri ve kampanyaları kapsıyor; ürünlerde Excel dışa aktarımı var. Siparişte Excel belirsiz [I4, I5] | **Var.** SOAP web servisleri ürün, kategori ve siparişi kapsıyor; müşteri kapsamı denemede bakılacak [T6] |

### Puanlama ölçütleri (seçilmiş)

| Ölçüt | ikas | Ticimax |
| --- | --- | --- |
| Rol matrisi (ADR-001: 5 rol) | Rol bazlı sipariş, tema, rapor yetkileri; personel sayısı pakete bağlı [I1] | Özel yetki grupları tanımlanabiliyor [T1] |
| Denetim kaydı | Bulunamadı | Bulunamadı |
| Ağır/hacimli kargo | Kargo kuralları bölge, tutar veya desiye göre; ikas Kargo anlaşmasında gerçek desi ölçülür, fark sonradan tahsil edilir veya iade edilir [I6] | Kargo ücreti sepet tutarına veya desiye göre; üründe desi modülü [T4] |
| API ve webhook | GraphQL Admin API ve webhook; başarısız webhook 3 denemeden sonra durur [I4] | SOAP web servisleri; webhook bilgisi bulunamadı [T6] |

### Ön değerlendirmenin sonucu

- **En büyük risk E3.** İki paketin belgelerinde de yasal metin sürümünün siparişe bağlandığına dair bir şey yok. Bu madde ikisinde de yoksa ADR-002'ye göre paket alınamaz. Bu durumda iki yol var: (a) onay anında metnin PDF kopyasını siparişe ve onay e-postasına ekleyen bir eklenti veya yan servis, (b) ADR-001'e not düşerek maddeyi "onay e-postasındaki kopya yeterlidir" diye yumuşatmak. Bu kararı vermek size ve hukukçuya düşer.
- **E2 de kritik.** Paket kart formunu kendi sayfasında topluyorsa kart verisi bizim sistemimize değil sağlayıcınınkine girer. ADR-001'in amacı (bizde kart verisi olmaması) karşılanır, ama "formu ödeme kuruluşu barındırır" ifadesi birebir karşılanmaz. Sağlayıcının PCI DSS belgesi istenmelidir.
- ikas'ta misafir alışverişi, İYS ve çerez paneli belgelerde bulunamadı. Bunların yokluğu değil, belgelenmemiş olması muhtemel; denemede ilk bakılacak yerler bunlar.
- Ticimax'te API ve webhook tarafı ikas'a göre zayıf görünüyor. Yan servis gerekirse (E3 için olduğu gibi) bu fark önem kazanır.

## 2. Deneme senaryoları

Her senaryo iki pakette de aynen uygulanır.

| # | Senaryo | Geçme koşulu |
| --- | --- | --- |
| E1 | Çıkış yapılmış tarayıcıda ürünü sepete ekle, üye olmadan siparişi tamamla. Sonra sipariş no ve e-postayla siparişi sorgula | Üyelik istenmeden sipariş oluşur; misafir sipariş durumunu görebilir |
| E2 | Ödeme adımında test kartıyla öde; tarayıcının adres çubuğunu ve iframe kaynağını kontrol et | Kart bilgisi ödeme kuruluşunun alan adında girilir; 3D Secure ekranı açılır |
| E3 | Sipariş ver. Ön bilgilendirme ve mesafeli satış metninde bir cümleyi değiştir. Yeni bir sipariş ver. İki siparişin detayında ve onay e-postasında metinleri karşılaştır | Eski sipariş eski metni, yeni sipariş yeni metni gösterir |
| E4 | Sipariş verdikten sonra ürünün adını, fiyatını ve KDV oranını, müşterinin adresini değiştir | Eski siparişte hiçbir değer değişmez |
| E5 | Ödeme adımını incele | Toplam bedel ve özet, kart bilgisinden önce görünür; ön bilgilendirme onay kutusu var; düğme metni "Ödeme yükümlülüğüyle sipariş ver" yapılabiliyor; metin en az 12 punto |
| E6 | (a) Kargoya verilmeden iptal et. (b) Teslim edilmiş 2 kalemli siparişte 1 kalem için müşteri hesabından ve misafir olarak cayma talebi aç. (c) Admin'de kısmi geri ödeme yap. (d) Cayma istisnası işaretli üründe talep açmayı dene | Hepsi müşteri tarafından başlatılabilir; kısmi geri ödeme ödeme kuruluşuna gider; istisna üründe uyarı çıkar; 14 gün sayacı görünür |
| E7 | Test entegratörüyle e-arşiv fatura kes, sonra E6(c) için iade faturası kes | Fatura ve iade faturası otomatik oluşur; hatalı gönderim yeniden denenebilir |
| E8 | Kayıt ve ödeme formlarındaki ileti izni kutusunu kontrol et; izin ver, sonra geri çek | Kutu varsayılan işaretsiz; izin ve ret İYS'ye gider |
| E9 | Temiz tarayıcıda siteyi aç; çerezleri ve ağ isteklerini incele | Onay vermeden analitik ve reklam çerezi yazılmaz; tercih sonradan değiştirilebilir |
| E10 | Personel ekle; 2FA'yı tüm personel için zorunlu yapmayı dene; aynı hesabı iki kişiye vermeyi engelleyen bir ayar var mı bak | 2FA kurulmadan personel panele giremez |
| E11 | Ürün, müşteri ve sipariş verisini Excel ve API ile dışa aktar | Üç veri türü de tam alanlarıyla dışa alınır |
| P1 | ADR-001'deki 5 rolü (Yönetici, Sipariş, Katalog, Muhasebe, Müşteri hizmetleri) kur; ör. Muhasebe yalnız fatura bilgisini görsün | Matristen sapmaları listele |
| P2 | Fiyat değiştir, rol değiştir, sipariş sil; ardından işlem geçmişine bak | Kim, neyi, ne zaman yaptığı görünür; personel silemez |
| P3 | 120 desilik ürünü İstanbul'dan Van'a gönder; kargo ücretini ve teslim süresini gör | Desi bazlı ücret doğru; ürün sayfasında teslim süresi görünür |
| P4 | Ana sayfa ve ürün sayfasını mobil Lighthouse'ta ölç | LCP ≤ 2,5 sn; erişilebilirlik puanı ve kritik WCAG hataları not edilir |

## 3. Sonuç tablosu

Deneme sırasında doldurulur. Eleme kriterinde sonuç: **Geçti / Kaldı / Eklentiyle** (eklentinin adı ve fiyatıyla). Puanlamada sonuç: 1–5.

| # | ikas | Kanıt | Ticimax | Kanıt |
| --- | --- | --- | --- | --- |
| E1 | | | | |
| E2 | | | | |
| E3 | | | | |
| E4 | | | | |
| E5 | | | | |
| E6 | | | | |
| E7 | | | | |
| E8 | | | | |
| E9 | | | | |
| E10 | | | | |
| E11 | | | | |
| P1 | | | | |
| P2 | | | | |
| P3 | | | | |
| P4 | | | | |

## Sağlayıcılara yazılı sorulacaklar

1. Müşterinin onayladığı ön bilgilendirme formu ve mesafeli satış sözleşmesi, siparişe o anki metniyle kaydediliyor mu? Metin sonradan değişirse eski siparişte hangisi görünür?
2. Kart bilgisi hangi sayfada giriliyor: ödeme kuruluşunun sayfası veya iframe'i mi, sizin ödeme sayfanız mı? PCI DSS uyum belgenizi paylaşabilir misiniz?
3. İki adımlı doğrulama tüm personel hesapları için zorunlu kılınabiliyor mu?
4. Personel işlemleri için denetim kaydı var mı? Kayıt panelden silinebilir mi, ne kadar süre saklanıyor?
5. Ürün, müşteri ve sipariş verisinin tamamı hangi biçimde dışa aktarılabiliyor? Sözleşme bittiğinde veri ne kadar süre erişilebilir kalıyor?
6. Veriler hangi ülkede tutuluyor? KVKK kapsamında veri işleyen sözleşmesi imzalıyor musunuz?
7. Çerez onay paneli paket içinde mi, ek ücretli mi? Zorunlu olmayan çerezler onaydan önce engelleniyor mu?
8. İYS eşitlemesi paket içinde mi?
9. Yıllık fiyat artışı nasıl belirleniyor? Teklif KDV dahil mi?
10. Hacimli mobilya için anlaşmalı kargo seçenekleri ve kendi dağıtım ağımızı tanımlama imkânı var mı?

## Kaynaklar

ikas:

- [I1] [Personeller — ikas Destek](https://support.ikas.com/tr/personeller)
- [I2] [2 adımlı kimlik doğrulama — ikas Destek](https://support.ikas.com/tr/2-adimli-kimlik-dogrulama-nasil-aktiflestirilir)
- [I3] [ikas'ta iade talebi nasıl yönetilir — Medyografya](https://medyografya.com.tr/ikas-ta-iade-talebi-nasil-yonetilir) (üçüncü taraf)
- [I4] [Admin API webhooks — ikas.dev](https://ikas.dev/docs/api/admin-api/webhooks)
- [I5] [ikas Ocak ayı güncellemesi — ikas blog](https://ikas.com/tr/blog/ikas-ocak-ayi-guncellemesi)
- [I6] [ikas Kargo anlaşmaları — ikas Destek](https://support.ikas.com/tr/ikas-kargo-anlasmalari)

Ticimax:

- [T1] [Kullanıcı ayarları — Ticimax Destek Alanı](https://www.destekalani.com/Icerik/kullanici-ayarlari-182)
- [T2] [İki faktörlü doğrulama — Ticimax Destek Alanı](https://www.destekalani.com/Icerik/ki-faktorlu-dogrulama-otp-one-time-password-428)
- [T3] [Genel ayarlar — Ticimax Destek Alanı](https://www.destekalani.com/Icerik/genel-ayarlar-734)
- [T4] [İade kargo entegrasyonu — Ticimax Destek Alanı](https://destekalani.com/Icerik/ade-kargo-entegrasyonu-541)
- [T5] [Ticimax ve Mobildev iş birliği: çerez yönetimi](https://www.ticimax.com/ticimax-ve-mobildev-is-birligi-cerez-yonetimi/)
- [T6] [Web servis API — Ticimax](https://www.ticimax.com/web-servis-api/)
- [T7] [Ticimax entegrasyonu — Paraşüt kullanım kılavuzu](https://www.parasut.com/kullanim-kilavuzu/e-ticaret-ticimax-entegrasyonu)
