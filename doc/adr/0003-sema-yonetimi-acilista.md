# ADR-0003: Veritabanı şemasının API açılışında idempotent SQL ile kurulması

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-16 (geriye dönük kayıt)
- **Karar vericiler:** —

## Bağlam

Yeni bir geliştirici veya ortam, boş bir `KARTON` veritabanıyla uygulamayı ek adım olmadan
çalıştırabilmeli. Proje erken aşamada ve şema sık değişiyor.

## Karar

- API açılışında `initializeDatabase()`, her tablo için `IF OBJECT_ID(...) IS NULL CREATE TABLE`
  bloklarını tek sorguda çalıştırır.
- Mevcut tablolara eklenen sütunlar `IF COL_LENGTH(...) IS NULL ALTER TABLE ... ADD` ile eklenir
  (örnek: `AppUsers.phone`).
- Aynı adımda, aktif yönetici yoksa `ADMIN_EMAIL` / `ADMIN_PASSWORD` ile ilk yönetici oluşturulur;
  `SEED_DEMO_PRODUCTS=true` ise ve katalog boşsa örnek ürünler eklenir.
- Ayrı bir migration aracı veya sürüm tablosu kullanılmaz.

## Sonuçlar

### Olumlu

- Kurulum: boş veritabanı + ortam değişkenleri yeterli.
- Betik idempotent; her açılışta güvenle tekrar çalışır.

### Olumsuz / Ödünler

- Şemanın hangi sürümde olduğu kayıt altında değil; hangi değişikliğin hangi ortama
  uygulandığı izlenemez.
- Yalnızca "ekleme" tipi değişiklikler güvenli. Sütun yeniden adlandırma, tip değiştirme,
  kısıt güncelleme ve veri dönüştürme bu modelde kırılgandır.
- Geri alma (down migration) yok.
- API kullanıcısı DDL yetkisine sahip olmak zorunda; üretimde en az yetki ilkesiyle çelişir.

### Takip edilecekler

- ⚠ Doğrulanacak: İlk üretim dağıtımından önce sürümlü migration'lara geçilmesi
  (ör. numaralı `.sql` dosyaları + `SchemaVersions` tablosu) ve API'nin DDL yetkisiz bir
  kullanıcıyla çalıştırılması önerilir. Bu, yeni bir ADR ile bu kaydın yerini almalı.

## Değerlendirilen alternatifler

⚠ Doğrulanacak:

- **Numaralı SQL migration dosyaları + sürüm tablosu** — basit, izlenebilir; küçük bir
  çalıştırıcı yazmak gerekir.
- **Araç tabanlı migration (Flyway, DbUp, Prisma/Drizzle migrate)** — olgun; ek bağımlılık.

## İlgili

- Kod: `server/index.ts` → `initializeDatabase()`
- ADR-0001
