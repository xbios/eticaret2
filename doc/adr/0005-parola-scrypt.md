# ADR-0005: Parola saklama için scrypt

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-16 (geriye dönük kayıt)
- **Karar vericiler:** —

## Bağlam

Kullanıcı parolaları veritabanında geri döndürülemez biçimde saklanmalı ve sızıntı durumunda
kaba kuvvet saldırılarına karşı dayanıklı olmalı. Ek yerel (native) bağımlılık istenmiyor.

## Karar

- Parolalar Node.js'in yerleşik `crypto.scryptSync` fonksiyonuyla, kullanıcıya özel 16 baytlık
  rastgele salt ile 64 baytlık anahtara dönüştürülür.
- Salt ve hash ayrı sütunlarda hex olarak saklanır (`password_salt`, `password_hash`).
- Doğrulama `timingSafeEqual` ile sabit zamanlı yapılır.
- Tüm parolalar (müşteri kaydı, yönetici tarafından kullanıcı oluşturma/güncelleme, ilk yönetici)
  12–200 karakter olmalıdır. Üst sınır, scrypt'e çok uzun girdi gönderilerek yapılan kaynak
  tüketimini önler.

## Sonuçlar

### Olumlu

- scrypt bellek-yoğun bir KDF'dir; GPU/ASIC saldırılarını zorlaştırır.
- Ek paket gerekmez.

### Olumsuz / Ödünler

- Varsayılan scrypt maliyet parametreleri (N=16384, r=8, p=1) kullanılıyor ve hash ile birlikte
  saklanmıyor. Parametreler ileride artırılırsa eski hash'ler doğrulanamaz; bir sürüm/parametre
  alanı gerekir.
- `scryptSync` olay döngüsünü bloklar; yoğun oturum açma trafiğinde API yanıt süreleri etkilenir.

### Takip edilecekler

- Asenkron `crypto.scrypt` kullanımına geçiş.
- Hash biçimine parametre bilgisinin eklenmesi (ör. `scrypt$N$r$p$salt$hash`).

## Değerlendirilen alternatifler

⚠ Doğrulanacak:

- **Argon2id** — güncel OWASP önerisi; native paket gerektirir.
- **bcrypt** — yaygın; 72 bayt sınırı, native veya yavaş saf JS sürüm.
- **PBKDF2** — yerleşik; bellek-yoğun değil.

## İlgili

- Kod: `server/security.ts` (`hashPassword`, `verifyPassword`)
- ADR-0004
