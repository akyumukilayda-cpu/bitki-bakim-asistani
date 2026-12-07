# Bitki Bakım Asistanı

Bitkilerini ekle, kaç günde bir sulanacaklarını gir; uygulama hangisinin susadığını gösterir. Sulanmayan bitkiler ekranda solar, sulayınca canlanır.

**Teknolojiler:** Node.js, Express, PostgreSQL, HTML/CSS/JavaScript

## Bilgisayarında çalıştırma
```
npm install
npm start
```
Tarayıcıda http://localhost:3000 adresini aç. DATABASE_URL tanımlı değilse veriler bellekte tutulur (sunucu kapanınca silinir).

## API
| Yöntem | Adres | Açıklama |
|---|---|---|
| GET | /api/plants | Bitkileri listeler |
| POST | /api/plants | Yeni bitki ekler (name, species, interval_days) |
| POST | /api/plants/:id/water | Bitkiyi sulandı olarak işaretler |
| DELETE | /api/plants/:id | Bitkiyi siler |

## Render'da yayınlama
1. Projeyi GitHub'a yükle.
2. render.com'da GitHub ile giriş yap.
3. New → Postgres → Free planı seçip veritabanı oluştur. Oluşunca "Internal Database URL" değerini kopyala.
4. New → Web Service → GitHub reposunu seç. Build Command: `npm install`, Start Command: `npm start`, plan: Free.
5. Environment kısmına `DATABASE_URL` anahtarını ekleyip kopyaladığın adresi yapıştır.
6. Deploy et. Tablo ilk açılışta otomatik oluşur.

Not: Ücretsiz servis bir süre kullanılmazsa uyku moduna geçer; ilk açılış yaklaşık bir dakika sürebilir.
