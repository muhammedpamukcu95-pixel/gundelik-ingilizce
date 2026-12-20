# Gündelik İngilizce

Kafe, yol tarifi, metro, işyeri, havaalanı gibi gündelik yerlerde kullanılan İngilizce kalıplar, deyimler ve argo üzerine kurulu 100 diyalogla okuma, dinleme ve konuşma alıştırması yapan ücretsiz, reklamsız, veri toplamayan bir uygulama.

- iPhone'da Safari ile açıp **Paylaş › Ana Ekrana Ekle** deyin; uygulama internetsiz de çalışır.
- Konuşma tanıma telefonun içinde çalışır; sesiniz hiçbir sunucuya gönderilmez.
- Kod: MIT lisansı. Diyaloglar ve açıklamalar: CC BY 4.0.

## Geliştirme

```bash
npm install
npm test            # birim testleri
npm run e2e         # tarayıcı testleri
npm run content     # content/src/*.txt → JSON
npm run build
```

Diyalogları düzenlemek için `content/src/<mekân>.txt` dosyalarını değiştirip `npm run content` çalıştırın.
