# Günlük İngilizce Diyalog Uygulaması — Tasarım Belgesi

Tarih: 2026-12-20 · Durum: Onaylandı (2026-12-20)

## 1. Amaç ve neden

Kullanıcı (ve yakın çevresi) gündelik hayatta en sık karşılaşılan durumlarda — kafe, yol tarifi, otobüs/metro, işyeri, seyahat, havaalanı vb. — İngilizceyi rahat konuşabilmek istiyor. Ders kitabı dili değil; gerçek hayatta kullanılan kalıplar, deyimler ve slang. Uygulama özellikle metroda, internetsiz, kısa oturumlarla kullanılacak.

Uygulama tamamen ücretsiz, açık kaynaklı, reklamsız ve veri toplamayan bir araçtır. Kullanıcı KVKK'yı açıkça önemsiyor: hiçbir kişisel veri ve hiçbir ses kaydı cihazdan çıkmaz.

Kullanıcı kod bilmiyor; geliştirmenin ve bakımın tamamı Claude tarafından yapılacak. Bu yüzden basit, az parçalı, kolay güncellenebilir bir yapı tercih edilir.

## 2. Hedefler

- **Okuma, dinleme ve konuşma** becerilerini, gündelik mekânlara göre gruplanmış diyaloglar üzerinden çalıştırmak.
- Her diyalogda dört adım: **Oku → Dinle → Tamamla → Rol yap**.
- Diyalogda geçen **deyim, slang ve kalıpları** Türkçe anlamı, kısa açıklaması ve ek bir örnek cümleyle göstermek.
- **iPhone'da (öncelik) ve Android'de** çalışmak.
- İlk kurulumdan sonra **tamamen internetsiz** çalışmak (konuşma tanıma dahil).
- Kullanıcının çevresine **tek bir bağlantıyla** dağıtılabilmek.
- İlk sürümde mümkün olduğunca çok içerik: hedef **~100 özgün diyalog** + açık lisanslı cümle havuzundan ek alıştırma cümleleri.

## 3. Kapsam dışı (bu sürümde yok)

- Hesap, giriş, bulut eşitleme, sunucu tarafı.
- İngilizce dışında dil. (Yapı ileride buna kapı kapatmasın ama ilk sürümde hedef değil.)
- İnsan sesi kayıtları; sadece makine sesi.
- Ses ses (fonem düzeyinde) telaffuz puanlaması.
- YouTube/podcast içerikleri (Faz 3; bkz. §10).
- App Store / Play Store yayını.

## 4. Kesinlikle olmaması gerekenler (anti-hedefler)

Bunlardan biri olursa uygulama "çalışsa bile" başarısızdır:

- Kullanıcının sesinin, metninin ya da ilerlemesinin cihaz dışına gönderilmesi.
- Analitik, izleme, üçüncü taraf betik, reklam, dış CDN'den font/kütüphane yükleme.
- Lisansı belirsiz ya da telifli içerik (metin, ses, görsel, font, simge).
- Metroda (çevrimdışı) temel akışlardan herhangi birinin çalışmaması.
- Kullanıcıyı uygulama içi ödeme, kayıt ya da bildirim izniyle rahatsız etmek.

## 5. Kısıtlar

- **Platform:** iOS Safari (ana ekrana eklenmiş web uygulaması, "standalone" mod) birincil hedef; Android Chrome ikincil.
- **Referans cihaz:** iPhone 13, güncel iOS. Performans (özellikle konuşma tanıma süresi) bu cihazda kabul edilebilir olmalı.
- **Çevrimdışı:** Uygulama kabuğu, tüm içerik ve konuşma tanıma modeli ilk açılışta (ya da ilk konuşma alıştırmasında) indirilip cihazda saklanır.
- **Depolama:** iOS, ana ekrana eklenmemiş sitelerin verisini 7 gün kullanılmazsa siler; ana ekrana eklenen uygulamada veri korunur. Bu yüzden uygulama ilk açılışta, ana ekrana eklenmediyse kullanıcıyı Türkçe ve görsel bir yönergeyle buna yönlendirir. Ayrıca kalıcı depolama izni (`navigator.storage.persist`) istenir.
- **Konuşma tanıma:** Safari'nin yerleşik `webkitSpeechRecognition`'ı çevrimdışı çalışmıyor ve sesi Apple'a gönderiyor; **kullanılmaz**. Bunun yerine Whisper (İngilizce) modeli tarayıcıda, cihaz üzerinde çalıştırılır.
- **Maliyet:** Sıfır. Barındırma ücretsiz statik barındırma ile yapılır.
- **Lisans:** Kod MIT. Özgün içerik CC BY 4.0. Tatoeba cümleleri CC BY 2.0 FR (cümle başına yazar ve kaynak gösterilir). Kullanılan her kütüphane, font, model ve ses izin verici lisanslı olmalı; bir `LISANSLAR` / "Hakkında" ekranında listelenir.
- **Arayüz dili:** Türkçe. Öğrenme içeriği İngilizce.

