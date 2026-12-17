# ADR-001: E-ticaret sitesi içerik ve admin kapsamı

Dec 17, 2026 · @Erol

## Karar

**Durum:** Önerildi, onay bekliyor.

Mağaza ve admin paneli, aynı API’yi ve veritabanını kullanan iki ayrı uygulama olarak kurulacak. Her birinin kapsamı aşağıda ayrı listelenir; ilk sürüme yalnızca **MVP** işaretli satırlar girer.

1. **Admin ayrı adreste çalışır.** Örneğin `admin.site.com`; oturumu, kullanıcı tablosu ve giriş kuralları mağazadan ayrıdır.
2. **Kart verisi sistemimize girmez.** Kart formunu ödeme kuruluşu barındırır; biz yalnızca işlem numarasını ve sonucu saklarız.
3. **Misafir alışverişi açıktır.** Üyelik satın alma şartı değildir.
4. **Yasal metinler sürümlenir.** Her sipariş, müşterinin onayladığı metnin o günkü sürümüne bağlanır.
5. **Sipariş anındaki bilgi dondurulur.** Ürün adı, fiyat, KDV ve adres siparişe kopyalanır; katalogdaki sonraki değişiklik eski siparişi etkilemez.

## Bağlam

Site kurulmadan önce hangi sayfa ve modüllerin gerektiği netleşmeli. Mağaza hız ve dönüşüm, admin ise doğruluk ve yetki kontrolü ister; tek listede toplanınca ikisinin öncelikleri karışır.

Bu ADR şu varsayımlarla yazıldı. Biri değişirse kapsam da değişir:

- Tek satıcı var; pazaryeri değil.
- Satış Türkiye’de, tüketiciye ve TL ile yapılıyor.
- Ürünler fiziksel ve kargoyla gönderiliyor.
- Programlama dili, altyapı ve hazır paket seçimi bu kararın dışında; ayrı bir ADR konusu.

## Bölüm A: Mağaza

İlk sürümde müşteri ürünü bulur, üye olmadan satın alır, siparişini izler ve iadesini kendisi başlatır.

### Sayfalar

| Sayfa | Bulunması gereken içerik | Sürüm |
| --- | --- | --- |
| Ana sayfa | Logo, arama, kategori menüsü, sepet simgesi, kampanya alanı, öne çıkan ve yeni ürünler | MVP |
| Kategori listesi | Ürün kartı (görsel, ad, fiyat, stok), filtre, sıralama, sayfalama, kategori açıklaması | MVP |
| Arama | Öneri, yazım hatası toleransı, sonuç bulunamadığında alternatif ürünler | MVP |
| Ürün detayı | Görseller, KDV dahil fiyat, beden/renk seçimi, stok, açıklama, teknik özellikler, teslim süresi, kargo ücreti, iade koşulu | MVP |
| Sepet | Adet değiştirme, silme, kupon, kargo ücreti, toplam, ücretsiz kargoya kalan tutar | MVP |
| Ödeme | Misafir veya üye girişi, teslimat ve fatura adresi, bireysel/kurumsal fatura, kargo seçimi, taksit, 3D Secure, yasal onaylar | MVP |
| Sipariş onayı | Sipariş numarası, özet, tahmini teslim tarihi, sözleşme kopyası, onay e-postası | MVP |
| Sipariş takibi | Durum, kargo takip bağlantısı; misafir için sipariş no ve e-posta ile sorgu | MVP |
| Hesabım | Siparişler, adresler, faturalar, iletişim izinleri, şifre, hesap silme talebi | MVP |
| İptal ve iade | Kargodan önce iptal, cayma talebi, iade kodu, geri ödeme durumu | MVP |
| Kurumsal ve yardım | Hakkımızda, iletişim, işlem rehberi, sık sorulan sorular, kargo ve teslimat, iade koşulları | MVP |
| Yasal sayfalar | Ön bilgilendirme formu, mesafeli satış sözleşmesi, KVKK aydınlatma metni, çerez politikası, üyelik sözleşmesi | MVP |
| Yorum ve puan | Yalnızca satın alanların yorumu, fotoğraf, satıcı yanıtı | Faz 2 |
| Favoriler | Liste, fiyat düştü ve stoğa girdi bildirimi | Faz 2 |
| Blog ve rehber | Yazılar, ilgili ürün bağlantıları | Faz 2 |
| Sadakat | Puan, hediye çeki, arkadaşını davet et | Faz 2 |

