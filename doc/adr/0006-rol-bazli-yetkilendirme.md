# ADR-0006: Üç rollü, izin tabanlı yetkilendirme

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-16 (geriye dönük kayıt)
- **Karar vericiler:** —

## Bağlam

Mağaza müşterileri ile mağazayı yöneten personel aynı kullanıcı tablosunda. Katalog yönetimi
yapan personelin kullanıcı ve rol yönetimine erişmemesi gerekiyor.

## Karar

- Üç sabit rol vardır: `admin`, `product_manager`, `customer`. Rol, `AppUsers.role` sütununda
  `CHECK` kısıtıyla sınırlandırılır.
- Uç noktalar rolleri değil **izinleri** kontrol eder: `users:manage`, `products:manage`.
  Rol → izin eşlemesi tek bir saf fonksiyondadır (`hasPermission`):
  - `admin` → tüm izinler
  - `product_manager` → `products:manage`
  - `customer` → yönetim izni yok; yalnızca kendi hesabı, sepeti, favorileri ve adresleri
    (`requireCustomer`)
- Yetki kontrolü sunucuda yapılır; arayüzdeki menü gizleme yalnızca kullanıcı deneyimi içindir.
- Yönetici kendi hesabının rolünü düşüremez veya hesabını devre dışı bırakamaz; son aktif
  yöneticinin devre dışı bırakılması veya rolünün değiştirilmesi de engellenir (HTTP 409).

## Sonuçlar

### Olumlu

- Kurallar tek yerde; birim testi kolay.
- Yeni bir izin eklemek uç noktaları rol adlarından bağımsız tutar.

### Olumsuz / Ödünler

- Roller ve izinler kodda sabit; çalışma zamanında yeni rol tanımlanamaz.
- Personel aynı anda müşteri olarak alışveriş yapamaz (tek rol).

### Takip edilecekler

- ⚠ Doğrulanacak: Sipariş yönetimi gibi yeni modüller geldiğinde (ör. `orders:manage`) rol
  setinin genişletilmesi gerekip gerekmediği.

## Değerlendirilen alternatifler

⚠ Doğrulanacak:

- **Uç noktalarda doğrudan rol kontrolü** — daha basit ama rol eklendikçe dağınık hale gelir.
- **Veritabanında dinamik rol/izin tabloları** — esnek; bu ölçek için fazla karmaşık.

## İlgili

- Kod: `server/authorization.ts`, `server/index.ts` (`requireUser`, `requireCustomer`,
  `requirePermission`)
- ADR-0004