## 6. Yaklaşımlar (değerlendirilen ve seçilen)

| Yaklaşım | Artı | Eksi | Karar |
|---|---|---|---|
| **A) Ana ekrana eklenen web uygulaması (PWA)** | Ücretsiz; Mac, App Store ya da yıllık ücret yok; iPhone + Android tek kod; bağlantıyla dağıtım; güncellemeler otomatik; ana ekrana eklenince veri kalıcı | Safari'nin konuşma tanıması çevrimdışı çalışmadığı için Whisper modeli indirilmeli (~40–80 MB); eski cihazlarda yazıya dökme 1–3 sn sürebilir | **Seçildi** |
| B) Gerçek iOS/Android uygulaması | En iyi cihaz üstü konuşma tanıma (iOS 26 SpeechAnalyzer), daha akıcı | Çevreye dağıtım için yıllık 99 USD Apple geliştirici üyeliği; ücretsiz yol Mac gerektiriyor ve uygulama 7 günde bir yeniden kurulmalı | Reddedildi: "tamamen ücretsiz" hedefiyle çelişiyor |
| C) Önce A, gerekirse B'ye sarmalama | Esneklik | Pratikte A ile aynı başlangıç | A'nın gelecekteki seçeneği olarak not edildi |

Kullanıcı A'yı seçti (2026-12-20).

## 7. Kullanıcı deneyimi

### 7.1 Ekranlar

```
┌──────────────────────────┐
│  Bugün        🔥 4 gün   │
│  [Tekrar: 12 kalıp ▶]    │
│                          │
│  ☕ Kafe        3/10 ✓   │
│  🧭 Yol tarifi  0/10     │
│  🚇 Otobüs/Metro 1/10    │
│  💼 İşyeri      0/10     │
│  ✈️ Havaalanı   0/10     │
│  🧳 Seyahat/Otel 0/10    │
│  …                       │
│  [Sözlük] [Ayarlar]      │
└──────────────────────────┘
```

1. **Ana ekran:** Mekân kartları (ilerleme ile), günlük seri sayacı, "Tekrar" düğmesi (bugün tekrarı gelen kalıp sayısı).
2. **Mekân ekranı:** O mekânın diyalogları; her birinde başlık, seviye etiketi (A2/B1/B2), tamamlanan adımlar.
3. **Diyalog ekranı:** Üstte dört sekme/adım: Oku · Dinle · Tamamla · Rol yap.
4. **Sözlük:** Tüm deyim/slang/kalıplar; aranabilir, mekâna ve türe göre süzülebilir; "zor" işaretlenenler üstte.
5. **Tekrar:** Aralıklı tekrar kartları (bkz. §7.3).
6. **Ayarlar:** Ses (ABD/İngiliz aksanı, hız), Türkçe çeviriyi varsayılan göster/gizle, konuşma modelini indir/sil, ilerlemeyi dışa/içe aktar, Hakkında & Lisanslar.

### 7.2 Diyalog adımları

**Oku**
- Diyalog konuşma balonları halinde, konuşmacı adlarıyla.
- Kalıp/deyim/slang olan ifadeler vurgulu. Dokununca alt panel açılır: ifade, tür (deyim / slang / phrasal verb / kalıp), Türkçe anlamı, kısa açıklama (ne zaman, kime, ne kadar resmî), ek örnek cümle, "Tekrar listeme ekle".
- Her satırın Türkçe çevirisi varsayılan gizli, satıra uzun basınca ya da göz simgesiyle görünür.
- Her satırın yanında ▶ ile o satırı seslendirme.

**Dinle**
- Diyalog baştan sona seslendirilir; iki konuşmacı farklı seslerle (cihazda iki ses varsa).
- Hız: 0.75× / 1× / 1.25×.
- Metin modları: tam metin / sadece kalıplar gizli / tamamen gizli.
- Sonda 2–3 kısa anlama sorusu (çoktan seçmeli, Türkçe ya da İngilizce).

**Tamamla**
- Diyalog, kalıpların yerinde boşluklarla gösterilir.
- 1. tur: şıklardan seçme (doğru + 2–3 makul yanlış).
- 2. tur: yazarak doldurma (büyük/küçük harf ve noktalama hoşgörülü; küçük yazım hatalarına "neredeyse" geri bildirimi).
- Yanlış yapılan kalıplar otomatik olarak tekrar listesine düşer.