### Her sayfada geçerli kurallar

- **Altbilgi:** şirket bilgileri, yasal sayfalar, iletişim, ödeme yöntemi logoları.
- **Mobil:** tasarım önce telefon ekranına göre yapılır.
- **SEO:** okunur adres, sayfa başlığı ve açıklaması, ürün yapısal verisi (schema.org), site haritası, silinen ürün için yönlendirme.
- **Hız hedefi:** ana içerik mobilde 2,5 saniyede görünür (LCP).
- **Erişilebilirlik hedefi:** WCAG 2.2 AA.
- **Boş ve hatalı durumlar:** 404, boş sepet, tükenen ürün ve başarısız ödeme için ayrı ekran.
- **Bildirimler:** sipariş alındı, kargoya verildi, teslim edildi ve iade sonucu için e-posta veya SMS.

## Bölüm B: Admin paneli

Admin, ilk sürümde bir siparişi ödemeden faturaya ve iadeye kadar başka araca gerek kalmadan yönetebilmelidir.

### Modüller

| Modül | Bulunması gereken içerik | Sürüm |
| --- | --- | --- |
| Kontrol paneli | Günlük ciro ve sipariş, bekleyen iş sayıları, kritik stok, başarısız ödeme ve entegrasyon uyarıları | MVP |
| Katalog | Ürün, varyant, kategori, marka, özellik, görsel, SEO alanları, taslak/yayında durumu, Excel ile toplu aktarım | MVP |
| Fiyat ve stok | Liste ve indirimli fiyat, KDV oranı, stok adedi, kritik seviye, stok hareket geçmişi | MVP |
| Siparişler | Arama ve filtre, detay, durum değiştirme, iç not, kargo fişi ve sevk listesi yazdırma | MVP |
| İptal ve iade | Talep listesi, inceleme, tam veya kısmi geri ödeme, stoğa geri alma, 14 günlük süre sayacı | MVP |
| Ödemeler | İşlem kayıtları, 3D Secure sonucu, geri ödeme, ödeme kuruluşu ile mutabakat | MVP |
| Kargo | Firma ve ücret kuralları, ücretsiz kargo sınırı, gönderi oluşturma, takip numarası | MVP |
| Fatura | E-fatura/e-arşiv kesme, iade faturası, hatalı gönderimi yeniden deneme | MVP |
| Müşteriler | Profil, sipariş geçmişi, iletişim izinleri, KVKK başvurusu, veri silme veya anonimleştirme | MVP |
| Kampanyalar | Kupon, yüzde veya tutar indirimi, tarih aralığı, kullanım sınırı | MVP |
| İçerik yönetimi | Banner, menü, sabit sayfalar, SSS, sürümlü yasal metinler, e-posta ve SMS şablonları | MVP |
| Kullanıcı ve yetki | Personel hesapları, roller, oturum sonlandırma | MVP |
| Ayarlar ve denetim kaydı | Şirket bilgileri, entegrasyon anahtarları, kimin neyi ne zaman değiştirdiği | MVP |
| Raporlar | Satış, ürün, iade nedeni, kupon performansı, Excel çıktısı | Faz 2 |
| Yorum onayı | Bekleyen yorumlar, yayınla veya gizle, yanıtla | Faz 2 |
| Pazaryeri ve ERP | Stok, fiyat ve sipariş eşitleme, hata kuyruğu | Faz 2 |

### Sipariş durumları

*Diagram: Kargodan önce iptal, teslimden sonra iade geri ödemeyle biter (sipariş durumları · iptal ve iade yolları)*

Durumlar yalnızca bu oklar yönünde değişir; geri alma gerekiyorsa yeni bir hareket kaydı açılır.

### Roller ve yetkiler

| Modül | Yönetici | Sipariş | Katalog | Muhasebe | Müşteri hizmetleri |
| --- | --- | --- | --- | --- | --- |
| Katalog, fiyat ve stok | Tam | Görür | Tam | Görür | Görür |
| Sipariş ve kargo | Tam | Tam | Yok | Görür | Görür, not ekler |
| İade talebi | Tam | Tam | Yok | Görür | Açar |
| Geri ödeme | Tam | Yok | Yok | Tam | Yok |
| Fatura | Tam | Görür | Yok | Tam | Görür |
| Müşteri bilgileri | Tam | Yalnız teslimat | Yok | Yalnız fatura | Tam |
| Kampanya ve içerik | Tam | Yok | Tam | Yok | Yok |
| Kullanıcı, ayar, denetim kaydı | Tam | Yok | Yok | Yok | Yok |

