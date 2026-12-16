# ADR-0008: Ödeme sağlayıcısı seçilene kadar checkout'un yalnızca inceleme modunda kalması

- **Durum:** Kabul edildi (geçici)
- **Tarih:** 2026-12-16 (geriye dönük kayıt)
- **Karar vericiler:** —

## Bağlam

Mağazanın sipariş alabilmesi için bir ödeme sağlayıcısı gerekiyor; bu seçim henüz yapılmadı.
Kargo ücreti ve kesin ödeme tutarı da sağlayıcıya ve anlaşmalara bağlı. Buna rağmen müşteri
akışının (sepet → adres seçimi → özet) geliştirilip test edilebilmesi isteniyor.

## Karar

- `/checkout` sayfası oturum açmış müşteriye sepet özetini ve adres defterini gösterir;
  adres ekleme/düzenleme/silme çalışır.
- **Sipariş oluşturma ve ödeme kapalıdır.** Sayfada bu durum kullanıcıya açıkça yazılır;
  kargo ve kesin tutar "ödeme sağlayıcısı belirlendikten sonra hesaplanacak" olarak gösterilir.
- Sipariş tablosu ve sipariş API'si henüz yoktur.

## Sonuçlar

### Olumlu

- Ödeme kararını beklemeden adres ve özet akışı tamamlanabildi.
- Yanlışlıkla gerçek sipariş/ödeme alınması riski yok.

### Olumsuz / Ödünler

- Uygulama uçtan uca satış yapamaz.
- Stok düşümü, sipariş durumu, fatura gibi konular ertelendi; sonradan eklenirken sepet ve adres
  modelinin değişmesi gerekebilir.

### Takip edilecekler

- Ödeme sağlayıcısı seçimi için ayrı bir ADR (ör. iyzico, PayTR, Stripe; 3D Secure, taksit,
  komisyon, entegrasyon modeli).
- Sipariş veri modeli için ayrı bir ADR (sipariş anındaki fiyat ve adresin kopyalanması, stok
  rezervasyonu, sipariş durumları).
- Bu kayıt, sipariş/ödeme ADR'leri kabul edildiğinde "Yerini aldı" olarak güncellenmeli.

## Değerlendirilen alternatifler

⚠ Doğrulanacak:

- **Sahte (mock) ödeme ile sipariş oluşturma** — akış uçtan uca test edilir; gerçek veriyle
  karışma riski.
- **Checkout sayfasını tamamen gizlemek** — güvenli ama adres akışı test edilemez.

## İlgili

- Kod: `src/CheckoutPage.tsx`, `server/index.ts` (`/api/addresses`, `/api/cart`)
- ADR-0007