**Rol yap**
- Kullanıcı A ya da B rolünü seçer.
- Uygulama karşı rolü seslendirir; kullanıcının sırası gelince satır (isteğe göre gizli ya da görünür) gösterilir, kullanıcı mikrofona basılı tutarak söyler.
- Söylenen, cihaz üstü Whisper ile yazıya dökülür ve beklenen cümleyle kelime kelime karşılaştırılır: eşleşen kelimeler yeşil, eksik/farklı olanlar turuncu. Basit bir yüzde gösterilir; "harika / iyi / tekrar dene" şeklinde yumuşak geri bildirim.
- Kullanıcı kendi kaydını ve doğru sesi art arda dinleyebilir.
- Kayıtlar yalnızca o oturumda bellekte tutulur; kullanıcı isterse cihaza kaydeder. Hiçbir zaman dışarı gönderilmez.
- Konuşma modeli henüz indirilmediyse: "Konuşma alıştırması için modeli bir kez indirmeniz gerekiyor (~X MB, Wi-Fi önerilir)" ekranı. Model yokken de kayıt + geri dinleme + doğru sesle karşılaştırma çalışır (puanlamasız mod).

### 7.3 Tekrar ve motivasyon

- Kalıplar için basit Leitner kutusu sistemi (5 kutu; aralıklar örn. 1, 2, 4, 8, 16 gün). Kartın önü: Türkçe anlam ya da boşluklu örnek cümle; arkası: İngilizce ifade + seslendirme.
- Günlük seri sayacı (en az bir diyalog adımı ya da tekrar oturumu tamamlanınca gün sayılır). Rozet, puan tablosu, ceza yok.

## 8. İçerik

### 8.1 Mekânlar (ilk sürüm)

Kafe/restoran · Yol tarifi · Otobüs/metro/taksi · İşyeri (toplantı, küçük sohbet, e-posta dilini konuşurken) · Havaalanı · Seyahat/otel · Alışveriş/market · Telefon görüşmesi/randevu · Sağlık (eczane, randevu alma — tıbbi tavsiye içermez) · Sosyal ortam/tanışma.

Kullanıcının saydıkları (kafe, yol, otobüs/metro, işyeri, seyahat, havaalanı) önceliklidir ve en çok diyalog onlarda olur.

### 8.2 Diyaloglar

- Hedef: mekân başına ~10, toplam ~100 diyalog; her biri 6–12 satır.
- Seviye karışımı: çoğunluk A2–B1, her mekânda 1–2 B2.
- Dil: güncel, doğal, gündelik İngilizce (ABD ağırlıklı; İngiliz kullanımı farklıysa açıklamada not düşülür).
- Her diyalog en az 3 işaretli kalıp/deyim/slang içerir.
- Yazarı Claude; özgün içerik, CC BY 4.0.
- Her satırın Türkçe çevirisi vardır.
- Kaba/argo düzeyi: gündelik slang evet; küfür ve hakaret içeren ifadeler yok (sadece "bunu duyarsınız ama kullanmayın" notuyla, gerekiyorsa sözlükte).

### 8.3 Kalıp / deyim / slang kayıtları

Her kayıt: ifade, tür, Türkçe anlam, açıklama (kullanım bağlamı, resmiyet düzeyi), uygulamadaki diyaloglardan farklı en az bir örnek cümle (+ Türkçesi), ilgili mekânlar.

### 8.4 Açık kaynaklı ek cümleler

- Kaynak: Tatoeba (İngilizce cümleler ve Türkçe çevirileri; CC BY 2.0 FR). Yalnızca CC BY lisanslı cümleler alınır; CC0 olanlar da kabul.
- Kullanım: her mekân için anahtar kelimelerle seçilmiş ek "pratik cümleleri" (okuma + dinleme + tamamla alıştırması). Kalite süzgeci: çok kısa/uzun, tuhaf ya da eski kullanımlı cümleler elenir; Claude son seçimi elle gözden geçirir.
- Her cümlede Tatoeba kimliği ve yazar adı saklanır; "Hakkında" ekranında ve cümle detayında atıf görünür.
- Bu veri derleme sırasında (geliştirme ortamında) bir kez çekilir ve uygulamaya statik dosya olarak gömülür; uygulama çalışırken Tatoeba'ya bağlanmaz.

## 9. Teknik yön (kararlaştırılanlar)

