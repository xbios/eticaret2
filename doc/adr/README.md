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
| [0001](0001-eticaret-icerik-ve-admin-kapsami.md) | E-ticaret sitesi içerik ve admin kapsamı | Önerildi |
| [0002](0002-hazir-paket-mi-ozel-gelistirme-mi.md) | Hazır paket mi, özel geliştirme mi? | Kabul edildi |
