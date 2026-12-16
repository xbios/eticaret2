# Proje Bilgisi

## Genel Bakış

Proje, React ve TypeScript ile geliştirilen; Vite ile çalışan bir web uygulamasıdır. Paket adı `istakip` olarak tanımlanmıştır.

## Teknolojiler

- **React 19** ve **React DOM 19** — Arayüz geliştirme
- **TypeScript 6** — Tip güvenli JavaScript geliştirme
- **Vite 8** — Geliştirme sunucusu ve üretim derlemesi
- **React Router 7** — İstemci tarafı yönlendirme
- **TanStack React Query 5** — Sunucu durumu ve veri önbellekleme
- **Tailwind CSS 4** — Arayüz biçimlendirme
- **Lucide React** — İkonlar
- **mssql** — Microsoft SQL Server erişimi
- **sql.js** — JavaScript ortamında SQL veritabanı desteği
- **Vitest** — Test çalıştırıcısı
- **Testing Library, jsdom ve fake-indexeddb** — Arayüz ve tarayıcı ortamı test desteği
- **Oxlint** — Kod denetimi
- **Node.js** — API sunucusu çalıştırma desteği

## Kullanılabilir Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Vite geliştirme sunucusunu başlatır |
| `npm run dev:api` | API sunucusunu izleme modunda başlatır |
| `npm run build` | TypeScript kontrolünü ve Vite üretim derlemesini çalıştırır |
| `npm run lint` | Oxlint ile kod denetimi yapar |
| `npm run preview` | Üretim derlemesini yerel olarak önizler |
| `npm test` | Vitest testlerini çalıştırır |

## Modül Sistemi

`package.json` içinde `"type": "module"` tanımlıdır; proje ES Modules kullanır.

## Yönetim Paneli ve Veritabanı

Yönetim paneli `/admin` adresinde açılır. Kullanıcı/parola doğrulaması sunucu tarafında yapılır;
oturum sekme boyunca geçerli, HttpOnly ve SameSite çerezinde tutulur. Roller:

- **Yönetici:** kullanıcı/rol ve ürün yönetimi
- **Ürün yöneticisi:** ürün kataloğu yönetimi
- **Müşteri:** mağaza hesabı; yönetim paneline erişemez

Ürün ve kullanıcı kayıtları SQL Server'da tutulur. API tabloları ilk açılışta oluşturur. Node.js
22.9+ ve SQL Server gerekir. Yerel kurulum için:

1. SQL Server'da boş bir `KARTON` veritabanı oluşturun.
2. PowerShell'de `Copy-Item .env.example .env.local` çalıştırın ve `.env.local` içine SQL Server
   bağlantı bilgilerini girin.
3. En az 32 karakterlik rastgele bir `SESSION_SECRET` belirleyin (ör.
   `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`).
   İlk yönetici için
   `ADMIN_EMAIL` ve en az 12 karakterli `ADMIN_PASSWORD` tanımlayın. İlk yönetici oluşturulduktan
   sonra `ADMIN_PASSWORD` değerini ortam dosyasından kaldırabilirsiniz.
4. İki terminalde `npm run dev:api` ve `npm run dev` komutlarını çalıştırın. Arayüz API'ye
   `/api` Vite proxy'si üzerinden bağlanır.

`SEED_DEMO_PRODUCTS=true` yalnızca katalog boş olduğunda örnek ürünleri ekler. Gerçek veride
kullanılmadan önce bu ayarı kapatın.
