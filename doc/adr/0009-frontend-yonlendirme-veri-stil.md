# ADR-0009: Frontend — yönlendirme, veri çekme ve stil yaklaşımı

- **Durum:** Önerildi
- **Tarih:** 2026-12-16
- **Karar vericiler:** —

## Bağlam

Kod incelemesinde, belgelerde (`README.md`, `doc/proje-bilgisi.md`) listelenen frontend
teknolojileri ile kodda fiilen kullanılanlar arasında farklar görüldü:

| Konu | Belgelerde | Kodda |
| --- | --- | --- |
| Yönlendirme | React Router 7 | `BrowserRouter` + `Routes` ile kullanılıyor (`src/main.tsx`) |
| Sunucu durumu | TanStack React Query 5 | Kurulu ama **hiç kullanılmıyor**; veri `src/storefrontApi.ts` ve `src/admin/api.ts` içindeki `fetch` sarmalayıcılarıyla çekiliyor |
| Stil | Tailwind CSS 4 | `styles.css` içinde `@import "tailwindcss"` var ama bileşenler kendi sınıflarını (`admin-form-grid`, `checkout-panel` …) ve sayfa bazlı CSS dosyalarını kullanıyor |
| Tarayıcı veritabanı | sql.js, fake-indexeddb | Kullanılmıyor |

Bu kayıt fiili durumu kararlaştırmak ve belgelerle kodu hizalamak için açıldı.

## Karar (öneri)

1. **Yönlendirme:** React Router 7 bildirimsel modda (`BrowserRouter` / `Routes`) kalır.
   `/admin/*` alt uygulaması kendi içinde yönlendirme yapar.
2. **Veri çekme:** ⚠ Karar verilecek — iki seçenek:
   - **(a)** `fetch` sarmalayıcılarıyla devam; `@tanstack/react-query` bağımlılığı kaldırılır.
   - **(b)** Mevcut sarmalayıcılar `queryFn` olarak korunur, sayfalar kademeli olarak React
     Query'ye taşınır (önbellek, yeniden deneme, sepet/favori sayısının sayfalar arası
     senkronu için).
3. **Stil:** ⚠ Karar verilecek — sayfa bazlı düz CSS mi devam edecek (Tailwind kaldırılır),
   yoksa yeni bileşenler Tailwind yardımcı sınıflarıyla mı yazılacak? İki yaklaşımın aynı
   bileşende karışmaması kuralı her iki durumda geçerlidir.
4. **API istemcisi:** Tüm istekler `credentials: 'same-origin'` ile göreli `/api` yoluna gider;
   ayrı bir API taban URL'si yapılandırılmaz (ADR-0002, Vite proxy).
5. Kullanılmayan `sql.js`, `@types/sql.js` ve `fake-indexeddb` bağımlılıkları kaldırılır.

## Sonuçlar

### Olumlu

- Belgeler gerçeği yansıtır; yeni geliştirici neyin "standart" olduğunu bilir.
- Kullanılmayan bağımlılıklar kaldırılınca kurulum ve güvenlik taraması hafifler.

### Olumsuz / Ödünler

- (a) seçilirse önbellek, yükleniyor/hata durumları ve sayfalar arası veri senkronu elle
  yönetilmeye devam eder.
- (b) seçilirse kademeli bir taşıma işi doğar.

### Takip edilecekler

- Karar verildikten sonra `README.md` ve `doc/proje-bilgisi.md` teknoloji listeleri güncellenmeli.

## Değerlendirilen alternatifler

- **SWR** — React Query'ye benzer, daha hafif; ekipte React Query zaten tercih edilmiş görünüyor.
- **CSS Modules** — sınıf çakışmasını önler; mevcut global CSS dosyalarının dönüştürülmesi gerekir.

## İlgili

- Kod: `src/main.tsx`, `src/storefrontApi.ts`, `src/admin/api.ts`, `src/styles.css`,
  `package.json`
- ADR-0002
