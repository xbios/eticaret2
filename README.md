# KARTON E-Ticaret

React, TypeScript, Vite ve Microsoft SQL Server tabanlı mobilya e-ticaret uygulaması.

Mağaza arayüzü ve `/admin` yönetim paneli; oturum tabanlı kimlik doğrulama, rol bazlı yetkilendirme, ürün ve kullanıcı yönetimi içerir.

## Özellikler

- Ürünleri kategoriye göre listeleme ve ad/kategori/açıklamada arama
- Ürün kataloğu sayfasında kategori, arama ve fiyat filtresi; fiyata ve ada göre sıralama (`/products`)
- Ürün detay sayfası (`/products/:id`)
- Giriş yapmış müşteri hesabına bağlı kalıcı sepet ve favoriler (`/cart`, `/favorites`)
- Müşteri hesabı oluşturma, oturum açma ve profil yönetimi (`/account`)
- Müşteriye özel çoklu teslimat adresi defteri ve ödeme sağlayıcısı seçilene kadar yalnızca checkout incelemesi (`/checkout`)
- Yönetici ve ürün yöneticisi oturumları
- Ürün ekleme, düzenleme ve silme
- Kullanıcı yönetimi ve rol/hesap durumunu kontrol etme
- HttpOnly oturum çerezi ve oturum doğrulama
- SQL Server üzerinden ürün ve kullanıcı verilerini saklama

## Kullanılan Teknolojiler

- React 19
- React DOM 19
- TypeScript 6
- Vite 8
- React Router 7
- TanStack React Query 5
- Tailwind CSS 4
- Lucide React
- Microsoft SQL Server / `mssql`
- Vitest, Testing Library ve jsdom
- Oxlint
- Node.js HTTP API

## Gereksinimler

- Node.js 22.9 veya üzeri
- npm
- Microsoft SQL Server erişimi
- Boş veya kullanılabilir bir SQL Server veritabanı

## Kurulum

1. Bağımlılıkları yükleyin:

```bash
npm install
```

2. SQL Server'da uygulama için bir veritabanı oluşturun. Varsayılan veritabanı adı `KARTON`dur.

3. Örnek ortam dosyasını kopyalayın:

```powershell
Copy-Item .env.example .env.local
```

4. `.env.local` dosyasındaki SQL Server ve oturum bilgilerini düzenleyin.

```dotenv
API_PORT=3001
MSSQL_SERVER=localhost
MSSQL_PORT=1433
MSSQL_DATABASE=KARTON
MSSQL_USER=
MSSQL_PASSWORD=
MSSQL_ENCRYPT=false
MSSQL_TRUST_SERVER_CERTIFICATE=true
SESSION_SECRET=
ADMIN_NAME=KARTON Yönetici
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=
SEED_DEMO_PRODUCTS=true
```

`SESSION_SECRET` en az 32 karakter olmalıdır. Güvenli bir değer üretmek için:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

İlk yönetici hesabı için `ADMIN_EMAIL` ve en az 12 karakterli `ADMIN_PASSWORD` değerlerini tanımlayın. Hesap oluşturulduktan sonra `ADMIN_PASSWORD` değerini ortam dosyasından kaldırabilirsiniz.

## Çalıştırma

İki ayrı terminalde uygulamayı ve API sunucusunu başlatın:

```bash
npm run dev:api
```

```bash
npm run dev
```

- Mağaza: `http://localhost:5173`
- Yönetim paneli: `http://localhost:5173/admin`
- API: `http://localhost:3001`

Vite geliştirme sunucusu `/api` isteklerini API_PORT değerine göre varsayılan olarak `3001` numaralı porta proxy eder.

## Ortam Değişkenleri

| Değişken                         | Açıklama                         | Varsayılan        |
| -------------------------------- | -------------------------------- | ----------------- |
| `API_PORT`                       | API sunucusunun dinleyeceği port | `3001`            |
| `MSSQL_SERVER`                   | SQL Server adresi                | `localhost`       |
| `MSSQL_PORT`                     | SQL Server portu                 | `1433`            |
| `MSSQL_DATABASE`                 | Veritabanı adı                   | `KARTON`          |
| `MSSQL_USER`                     | SQL Server kullanıcı adı         | -                 |
| `MSSQL_PASSWORD`                 | SQL Server parolası              | -                 |
| `MSSQL_ENCRYPT`                  | Bağlantıda şifrelemeyi kullan    | `false`           |
| `MSSQL_TRUST_SERVER_CERTIFICATE` | Sunucu sertifikasına güven       | `true`            |
| `SESSION_SECRET`                 | Oturum imzalama anahtarı         | Zorunlu           |
| `ADMIN_NAME`                     | İlk yönetici adı                 | `KARTON Yönetici` |
| `ADMIN_EMAIL`                    | İlk yönetici e-posta adresi      | -                 |
| `ADMIN_PASSWORD`                 | İlk yönetici parolası            | -                 |
| `SEED_DEMO_PRODUCTS`             | Katalog boşsa örnek ürün ekle    | `true`            |

`SEED_DEMO_PRODUCTS=false` ayarıyla ilk açılışta örnek ürünlerin eklenmesini engelleyebilirsiniz.

## Kullanılabilir Komutlar

| Komut             | Açıklama                                               |
| ----------------- | ------------------------------------------------------ |
| `npm run dev`     | Vite geliştirme sunucusunu başlatır                    |
| `npm run dev:api` | API sunucusunu izleme modunda başlatır                 |
| `npm run build`   | TypeScript kontrolünü ve üretim derlemesini çalıştırır |
| `npm run lint`    | Oxlint ile kod denetimi yapar                          |
| `npm run preview` | Üretim derlemesini yerel olarak önizler                |
| `npm test`        | Vitest testlerini çalıştırır                           |

## Kullanıcı Rollerine göre Yetki

- **Yönetici:** Genel bakış, kullanıcı ve ürün yönetimi
- **Ürün yöneticisi:** Ürün kataloğu yönetimi
- **Müşteri:** Mağaza hesabı; yönetim paneline erişemez

## Proje Dizini

```text
src/
  App.tsx             Mağaza arayüzü
  admin/              Yönetim paneli bileşenleri ve API istemcisi
server/
  index.ts            HTTP API ve SQL Server işlemleri
  authorization.ts    Rol ve izin tanımları
  security.ts         Parola ve oturum güvenliği
doc/
  proje-bilgisi.md    Ek proje notları
```

## Üretim Derlemesi

```bash
npm run build
npm run preview
```

`sifre 251125251125`