### Güvenlik kuralları

- İki adımlı doğrulama tüm admin hesaplarında zorunludur.
- Her personelin kendi hesabı olur; ortak hesap açılmaz.
- Yetki her istekte sunucuda denetlenir; menüyü gizlemek yeterli değildir.
- Denetim kaydı panelden silinemez veya değiştirilemez.
- Toplu dışa aktarma ayrı bir yetkidir ve kayda geçer.
- API anahtarları şifreli saklanır, ekranda yalnızca son karakterleri görünür.

## Yasal zorunluluklar

Aşağıdaki maddeler ilk sürümün parçasıdır; eksikse site yayına alınmaz. Bu tablo hukuki görüş değildir; metinleri yayından önce hukukçu ve mali müşavir onaylamalı.

| Yükümlülük | Mağazada | Admin’de | Kaynak |
| --- | --- | --- | --- |
| ETBİS kaydı, satış başlamadan önce e-Devlet üzerinden | Yayın ön koşulu | Alan adı, KEP ve ödeme yöntemi bilgisi güncel tutulur | [Ticaret Bakanlığı](https://ticaret.gov.tr/ic-ticaret/elektronik-ticaret/elektronik-ticaret-bilgi-sistemi-etbis) |
| Şirket bilgileri: unvan, MERSİS, merkez adresi, KEP, e-posta, telefon, meslek odası | Ana sayfadan ulaşılan “İletişim” sayfası | Ayarlar modülü | [ETHS Yönetmeliği m.5](https://www.alomaliye.com/2022/12/29/elektronik-ticaret-araci-hizmet-saglayici-ve-elektronik-ticaret-hizmet-saglayicilari/) |
| İşlem rehberi: sipariş adımları, sözleşmenin saklanması, hata düzeltme | Ana sayfadan ulaşılan ayrı sayfa | İçerik yönetimi | [ETHS Yönetmeliği m.7](https://www.alomaliye.com/2022/12/29/elektronik-ticaret-araci-hizmet-saglayici-ve-elektronik-ticaret-hizmet-saglayicilari/) |
| Toplam bedel ve sipariş özeti, ödeme bilgisi girilmeden önce; ardından gecikmeden teyit | Ödeme adımı ve onay e-postası | Bildirim şablonları | [ETHS Yönetmeliği m.8-9](https://www.alomaliye.com/2022/12/29/elektronik-ticaret-araci-hizmet-saglayici-ve-elektronik-ticaret-hizmet-saglayicilari/) |
| Ön bilgilendirme (en az 12 punto), müşteri teyidi ve siparişin ödeme yükümü doğurduğu uyarısı | Ödeme adımında onay kutusu; düğmede “Ödeme yükümlülüğüyle sipariş ver” | Onaylanan metin sürümü siparişte görünür | [Mesafeli Sözleşmeler Yön. m.5-8](https://www.alomaliye.com/2014/11/27/mesafeli-sozlesmeler-yonetmeligi/amp/) |
| Formda dava öncesi arabulucu şartı (tüketici mahkemesinin görevindeki uyuşmazlıklar) | Ön bilgilendirme formu | Sürümlü yasal metin | [CNBC-e](https://www.cnbce.com/haberler/ticaret-bakanligindan-tuketici-lehine-yeni-duzenlemeler-mesafeli-satislarda-iade-kargo-ucreti-saticiya-ait-olacak-elektronik-urunlerde-cayma-hakki-korunacak-h13151) |
| Cayma: 14 gün içinde, gerekçesiz; geri ödeme de 14 gün içinde | İade talebi ekranı; istisna ürünlerde uyarı | İade süre sayacı, üründe “cayma istisnası” alanı | [Mesafeli Sözleşmeler Yön. m.9, 12, 15](https://www.alomaliye.com/2014/11/27/mesafeli-sozlesmeler-yonetmeligi/amp/) |
| Cayma halinde iade kargosunu satıcı öder (1 Ocak 2026’dan beri) | İade koşullarında yazar | İade kargo maliyeti raporlanır | [CNBC-e](https://www.cnbce.com/haberler/ticaret-bakanligindan-tuketici-lehine-yeni-duzenlemeler-mesafeli-satislarda-iade-kargo-ucreti-saticiya-ait-olacak-elektronik-urunlerde-cayma-hakki-korunacak-h13151) |
| Teslimat en geç 30 gün; işlem kayıtları 3 yıl saklanır | Teslim süresi ürün sayfasında | Geciken sipariş uyarısı, silme kısıtı | [Mesafeli Sözleşmeler Yön. m.16, 20](https://www.alomaliye.com/2014/11/27/mesafeli-sozlesmeler-yonetmeligi/amp/) |
| KVKK aydınlatma; zorunlu olmayan çerezler varsayılan kapalı, açık rızayla açılır | Çerez paneli, form altında aydınlatma metni | Rıza kayıtları, başvuru takibi | [KVKK kararı 2022/1358](https://www.kvkk.gov.tr/Icerik/7595/2022-1358) |
| Pazarlama iletisi için İYS onayı; onay ve ret 3 iş gününde işlenir | Ayrı, işaretsiz gelen izin kutusu | İYS eşitlemesi; izinsiz kişiye gönderim engeli | [Ticari İleti Yön. m.5, 7, 9, 10](https://www.lexpera.com.tr/mevzuat/yonetmelikler/ticari-iletisim-ve-ticari-elektronik-iletiler-hakkinda-yonetmelik) |
| E-fatura/e-arşiv: e-ticarette yıllık brüt satış 500.000 TL ve üzeriyse izleyen yılın 1 Temmuz’una kadar geçiş | Faturalar Hesabım’da | Fatura modülü | [BirFatura](https://birfatura.com/e-fatura-zorunlulugu/) |

## Değerlendirilen seçenekler

Ayrı uygulama seçildi, çünkü admin girişi dışarıya kapatılabilir ve hatalı bir arayüz güncellemesi diğer tarafı durdurmaz. API ve veritabanı ortak kaldığı için oradaki hata ikisini de etkiler.

| Seçenek | Artısı | Eksisi | Sonuç |
| --- | --- | --- | --- |
| İki ayrı uygulama, ortak API | Ayrı güvenlik ve yayın; mobil uygulama aynı API’yi kullanır | İki arayüzün bakımı | **Seçildi** |
| Tek uygulama, `/admin` yolu | En hızlı başlangıç, tek yayın | Oturum ve yetki hatası iki tarafı birden etkiler | Elendi |
| Hazır e-ticaret paketi | Admin, ödeme ve kargo hazır gelir | Aylık ücret, özelleştirme ve veri taşıma sınırı | Ayrı ADR’de karşılaştırılacak |

Hazır paket seçilirse bu belge geçerliliğini korur: Bölüm A ve B, paketi değerlendirme listesi olarak kullanılır.

## Sonuçlar

**Kazanımlar**

- Mağaza ve admin ayrı yayınlanır, ayrı ölçeklenir.
- Kart verisi tutulmadığı için PCI DSS yükü azalır; tamamen kalkmaz.
- Onaylanan metin siparişe bağlı olduğundan uyuşmazlıkta kanıt hazırdır.

**Bedeller ve önlemler**

- **Daha fazla ilk kurulum işi.** Önlem: Faz 2 satırları MVP’ye alınmaz.
- **Dış servislere bağımlılık** (ödeme, kargo, fatura, İYS). Önlem: istekler kuyruğa alınır, başarısız olan admin’de görünür ve yeniden denenir.
- **Aynı ödeme bildiriminin iki kez gelmesi.** Önlem: işlem numarası tekil tutulur, ikinci bildirim yok sayılır.
- **Son ürünün iki kişiye satılması.** Önlem: stok ödeme başlarken süreli ayrılır, ödeme olmazsa geri bırakılır.

## Açık kararlar

- [ ] Ne satılacak? Gıda, kozmetik veya tıbbi cihaz ek izin ve cayma istisnası getirebilir.
- [ ] Hazır paket mi, özel geliştirme mi?
- [ ] Hangi ödeme kuruluşu, kargo firması ve e-fatura sağlayıcısı?
- [ ] Bayi (B2B) fiyatı, çoklu dil veya yurt dışı satış olacak mı?
- [ ] Pazaryeri veya ERP eşitlemesi ilk sürümde şart mı?
- [ ] Geri ödemede tutar sınırı ve ikinci onay gerekecek mi?
