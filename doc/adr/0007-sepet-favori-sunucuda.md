# ADR-0007: Sepet, favori ve adreslerin sunucuda hesaba bağlı tutulması

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-16 (geriye dönük kayıt)
- **Karar vericiler:** —

## Bağlam

Müşterinin sepeti ve favorileri farklı cihaz ve tarayıcılarda aynı görünmeli. Sepetteki fiyat
ve stok bilgisi istemci tarafından değiştirilememeli.

## Karar

- Sepet (`CartItems`), favoriler (`FavoriteProducts`) ve teslimat adresleri
  (`CustomerAddresses`) SQL Server'da kullanıcı kimliğine bağlı saklanır.
- Bu özellikler yalnızca oturum açmış **müşteri** rolü için kullanılabilir; misafir sepeti yoktur.
- Sepet ve favori tablolarında birincil anahtar `(user_id, product_id)`; aynı ürün iki kez
  eklenemez, miktar 1–1000 aralığındadır.
- Fiyat sepete kopyalanmaz; her okumada güncel ürün fiyatı ve stoku `Products` tablosundan alınır.
- Kullanıcı veya ürün silindiğinde ilişkili sepet/favori/adres kayıtları `ON DELETE CASCADE`
  ile silinir.

## Sonuçlar

### Olumlu

- Cihazlar arası tutarlılık; istemci tarafı manipülasyona karşı sunucu otoritesi.
- Fiyat değişiklikleri sepete anında yansır.

### Olumsuz / Ödünler

- Misafir kullanıcı sepet oluşturamaz; dönüşüm oranını olumsuz etkileyebilir.
- Her sepet/favori işlemi bir API çağrısı gerektirir.
- Ürün silindiğinde müşterinin sepetinden sessizce kaybolur.

### Takip edilecekler

- ⚠ Doğrulanacak: Misafir sepeti (yerel depolama + oturum açınca birleştirme) istenen bir
  özellik mi?
- ⚠ Doğrulanacak: Ürünler için silme yerine `draft` durumuna alma tercih edilmeli mi?

## Değerlendirilen alternatifler

⚠ Doğrulanacak:

- **Yalnızca tarayıcıda (localStorage / IndexedDB) sepet** — sunucu gerektirmez; cihazlar
  arası çalışmaz, fiyat doğrulaması yine sunucuda gerekir.
- **Hibrit: misafir için yerel, oturum açınca sunucu** — en iyi deneyim; birleştirme mantığı
  gerekir.

## İlgili

- Kod: `server/index.ts` (`/api/cart`, `/api/favorites`, `/api/addresses`), `src/CartPage.tsx`,
  `src/FavoritesPage.tsx`, `src/storefrontApi.ts`
- ADR-0001, ADR-0008
