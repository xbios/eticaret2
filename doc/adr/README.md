# Mimari Karar Kayıtları (ADR)

Bu klasör, KARTON e-ticaret uygulamasındaki önemli mimari kararları ve gerekçelerini tutar.
Her kayıt tek bir kararı anlatır; karar değiştiğinde eski kayıt silinmez, durumu
"Yerini aldı: ADR-XXXX" olarak güncellenir ve yeni bir kayıt açılır.

## Ne zaman ADR yazılır?

- Yeni bir altyapı bileşeni, kütüphane veya servis eklendiğinde ya da çıkarıldığında
- Veri modeli, kimlik doğrulama, yetkilendirme veya API sözleşmesinde yapısal bir değişiklikte
- Geri dönmesi pahalı olan ya da ekipte "bunu neden böyle yaptık?" sorusunu doğuracak her kararda

ADR, kararı uygulayan değişiklikle **aynı PR'da** eklenir.

## Nasıl yazılır?

1. [0000-sablon.md](0000-sablon.md) dosyasını kopyalayın.
2. Sıradaki numarayı verin: `NNNN-kisa-baslik.md` (küçük harf, tire ile).
3. Aşağıdaki dizine bir satır ekleyin.

## Durumlar

| Durum | Anlamı |
| --- | --- |
| Önerildi | Tartışılıyor, henüz uygulanmadı |
| Kabul edildi | Geçerli karar |
| Reddedildi | Değerlendirildi, uygulanmadı |
| Yerini aldı | Daha yeni bir ADR ile değiştirildi |

## Dizin

| No | Başlık | Durum |
| --- | --- | --- |
| [0001](0001-veritabani-sql-server.md) | Veritabanı olarak SQL Server ve ORM'siz parametreli SQL | Kabul edildi |
| [0002](0002-api-duz-node-http.md) | API sunucusu için çerçevesiz `node:http` ve derlemesiz TypeScript | Kabul edildi |
| [0003](0003-sema-yonetimi-acilista.md) | Veritabanı şemasının API açılışında idempotent SQL ile kurulması | Kabul edildi |
| [0004](0004-oturum-hmac-token-cerez.md) | Oturum için HMAC imzalı token ve HttpOnly çerez | Kabul edildi |
| [0005](0005-parola-scrypt.md) | Parola saklama için scrypt | Kabul edildi |
| [0006](0006-rol-bazli-yetkilendirme.md) | Üç rollü, izin tabanlı yetkilendirme | Kabul edildi |
| [0007](0007-sepet-favori-sunucuda.md) | Sepet, favori ve adreslerin sunucuda hesaba bağlı tutulması | Kabul edildi |
| [0008](0008-checkout-inceleme-modu.md) | Ödeme sağlayıcısı seçilene kadar checkout'un yalnızca inceleme modunda kalması | Kabul edildi (geçici) |
| [0009](0009-frontend-yonlendirme-veri-stil.md) | Frontend: yönlendirme, veri çekme ve stil yaklaşımı | Önerildi |

> Not: 0001–0009, uygulama zaten yazıldıktan sonra kod incelenerek geriye dönük oluşturulmuştur.
> "⚠ Doğrulanacak" ile işaretli gerekçeler koddan çıkarılan tahminlerdir; ekip tarafından
> onaylanınca işaret kaldırılmalıdır.
