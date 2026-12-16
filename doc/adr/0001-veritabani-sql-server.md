# ADR-0001: Veritabanı olarak SQL Server ve ORM'siz parametreli SQL

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-16 (geriye dönük kayıt)
- **Karar vericiler:** —

## Bağlam

Uygulama; ürün, kullanıcı, sepet, favori ve teslimat adresi verilerini kalıcı ve ilişkisel
biçimde saklamalı. Sepet ve favoriler hem kullanıcıya hem ürüne bağlı; ürün veya kullanıcı
silindiğinde ilişkili kayıtların tutarlı kalması gerekiyor.

⚠ Doğrulanacak: SQL Server'ın seçilme nedeni (mevcut kurum altyapısı, ekip deneyimi, lisans
durumu, barındırma ortamı vb.).

## Karar

- Kalıcı veri **Microsoft SQL Server** üzerinde tutulur; erişim `mssql` paketiyle yapılır.
- ORM veya sorgu oluşturucu kullanılmaz. Sorgular `server/index.ts` içinde elle yazılır ve
  **her zaman** `request.input(ad, tip, değer)` ile parametreli gönderilir; kullanıcı girdisi
  SQL metnine birleştirilmez.
- Bağlantı havuzu: en fazla 10 bağlantı, 15 sn bağlantı/istek zaman aşımı.
- Bütünlük kuralları veritabanında da uygulanır: `CHECK` (rol, fiyat ≥ 0, stok ≥ 0, miktar
  1–1000), `UNIQUE` (e-posta, SKU) ve `ON DELETE CASCADE` yabancı anahtarlar.

## Sonuçlar

### Olumlu

- Bağımlılık az; üretilen SQL tamamen görünür ve SQL Server'a özgü özellikler (`OUTPUT INSERTED`,
  `SYSUTCDATETIME()`) doğrudan kullanılabilir.
- Parametreli sorgular SQL enjeksiyonuna karşı koruma sağlar; tip bilgisi (`NVarChar(150)` vb.)
  sütun uzunluklarıyla eşleşir.
- Kurallar veritabanı seviyesinde de korunduğu için hatalı bir API kodu tutarsız veri yazamaz.

### Olumsuz / Ödünler

- Satır tipleri (`UserRow`, `CartItemRow` …) elle yazılır; şema ile TypeScript tipleri arasında
  otomatik bir senkronizasyon yoktur.
- Sorgular tek dosyada büyüdükçe bakım zorlaşır.
- Geliştirme ve test için çalışan bir SQL Server örneği gerekir; hafif bir yerel alternatif yok.

### Takip edilecekler

- `sql.js` ve `fake-indexeddb` hâlâ `devDependencies` içinde ancak kodda kullanılmıyor.
  ⚠ Doğrulanacak: Daha önce tarayıcı içi bir veritabanından SQL Server'a geçildiyse bu bilgi
  buraya eklenmeli; ardından paketler kaldırılmalı.
- Sorgu sayısı arttığında veri erişim katmanının ayrı modüllere bölünmesi değerlendirilmeli.

## Değerlendirilen alternatifler

⚠ Doğrulanacak — aşağıdakiler olası alternatiflerdir, gerçekten değerlendirilip
değerlendirilmediği teyit edilmeli:

- **PostgreSQL / MySQL** — açık kaynak ve yaygın barındırma seçenekleri var.
- **SQLite / sql.js** — kurulum gerektirmez ama çok kullanıcılı sunucu senaryosu için zayıf.
- **ORM (Prisma, Drizzle, TypeORM)** — tip güvenliği ve migration sağlar, ek bağımlılık ve
  soyutlama getirir.

## İlgili

- Kod: `server/index.ts` (`initializeDatabase`, tüm sorgular)
- ADR-0003 (şema yönetimi)
