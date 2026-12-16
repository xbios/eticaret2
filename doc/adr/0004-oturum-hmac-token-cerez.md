# ADR-0004: Oturum için HMAC imzalı token ve HttpOnly çerez

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-16 (geriye dönük kayıt)
- **Karar vericiler:** —

## Bağlam

Müşteriler, ürün yöneticileri ve yöneticiler aynı uygulamada oturum açıyor. Oturum bilgisi
XSS ile çalınamamalı, sunucu tarafında ek oturum deposu gerektirmemeli ve devre dışı bırakılan
bir hesap hemen erişimini kaybetmeli.

## Karar

- Oturum açıldığında `{ userId, exp }` içeren, **HS256 (HMAC-SHA256)** ile imzalı, JWT biçiminde
  bir token üretilir. Uygulama `node:crypto` ile yazılmıştır; JWT kütüphanesi kullanılmaz.
- Doğrulamada: tam üç parça şartı, `timingSafeEqual` ile sabit zamanlı imza karşılaştırması,
  `alg === 'HS256'` zorunluluğu (algoritma değiştirme saldırısına karşı) ve süre kontrolü yapılır.
- Token `karton_session` çerezinde tutulur: `HttpOnly; SameSite=Lax; Path=/; Max-Age=28800`
  (8 saat); üretimde (`NODE_ENV=production`) `Secure` eklenir.
- İmza anahtarı `SESSION_SECRET` ortam değişkeninden gelir; 32 karakterden kısaysa API açılmaz.
- Her korumalı istekte kullanıcı veritabanından yeniden okunur (`requireUser`, `is_active = 1`);
  token yalnızca kimliği taşır, rol ve hesap durumu her seferinde güncel veriden alınır.

## Sonuçlar

### Olumlu

- JavaScript çereze erişemez; XSS ile token sızdırılamaz.
- Sunucuda oturum tablosu yok; durumsuz doğrulama.
- Hesap devre dışı bırakıldığında veya rolü değiştiğinde etkisi bir sonraki istekte görülür.

### Olumsuz / Ödünler

- Tek bir oturum sunucudan iptal edilemez; çıkış yalnızca çerezi siler. Çalınan bir token süresi
  dolana kadar geçerlidir (hesap aktifse).
- `SESSION_SECRET` değişirse tüm oturumlar düşer; anahtar döndürme (rotation) desteği yok.
- Kendi kripto kodumuzun bakımı bizde; `server/security.test.ts` testleri kritik.
- `SameSite=Lax` CSRF'e karşı temel koruma sağlar; ayrı bir CSRF token mekanizması yok.
  ⚠ Doğrulanacak: durum değiştiren uç noktaların yalnızca JSON gövde kabul etmesi bu riski
  yeterince azaltıyor mu?

### Takip edilecekler

- `doc/proje-bilgisi.md` oturumun "sekme boyunca" geçerli olduğunu söylüyor; kodda çerez
  `Max-Age` ile 8 saat kalıcı. Belge ile kod uyumlu hâle getirilmeli. ⚠ Doğrulanacak: hangisi
  amaçlanan davranış?

## Değerlendirilen alternatifler

⚠ Doğrulanacak:

- **Sunucu tarafı oturum tablosu** — anında iptal mümkün; her istekte ek sorgu (zaten
  kullanıcı sorgusu yapılıyor, maliyet farkı küçük).
- **`jsonwebtoken` / `jose` kütüphanesi** — denenmiş kod; ek bağımlılık.
- **Token'ı `localStorage`'da tutup `Authorization` başlığıyla göndermek** — XSS'e açık.

## İlgili

- Kod: `server/security.ts`, `server/index.ts` (`sessionCookie`, `requireUser`),
  `server/security.test.ts`
- ADR-0005, ADR-0006
