# Kelimeler

İngilizce kelime kartları. Uygulamanın tamamı `App.js`, ikonu `assets/icon.png`.
Kelimeler yalnızca telefonda saklanır, yedeği yoktur.

## 1. IPA üret (GitHub)

github.com'da `kelime-kartlari` adında boş bir repo aç, sonra bu klasörde:

```
git init -b main
git add .
git commit -m "Kelimeler"
git remote add origin https://github.com/KULLANICI_ADIN/kelime-kartlari.git
git push -u origin main
```

Repoda Actions > IPA > son çalıştırma. Yeşil olunca en alttaki Artifacts
bölümünden `Kelimeler` dosyasını indir ve zip'ten çıkar: `Kelimeler.ipa`.

## 2. iPhone'a kur (Sideloadly)

1. Apple'ın sitesindeki iTunes ve iCloud'u kur (Microsoft Store sürümleri değil).
2. https://sideloadly.io adresinden Sideloadly'yi kur.
3. iPhone'u kabloyla bağla, "Bu bilgisayara güven" de.
4. `Kelimeler.ipa` dosyasını Sideloadly'ye sürükle, Apple hesabını yaz, otomatik yenilemeyi aç, Start.
5. iPhone: Ayarlar > Genel > VPN ve Aygıt Yönetimi > hesabına güven.
6. iPhone: Ayarlar > Gizlilik ve Güvenlik > Geliştirici Modu > aç, telefonu yeniden başlat.

## 7 günde bir yenileme

Aynı IPA'yı aynı Apple hesabı ve aynı bundle ID ile yeniden kur.
Uygulamayı önce SİLME: silersen kelimeler gider, üstüne kurarsan kalır.

## Geliştirirken hızlı deneme

`npm install`, `npx expo login`, `npx expo start`, sonra QR kodu Expo Go ile aç.
