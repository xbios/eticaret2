# ADR-0002: API sunucusu için çerçevesiz `node:http` ve derlemesiz TypeScript

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-16 (geriye dönük kayıt)
- **Karar vericiler:** —

## Bağlam

Mağaza ve yönetim paneli için ~30 uç noktalı bir JSON API gerekiyor (kimlik doğrulama, ürün,
sepet, favori, adres, kullanıcı yönetimi). API ile arayüz aynı repoda ve aynı dilde (TypeScript)
geliştiriliyor.

⚠ Doğrulanacak: Express/Fastify gibi bir çerçeve yerine çıplak `node:http` tercih edilmesinin
nedeni (bağımlılığı azaltmak, öğrenme amaçlı, güvenlik başlıklarını tam kontrol etmek vb.).

## Karar

- API, Node.js'in yerleşik `node:http` modülüyle yazılır; web çerçevesi kullanılmaz.
- Yönlendirme, `method` + `url.pathname` karşılaştırması ve sayısal kimlikler için düzenli
  ifadelerle (`/^\/api\/products\/(\d+)$/`) tek bir istek işleyicisinde yapılır.
- Ortak işler yardımcı fonksiyonlarla çözülür: `readJson` (1 MB gövde sınırı, yalnızca JSON
  nesnesi), `sendJson` / `sendEmpty` (her yanıta güvenlik başlıkları), `HttpError` (durum kodu +
  Türkçe hata mesajı).
- TypeScript dosyaları derlenmeden doğrudan çalıştırılır:
  `node --watch --env-file-if-exists=.env.local server/index.ts` (Node 22.9+ tip ayıklama).
- Geliştirmede arayüz API'ye Vite'ın `/api` proxy'si üzerinden (`127.0.0.1:3001`) ulaşır;
  böylece tarayıcı açısından tek origin vardır ve CORS gerekmez.

## Sonuçlar

### Olumlu

- Çalışma zamanı bağımlılığı yalnızca `mssql`; tedarik zinciri yüzeyi küçük.
- İstek yaşam döngüsü tamamen görünür; gövde sınırı, hata biçimi ve güvenlik başlıkları tek
  yerde kontrol edilir.
- Sunucu için ayrı bir derleme adımı yok.

### Olumsuz / Ödünler

- Yönlendirme, gövde doğrulama, çerez ayrıştırma gibi çerçevelerin hazır verdiği işler elle
  yazılır ve test edilmelidir.
- Tüm uç noktalar tek dosyada (`server/index.ts`, ~1200 satır); büyüdükçe okunabilirlik düşer.
- Derlemesiz çalıştırma yalnızca "silinebilir" TypeScript sözdizimini destekler (`enum`,
  `namespace`, parametre özellikleri kullanılamaz).
- Üretim ortamında statik dosya sunumu ve `/api` yönlendirmesi için ayrı bir çözüm (ters vekil
  vb.) gerekir. ⚠ Doğrulanacak: üretim dağıtım şekli belirlenmedi.

### Takip edilecekler

- Uç nokta sayısı arttığında yönlendiricinin kaynak bazlı modüllere bölünmesi.

## Değerlendirilen alternatifler

⚠ Doğrulanacak:

- **Express** — yaygın, geniş ara katman ekosistemi; ek bağımlılık.
- **Fastify** — şema tabanlı doğrulama ve yüksek performans; öğrenme maliyeti.
- **Hono** — hafif, çok çalışma zamanlı; yeni.

## İlgili

- Kod: `server/index.ts`, `vite.config.ts`, `package.json` (`dev:api`)
