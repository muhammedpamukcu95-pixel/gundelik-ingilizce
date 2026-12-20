# Ek tasarım: İleri seviye, Podcast ve Okuma (2026-12-20)

Ana tasarım: `2026-12-20-gundelik-ingilizce-design.md`. Kullanıcı geri bildirimi: içerik çok temel; B1–B2–C1 konuşmalar, podcast ve okuma istendi.

## Kullanıcı kararları
- Mevcut 100 diyalog kalır; üstüne eklenir.
- Konular: İş ve kariyer (`career`), Fikir tartışma (`debate`), Günlük hayat dramaları (`drama`), Kültür ve sohbet (`culture`).
- 44 zor diyalog (konu başına 11: 3×B1, 4×B2, 4×C1), 10–16 satır, mevcut 4 adım.
- 16 podcast (konu başına 4, B2–C1), iki sunucu, 3–5 dk (30–70 satır): baştan çalma + satır vurgusu, metni gizle, hız, ifadeye dokununca anlam, 4–5 anlama sorusu. Tamamla/Rol yap yok.
- 16 okuma metni (konu başına 4; B1/B2/C1 karışık, 200–350 kelime): telifi düşmüş klasiklerin günümüz İngilizcesiyle uyarlamaları (kaynak, yazar, yıl, "kamu malı – uyarlama") ve özgün makaleler. Her kelimeye dokununca: tür, gündelik anlam, resmî anlam/kullanım, varsa teknik anlam (alanıyla), örnek; ▶ telaffuz; tekrar listesine ekleme. Kelime anlamı yalnızca okuma metinlerinde.
- Hepsi özgün/kamu malı uyarlama, CC BY 4.0, internetsiz; konu konu yayınlanır.
- Ses: iOS eğlence sesleri hiç seçilmez; kaliteli ses öne; kullanıcı A/B sesini seçebilir (yapıldı).

## Yaklaşım (Claude'un kararları)
- Konular `Place` olarak eklenir (`group: 'advanced'`); ana ekranda "İleri seviye" başlığı altında. Podcastler `Dialog` ile aynı veri yapısında, `kind: 'podcast'`.
- Okuma: yeni `Reading` tipi + ortak kelime sözlüğü (`Word`). Doğrulayıcı, okuma metinlerindeki her kelimenin (sık kullanılan dilbilgisi kelimeleri hariç) sözlükte karşılığı olmasını şart koşar.
- Yazım biçimi yine sade metin (`content/src/<konu>.txt`, `content/src/readings/<konu>.txt`, `content/src/words.txt`), `npm run content` ile JSON.
- Ana ekran: Mekânlar · İleri seviye · Okuma.