- **Biçim:** Ana ekrana eklenebilen, çevrimdışı çalışan web uygulaması (PWA), "standalone" görüntü modunda.
- **Konuşma tanıma:** Whisper İngilizce modeli, tarayıcıda cihaz üzerinde. Model ilk konuşma alıştırmasında kullanıcı onayıyla indirilir ve önbelleğe alınır. iPhone 13'te kısa bir cümlenin yazıya dökülmesi ~3 saniyeyi geçmiyorsa daha isabetli "base" boyutu, geçiyorsa "tiny" boyutu kullanılır; ayarlardan değiştirilebilir.
- **Seslendirme:** Cihazın yerleşik konuşma sentezi (Web Speech `speechSynthesis`). Erken bir denemeyle iPhone'da çevrimdışı çalıştığı doğrulanmalı; çalışmazsa yedek plan, izin verici lisanslı bir açık kaynak sesle önceden üretilmiş ses dosyaları.
- **Veri:** İçerik statik JSON; kullanıcı ilerlemesi cihazda IndexedDB'de. Hesap yok.
- **Yedek:** İlerleme tek bir dosya olarak dışa/içe aktarılabilir (telefon değişince).
- **Ağ:** Kurulumdan sonra tek ağ isteği isteğe bağlı model indirme ve uygulama güncellemesi kontrolüdür. Font ve simgeler uygulamayla birlikte gelir.
- **Barındırma (şimdilik):** Çevreyle paylaşım yok. Kullanıcı memnun kalana kadar uygulama yalnızca kullanıcının kendi denemesi için, paylaşılmayan özel bir adreste çalışır. İlk tercih: Claude'un özel (yalnızca kullanıcıya açık) yayın sayfası. Çevrimdışı çalışma (service worker) orada desteklenmiyorsa, kullanıcıyla çevrimdışı test için barındırma seçeneği konuşulur.
- **Barındırma (sonra):** Kullanıcı memnun kalınca ücretsiz statik barındırma (örn. GitHub Pages) ile çevreye tek bağlantıyla dağıtım.

## 10. Fazlar

- **Faz 1 (bu belge):** Uygulama + 10 mekân + ~100 diyalog + sözlük + Tatoeba ek cümleleri + tekrar sistemi + çevrimdışı konuşma alıştırması.
- **Faz 2:** Daha fazla diyalog ve mekân; kullanıcı geri bildirimine göre zorluk ayarı.
- **Faz 3:** Gerçek konuşma kayıtları — yalnızca Creative Commons lisanslı ya da kamu malı kaynaklardan (YouTube/podcast içerikleri varsayılan olarak telifli olduğu için lisans tek tek doğrulanır). Kaynak gösterilir, gerekirse içerik gömülmek yerine bağlantı verilir.

## 11. Başarı ölçütü

- Kullanıcı iPhone 13'ünde, uçak modunda, bir diyaloğu dört adımıyla (konuşma alıştırması dahil) baştan sona tamamlayabiliyor.
- Kullanıcı uygulamayı birkaç hafta kullanıp çevresiyle paylaşmaya değer buluyor.
- (Paylaşım aşamasında) Çevresindeki biri, yalnızca gönderilen bağlantı ve uygulamadaki Türkçe yönergeyle, yardım almadan kurup kullanabiliyor.
- Uygulama hiçbir izleme/analitik isteği yapmıyor (tarayıcı ağ kaydıyla doğrulanır).

## 12. Kullanıcıya sorulan ve cevaplanan sorular

- Cihaz: iPhone 13, güncel iOS. (2026-12-20)
- Yayın: Şimdilik çevreyle paylaşılmayacak; kullanıcı memnun kalınca paylaşılacak. (2026-12-20)

## 13. Geliştiriciye bırakılanlar

Kütüphane seçimi, dosya yapısı, Whisper model boyutu (tiny/base) ve ince ayarları, cevap karşılaştırma eşikleri, görsel tasarım ayrıntıları, Tatoeba süzgeç kuralları, Leitner aralıkları — §4'teki anti-hedeflere ve §5'teki kısıtlara uyduğu sürece.

## 13a. Claude'un kullanıcı adına verdiği kararlar

(Kullanıcının açıkça söylemediği, Claude'un önerisi olarak girenler.)

- Tamamla adımı önce şıklı sonra yazılı; Rol yap adımında yazıya dökme + kelime karşılaştırması + kaydı geri dinleme.
- Leitner tekrar sistemi ve sade günlük seri; rozet/puan tablosu yok.
- ABD aksanı varsayılan, ayarlardan İngiliz aksanı.
- Türkçe satır çevirisi varsayılan gizli.
- Seviye karışımı A2–B1 ağırlıklı.
- Küfür içeren ifadeler diyaloglarda yok.
- İlerlemeyi dosyaya dışa/içe aktarma.
- Ek mekânlar: alışveriş, telefon/randevu, sağlık (idari), sosyal ortam.
