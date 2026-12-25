# MPenG — Tasarım

Tarih: 2026-12-24 · Durum: yön onaylandı, bu belge onay bekliyor · Plan: `docs/superpowers/plans/2026-12-24-mpeng.md`
Önceki tasarımlar (2026-12-20) geçerlidir; çeliştiği yerde bu belge esastır.

## 1. Amaç

"Gündelik İngilizce" uygulaması **MPenG** olur. İki hedefi vardır:

1. **YDS:** Hedef 90 ve üstü. Her doğru 1,25 puandır; 90 için 80 soruda 72 doğru gerekir. Varsayılan sınav: 2027-YDS/1, 28 Mart 2027 (Ayarlar'dan değişir).
2. **Konuşma:** YDS'den bağımsız olarak bol dinleme ve sesli tekrar.

Kullanım yeri metro: 10–40 dakikalık oturumlar, internet yok, ekran çoğu zaman kilitli.

## 2. Kullanıcının kararları

- Eski diyalog, podcast ve konuşma alıştırmaları "Pratik" sekmesinde kalır.
- Robotik ve ağır ses gidecek. Ana ses: örneklerden 2 numara (erkek, ABD, `am_michael`). Kullanıcı seçti (2026-12-24).
- Dinleme bölümleri konuşmayı geliştirmek için de kullanılacak.
- Aykut Hoca kelime notlarından, ÖSYM'nin çıkmış sorularından ve Remzi Hoca, Akın Dil, Modadil, Ankara Dil Akademisi kaynaklarından yararlanılacak.
- Mevcut yapı (internetsiz, ücretsiz, hesapsız, veri toplamayan) korunur.
- Uygulamanın adı MPenG.

## 3. Kaynakların kullanımı

| Kaynak | Durum | Uygulamada |
|---|---|---|
| ÖSYM çıkmış sorular | Telif ÖSYM'de; yazılı izin olmadan çoğaltmak ve yayımlamak yasak | Soru metni uygulamaya konmaz. Resmî PDF bağlantısı, telefona indirilen PDF'yi uygulamada internetsiz açma, optik form, süre ve soru tipi analizi |
| Remzi Hoca, Akın Dil, Modadil, Ankara Dil Akademisi | Ücretsiz bölümleri var, açık lisansları yok | Yalnızca resmî sayfalarına bağlantı. Soruları kopyalanmaz |
| Aykut Hoca notları (299 sayfa; metin tanımada 1.844 kelime ve kalıp) | Hocanın kendi eseri | Hangi kelimelerin çalışılacağını belirler. Anlam, örnek ve eş anlamlıları Claude yeniden yazar. PDF depoya konmaz |
| VOA Learning English | Telifsiz (haber ajansı içerikleri hariç) | Metin ve ses |
| Global Voices | CC BY; yazar ve bağlantı zorunlu | Metin; sesi üretilir |
| Vikipedi | CC BY-SA | Metin; sesi üretilir |
| LibriVox, Project Gutenberg | Kamu malı | Sesli kitap ve metin |
| BBC, CNN | Telifli | Kullanılmaz |

**Kullanıcının verdiği belgeler (2026-12-24):**

| Belge | İçerik | Uygulamada |
|---|---|---|
| e-YDS Tarihi Tüm Çıkmış Kelime Soruları | 123 kelime sorusu, anahtar ve Türkçe açıklama | Telefonda PDF'den okunur; 123/123 cevap eşleşti |
| ÖSYM Tüm YDS ve YÖKDİL'ler | 16 YDS (2013–2019) ve 6 YÖKDİL seti (YÖKDİL sayfaları Modadil damgalı) | Telefonda okunur; 1.760/1.760 cevap eşleşti |
| 2026 Kasım YDS | 80 soru, metin resim hâlinde | Soru sayfa görüntüsüyle gösterilir; 80/80 cevap eşleşti |
| Zafer Hoca Çıkmış Kelimeler Modülü | 1.124 kelime; "çoğaltıp paylaşabilirsin, adımızı ve logomuzu kaldırma" | Siteye konmaz (izin, logonun da korunması şartına bağlı); kullanıcı PDF'yi telefonunda ekler |

Soru metinleri depoya ve yayına girmez. Uygulama PDF'yi kullanıcının telefonunda okur, soruyu ve anahtarı orada eşleştirir.
Kelime sıklıkları (kaç kez şık, kaç kez doğru cevap) bu belgelerden sayıldı; sayılar uygulamadadır, cümleler değildir.

Çıkmış sorular 2013–2021 arası 19 tam İngilizce kitapçık ve 2022–2026 arası 10 adet %10'luk kitapçıktır.

## 4. Ekranlar

Alt çubuk: **Bugün · YDS · Dinle · Pratik · Kelimeler**. Ayarlar, Bugün ekranının sağ üstünde.

- **Bugün:** Sınava kalan gün; "Yolculuğun kaç dakika?" (10/20/40) → o süreye sığan liste (kelime tekrarı, okuma, soru, dinleme); "Yolculuk için indir".
- **YDS:** Soru tipine göre çalışma (10 tip), özgün denemeler, Çıkmış Sorular, Yanlışlarım, soru tipi analizi ve tahmini puan.
- **Dinle:** Podcastler, diyaloglar, haberler, sesli kitaplar. Kilit ekranı kontrolü, hız, 15 sn geri/ileri. "Dinle ve tekrarla" modu: cümle çalar, bekler, kullanıcı söyler; konuşma modeli inmişse puanlanır.
- **Pratik:** Bugünkü ana ekranın içeriği (10 mekân, 4 ileri konu, Rol yap).
- **Kelimeler:** Günde 20 yeni kelime, vadesi gelen tekrarlar, liste ve arama. Kart yönleri: anlam seçme, cümlede boşluk, eş anlamlı seçme.

## 5. Ses

- Sesler Kokoro-82M (Apache-2.0) ile önceden üretilir, uygulama MP3 çalar. Telefonun kendi sesi artık diyalog, podcast ve metin okumaz.
- Anlatıcı ve A konuşmacısı `am_michael` (kullanıcının seçimi), B konuşmacısı `af_heart` (iki kişilik konuşmalarda ayırt edilsin diye Claude'un önerisi). Hız 1,0.
- Her bölüm tek dosyadır; böylece ekran kilitliyken bölüm ortasında dosya değişmez.
- İnmemiş ses için robotik yedek çalınmaz: "Bu bölüm inmedi" denir ve metin açık kalır.
- Mevcut içerik yaklaşık 122 dakika ses eder.

## 6. YDS soruları

- Tümü özgün, Claude tarafından yazılır; ÖSYM ya da kurs sorularının uyarlaması değildir.
- 5 şık, kitapçık sırası: kelime 1–6, dil bilgisi 7–16, cloze 17–26, cümle tamamlama 27–36, çeviri 37–42, paragraf 43–62, diyalog 63–67, yakın anlam 68–71, paragraf tamamlama 72–75, bütünlüğü bozan cümle 76–80.
- Her soruda Türkçe açıklama: doğru şık neden doğru, güçlü çeldirici neden yanlış.
- İlk sürüm: 3 özgün deneme (240 soru).

## 7. Olmaması gerekenler

- Telifli soru, metin ya da kelime notunun depoya veya yayına girmesi.
- Kullanıcının ilerlemesinin silinmesi.
- Uygulama açıkken başka sunucuya istek (konuşma modeli indirme hariç). Haberler gece GitHub üzerinde toplanır, uygulamaya kendi adresimizden gelir.
- Robotik sesin geri gelmesi.
- "90 garanti" gibi bir vaat; tahmini puan yalnızca çözülen sorulardan hesaplanır ve öyle etiketlenir.

## 8. Yaklaşımlar

- **Seçilen — mevcut uygulamayı dönüştürmek:** Adres, ilerleme ve internetsiz altyapı korunur.
- Yeni uygulama: temiz başlangıç, ama ilerleme kaybolur ve aynı altyapı ikinci kez yazılır.
- Ses için telefonun daha iyi bir sesi: ücretsiz ve küçük, ama ekran kilidinde durabilir ve cihazdan cihaza değişir. Elendi.

## 9. Riskler

- iPhone'da ana ekran uygulamasının kilit ekranında ses çalması iOS sürümüne göre değişmiş; ilk aşamada kullanıcının iPhone 13'ünde denenir. Çalışmazsa aynı adres Safari'de açılarak dinlenir.
- iPhone, ana ekrandaki eski simgenin adını kendiliğinden MPenG yapmayabilir. Simgeyi silip yeniden eklemek veriyi siler; önce yedek alınır. Uygulama içi ad hemen değişir.
- VOA'da görülen en yeni bölüm Mart 2026'dan; yeni içerik yoksa arşiv kullanılır.
- Çalışma ortamı haber sitelerine erişemiyor; toplayıcı ilk kez GitHub üzerinde gerçek veriyle denenir.

## 10. Claude'un kararları

Ses seçimi, sekme düzeni, günde 20 kelime, 3 deneme, aşama sırası (ses → YDS → kelime → açık kaynaklar), sınav tarihi varsayılanı.
