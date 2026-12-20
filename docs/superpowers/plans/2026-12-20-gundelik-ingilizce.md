# Gündelik İngilizce — Yapım Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** iPhone 13'te ana ekrana eklenip internetsiz çalışan; gündelik mekân diyaloglarıyla okuma, dinleme, tamamlama ve konuşma (rol yapma) çalıştıran, veri toplamayan bir İngilizce öğrenme web uygulaması.

**Architecture:** Vite ile derlenen Preact + TypeScript tek sayfa uygulaması; service worker (vite-plugin-pwa) tüm kabuğu ve içeriği önbelleğe alır. İçerik depoda statik JSON; ilerleme cihazda IndexedDB'de. Seslendirme cihazın `speechSynthesis`'i; konuşma tanıma Web Worker içinde transformers.js + Whisper (`.en`) modeli, ilk kullanımda kullanıcı onayıyla indirilir.

**Tech Stack:** Vite, Preact, TypeScript, vite-plugin-pwa (Workbox), vite-plugin-static-copy, idb, @huggingface/transformers, Vitest + @testing-library/preact + fake-indexeddb, Playwright (WebKit).

**Spec:** `docs/superpowers/specs/2026-12-20-gundelik-ingilizce-design.md`

## Global Constraints

- Arayüz metinleri Türkçe; öğrenme içeriği İngilizce. Uygulama adı (geçici): **Gündelik İngilizce**.
- Çalışma anında izin verilen ağ istekleri yalnızca: uygulamanın kendi kaynağı (same-origin) ve kullanıcı onayıyla `huggingface.co` üzerinden Whisper model dosyaları. CDN, analitik, dış font/simge **yok**.
- transformers.js'in onnxruntime wasm dosyaları paketle birlikte `ort/` altına kopyalanır; `env.backends.onnx.wasm.wasmPaths` buraya işaret eder (varsayılan jsDelivr kullanılmaz).
- Safari `webkitSpeechRecognition` **kullanılmaz**.
- Ses kayıtları yalnızca bellekte; hiçbir koşulda ağa gönderilmez.
- Lisans: kod MIT (`LICENSE`), özgün içerik CC BY 4.0, Tatoeba cümleleri CC BY 2.0 FR / CC0 ve cümle başına yazar + kimlik atfı.
- Referans cihaz: iPhone 13, güncel iOS, ana ekrandan "standalone" açılış.
- Whisper boyutu: ~3 sn'lik cümleyi iPhone 13'te ≤ 3 sn'de yazıya döküyorsa `base`, değilse `tiny` (Task 4 sonucu `DEFAULT_SETTINGS.sttModel`'i belirler).
- Leitner: 5 kutu, aralıklar `[1, 2, 4, 8, 16]` gün.
- Dinleme hızları: `0.75`, `1`, `1.25`.
- Diyalog: 6–12 satır, en az 3 farklı işaretli ifade, seviye `A2 | B1 | B2`, küfür/hakaret yok.
- Yönlendirme hash tabanlı (`#/...`), böylece hangi alt yolda barındırılırsa barındırılsın çalışır.
- Tarih anahtarları kullanıcının yerel saatine göre `YYYY-MM-DD`.

## Review Focus

1. **Mikrofon izni reddedildi / mikrofon yok** → Rol yap çökmez; Türkçe açıklama gösterir ve puansız "sesli okuma" moduyla devam eder. (Test: Task 13)
2. **Model indirmesi yarıda kesildi** (metroya girildi) → durum "hazır" olarak kaydedilmez, "Tekrar dene" çalışır. (Test: Task 3)
3. **Cihazda İngilizce ses yok ya da `speechSynthesis` yok** → seslendirme düğmeleri devre dışı + uyarı; okuma ve tamamlama çalışmaya devam eder. (Test: Task 2, Task 11)
4. **Whisper çıktısında biçim farkı** ("2"/"two", "I'm"/"I am", "OK"/"okay", noktalama, büyük harf) → doğru sayılır. (Test: Task 6)
5. **Bozuk ya da başka uygulamaya ait yedek dosyası içe aktarıldı** → mevcut ilerleme değişmez, Türkçe hata gösterilir. (Test: Task 8)

---

## Dosya yapısı

```
content/places.json                 Place[]
content/phrases/<placeId>.json      Phrase[]
content/dialogs/<placeId>.json      Dialog[]
content/practice.json               PracticeSentence[]
scripts/import-tatoeba.mjs          Tatoeba → practice.json (geliştirme anında)
src/content/{types,markup,validate,index}.ts
src/practice/{compare,blanks}.ts
src/progress/{srs,streak,day}.ts
src/storage/{db,backup}.ts
src/speech/{tts,recorder,audio,stt,sttWorker}.ts
src/app/{router.ts,AppContext.tsx,App.tsx,InstallGuide.tsx}
src/screens/{Home,Place,Review,Glossary,Settings,About,DeviceCheck}.tsx
src/screens/dialog/{DialogScreen,ReadStep,PhraseSheet,ListenStep,CompleteStep,RolePlayStep}.tsx
tests/…  (src ile aynı yapı, *.test.ts[x]);  e2e/*.spec.ts
```

---

### Task 1: Proje iskeleti, test altyapısı, PWA kabuğu

**Files:** Create `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/app/App.tsx`, `public/icons/*`, `LICENSE`, `vitest.config.ts`, `tests/setup.ts`, `playwright.config.ts`, `tests/smoke.test.tsx`

**Interfaces:** Produces: `npm test` (Vitest, jsdom, fake-indexeddb auto), `npm run build` → `dist/` with `sw.js` + `manifest.webmanifest`, `npm run e2e` (Playwright WebKit, `vite preview`).

- [ ] **Step 1:** Write `tests/smoke.test.tsx`: renders `<App/>`, expects text `Gündelik İngilizce`.
- [ ] **Step 2:** Run `npm test` → FAIL (App yok).
- [ ] **Step 3:** Scaffold. `vite.config.ts`: `base: './'`; VitePWA `registerType: 'autoUpdate'`, `workbox.globPatterns: ['**/*.{js,css,html,json,svg,png,wasm,mjs}']`, `maximumFileSizeToCacheInBytes` ≥ 30 MB (ort wasm için); manifest `name: 'Gündelik İngilizce'`, `display: 'standalone'`, `lang: 'tr'`, `start_url: './'`. Simgeler: basit, özgün SVG'den üretilmiş PNG (180, 192, 512). static-copy: `node_modules/@huggingface/transformers/dist/*.wasm` + `*.mjs` (ort) → `ort/`.
- [ ] **Step 4:** `npm test` → PASS; `npm run build` → `dist/sw.js`, `dist/ort/*.wasm` mevcut.
- [ ] **Step 5:** Commit `chore: scaffold app, tests, PWA shell`.

### Task 2: Seslendirme servisi

**Files:** Create `src/speech/tts.ts`, `tests/speech/tts.test.ts`

**Interfaces:**
- Produces: `type Accent = 'en-US' | 'en-GB'`; `isTtsAvailable(): boolean`; `pickVoices(voices: SpeechSynthesisVoice[], accent: Accent): { A: SpeechSynthesisVoice | null; B: SpeechSynthesisVoice | null }`; `speak(text: string, opts: { voice: SpeechSynthesisVoice | null; rate: number }): Promise<void>` (bitince resolve, `cancelSpeech()` ile iptal edilince resolve); `cancelSpeech(): void`; `getVoices(): Promise<SpeechSynthesisVoice[]>` (iOS'ta `voiceschanged` beklenir, 1500 ms zaman aşımı).

- [ ] **Step 1:** Tests: `pickVoices` — (a) `en-US` ve `en-GB` sesleri varken `accent='en-GB'` → A ve B `en-GB`; (b) ≥2 uygun ses → `A !== B`; (c) tek uygun ses → `A === B`; (d) aksan yok ama `en-AU` var → `en-AU` döner; (e) İngilizce ses yok → `{A: null, B: null}`. `isTtsAvailable()` → `window.speechSynthesis` silinmişken `false`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Sıralama: tam aksan eşleşmesi > `localService === true` > diğer `en-*`.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: text-to-speech service`.

### Task 3: Ses kaydı ve cihaz üstü konuşma tanıma

**Files:** Create `src/speech/recorder.ts`, `src/speech/audio.ts`, `src/speech/sttWorker.ts`, `src/speech/stt.ts`, `tests/speech/stt.test.ts`, `tests/speech/recorder.test.ts`

**Interfaces:**
- Produces:
  - `type ModelSize = 'tiny' | 'base'`; model kimliği `` `onnx-community/whisper-${size}.en` ``.
  - `class MicError extends Error { reason: 'denied' | 'unavailable' }`
  - `startRecording(): Promise<{ stop(): Promise<Blob> }>` — `getUserMedia` reddi → `MicError('denied')`, API yok/cihaz yok → `MicError('unavailable')`. iOS için MediaRecorder `audio/mp4` tercih edilir.
  - `blobToPcm16k(blob: Blob): Promise<Float32Array>` — mono, 16 kHz.
  - Worker protokolü: in `{type:'load', size}` | `{type:'transcribe', id: number, pcm: Float32Array}`; out `{type:'progress', loaded: number, total: number}` | `{type:'ready'}` | `{type:'error', message: string}` | `{type:'result', id: number, text: string, ms: number}`.
  - `class SpeechRecognizer { constructor(createWorker: () => Worker); state: 'none' | 'loading' | 'ready' | 'error'; load(size: ModelSize, onProgress: (fraction: number) => void): Promise<void>; transcribe(pcm: Float32Array): Promise<{ text: string; ms: number }> }`
- Worker içinde: `env.allowLocalModels = false`, `env.backends.onnx.wasm.wasmPaths = <BASE>/ort/`; model dosyaları tarayıcı Cache Storage'da kalır (transformers.js varsayılanı).

- [ ] **Step 1:** Tests (sahte Worker ile): (a) `progress` sonra `ready` → `load` resolve, `state === 'ready'`, onProgress 0..1 arası çağrıldı; (b) `progress` sonra `error` → `load` reject, `state === 'error'`; (c) hatadan sonra ikinci `load` + `ready` → `state === 'ready'`; (d) iki eşzamanlı `transcribe` → her biri kendi `id` sonucunu alır; (e) `state !== 'ready'` iken `transcribe` → reject. Recorder: `getUserMedia` `NotAllowedError` fırlatınca `MicError` `reason === 'denied'`; `navigator.mediaDevices` yokken `reason === 'unavailable'`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement `recorder.ts`, `audio.ts` (decodeAudioData + OfflineAudioContext ile yeniden örnekleme), `stt.ts`, `sttWorker.ts` (`pipeline('automatic-speech-recognition', modelId, { progress_callback })`; quantization seçimi uygulayıcıda, iPhone 13'te Task 4'te ölçülür).
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: on-device speech recognition and recorder`.

### Task 4: Cihaz testi ekranı + yayın + KULLANICI KONTROL NOKTASI

Amaç: Geri kalan işi kurmadan önce dört varsayımı kullanıcının iPhone 13'ünde doğrulamak.

**Files:** Create `src/screens/DeviceCheck.tsx`, `tests/screens/DeviceCheck.test.tsx`; Modify `src/app/App.tsx` (geçici olarak ana ekran = DeviceCheck).

**Interfaces:** Consumes Task 2–3. Produces `<DeviceCheck/>` (sonra Ayarlar → "Cihaz testi" olarak kalır).

- [ ] **Step 1:** Test: ekran şu satırları gösterir: `Çevrimdışı hazır` (SW etkin mi), `Ana ekrandan açıldı` (standalone mı), `İngilizce sesler: N`, `Mikrofon`, `Konuşma modeli (tiny/base)`; "Sesli oku" düğmesi `speak` çağırır.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement: her model için "İndir" → ilerleme çubuğu → "Söyle" (basılı tut, kaydet) → yazıya dökülen metin + süre (ms).
- [ ] **Step 4:** Run → PASS; `npm run build`.
- [ ] **Step 5:** `dist/`'i Claude'un özel yayın sayfası (artifact, `publish_files`) olarak yayınla. Masaüstü WebKit'te (Playwright) SW'nin kaydolduğunu kontrol et. Kaydolmuyorsa kullanıcıya bildir ve barındırma seçeneğini sor (spec §9).
- [ ] **Step 6 — Kullanıcı:** iPhone 13'te: Safari'de aç → Ana Ekrana Ekle → ana ekrandan aç → iki modeli Wi-Fi'de indir → uçak modu → uygulamayı kapat/aç → seslendirme, kayıt ve iki modelle birer cümle dene; ekranın görüntüsünü gönder.
- [ ] **Step 7:** Sonuçları spec §12'ye yaz; `DEFAULT_SETTINGS.sttModel` kararını ver (≤ 3000 ms → `base`); seslendirme çevrimdışı çalışmadıysa yedek plan (önceden üretilmiş ses) için kullanıcıyla konuş, plana görev ekle. Commit `docs: record device check results`.

### Task 5: İçerik tipleri, işaretleme ve doğrulayıcı

**Files:** Create `src/content/types.ts`, `src/content/markup.ts`, `src/content/validate.ts`, `src/content/index.ts`, `content/places.json`, `content/phrases/cafe.json`, `content/dialogs/cafe.json` (1 örnek diyalog), `content/practice.json` (`[]`), `tests/content/markup.test.ts`, `tests/content/validate.test.ts`, `tests/content/content.test.ts`

**Interfaces:**
- Produces (`types.ts`):
```ts
type Level = 'A2' | 'B1' | 'B2';
type PhraseKind = 'idiom' | 'slang' | 'phrasal_verb' | 'pattern';
interface Place { id: string; titleTr: string; icon: string; order: number }
interface Phrase { id: string; text: string; kind: PhraseKind; meaningTr: string; noteTr: string;
  example: { en: string; tr: string }; placeIds: string[] }
interface Line { speaker: 'A' | 'B'; en: string; tr: string }   // en: "Can I [[to-go|get it to go]]?"
interface Question { promptTr: string; options: string[]; answerIndex: number }
interface Dialog { id: string; placeId: string; titleTr: string; level: Level;
  speakers: { A: string; B: string }; lines: Line[]; questions: Question[] }
interface PracticeSentence { id: string; placeId: string; en: string; tr: string;
  source: { tatoebaId: number; author: string; license: 'CC BY 2.0 FR' | 'CC0' } }
interface ContentBundle { places: Place[]; phrases: Phrase[]; dialogs: Dialog[]; practice: PracticeSentence[] }
```
  - `type Segment = { kind: 'text'; text: string } | { kind: 'phrase'; text: string; phraseId: string }`
  - `parseLine(en: string): Segment[]`; `plainText(en: string): string`; `phraseIdsOf(d: Dialog): string[]` (tekrarsız, sırayla)
  - `validateContent(b: ContentBundle): string[]` (boş dizi = geçerli; her hata Türkçe değil, geliştirici için İngilizce kısa mesaj)
  - `loadContent(): ContentBundle` (`import.meta.glob('/content/**/*.json', { eager: true })`)
- Place id'leri (sırayla): `cafe`, `directions`, `transit`, `work`, `airport`, `travel`, `shopping`, `phone`, `health`, `social`.

- [ ] **Step 1:** Tests: `parseLine("Can I [[to-go|get it to go]]?")` → `[{text,'Can I '},{phrase,'get it to go','to-go'},{text,'?'}]`; `plainText` aynı satır → `"Can I get it to go?"`; bozuk işaretleme `"[[x|"` düz metin olarak kalır. `validateContent` hataları: yinelenen id; bilinmeyen `phraseId`; 3'ten az farklı ifade; satır sayısı 6–12 dışı; bilinmeyen `placeId`; `answerIndex` aralık dışı; boş `tr`; `Phrase.example.en` bir diyalog satırının `plainText`'iyle aynı; küfür listesindeki kelime (`src/content/validate.ts` içinde küçük sabit liste). `content.test.ts`: `validateContent(loadContent())` → `[]`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement + örnek kafe diyaloğu ve ifadeleri. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: content model, markup parser, validator`.

### Task 6: Cevap karşılaştırma

**Files:** Create `src/practice/compare.ts`, `tests/practice/compare.test.ts`

**Interfaces:** Produces `normalize(s: string): string[]`; `compareSpoken(expected: string, heard: string): { words: { text: string; status: 'ok' | 'missed' }[]; score: number; verdict: 'great' | 'good' | 'retry' }`; `checkTyped(expected: string, typed: string): 'correct' | 'almost' | 'wrong'`.

- [ ] **Step 1:** Tests:
  - `normalize("I'm OK, thanks!")` → `['i','am','okay','thanks']`; `normalize("Gate 2")` → `['gate','two']` (0–20 sayılar kelimeye); `normalize("can't")` → `['can','not']`; `normalize("won't")` → `['will','not']`.
  - `compareSpoken("Can I get it to go?", "can i get it to go")` → `score 1`, `verdict 'great'`.
  - `compareSpoken("Could I get a latte, please?", "could i get latte")` → `words` içinde `a` ve `please` `missed`, `score` = 4/6, `verdict 'good'`.
  - `compareSpoken("Where is the platform?", "hello")` → `verdict 'retry'`. Eşikler: `≥ 0.85 great`, `≥ 0.6 good`.
  - `checkTyped("get it to go", "Get it to go.")` → `'correct'`; `checkTyped("get it to go", "get it too go")` → `'almost'`; `checkTyped("get it to go", "take away")` → `'wrong'`. "Almost" sınırı: normalize edilip boşlukla birleştirilmiş metinde Levenshtein ≤ `max(1, floor(len/8))`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (kelime hizalama LCS ile). **Step 4:** PASS. **Step 5:** Commit `feat: answer comparison`.

### Task 7: Aralıklı tekrar ve seri

**Files:** Create `src/progress/day.ts`, `src/progress/srs.ts`, `src/progress/streak.ts`, `tests/progress/*.test.ts`

**Interfaces:** Produces `localDay(d: Date): string`; `addDays(day: string, n: number): string`; `INTERVALS = [1,2,4,8,16]`; `interface PhraseCard { phraseId: string; box: 1|2|3|4|5; due: string }`; `newCard(phraseId: string, today: string): PhraseCard`; `review(card: PhraseCard, correct: boolean, today: string): PhraseCard`; `dueCards(cards: PhraseCard[], today: string): PhraseCard[]`; `interface Streak { current: number; best: number; lastDay: string | null }`; `recordActivity(s: Streak, today: string): Streak`.

- [ ] **Step 1:** Tests: `addDays('2026-12-31', 1)` → `'2027-01-01'`; `newCard('x','2026-12-20')` → box 1, due `'2026-12-20'`; box 1 doğru → box 2, due +2; box 5 doğru → box 5, due +16; box 4 yanlış → box 1, due +1; `dueCards` due ≤ today olanları döner. Seri: `lastDay null` → 1; aynı gün → değişmez; dün → +1 ve `best` güncellenir; 2 gün önce → 1.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit `feat: spaced repetition and streak`.

### Task 8: Cihaz içi depolama ve yedek

**Files:** Create `src/storage/db.ts`, `src/storage/backup.ts`, `tests/storage/db.test.ts`, `tests/storage/backup.test.ts`

**Interfaces:**
- Produces: `type StepName = 'read' | 'listen' | 'complete' | 'roleplay'`; `interface DialogProgress { dialogId: string; done: Record<StepName, boolean> }`; `interface Settings { accent: Accent; rate: 0.75 | 1 | 1.25; showTr: boolean; sttModel: ModelSize; sttModelReady: ModelSize | null; installGuideDismissed: boolean }`; `DEFAULT_SETTINGS = { accent:'en-US', rate:1, showTr:false, sttModel:'base', sttModelReady:null, installGuideDismissed:false }`;
- `interface Store { getProgress(id: string): Promise<DialogProgress>; allProgress(): Promise<DialogProgress[]>; markStep(id: string, step: StepName): Promise<void>; getCards(): Promise<PhraseCard[]>; putCard(c: PhraseCard): Promise<void>; getStreak(): Promise<Streak>; putStreak(s: Streak): Promise<void>; getSettings(): Promise<Settings>; putSettings(s: Settings): Promise<void> }`; `openStore(dbName?: string): Promise<Store>` (varsayılan `'gundelik-ingilizce'`).
- `exportBackup(store: Store): Promise<string>` → JSON `{ app: 'gundelik-ingilizce', version: 1, exportedAt, progress, cards, streak, settings }`; `importBackup(store: Store, json: string): Promise<{ ok: true } | { ok: false; reason: 'invalid' | 'wrong_app' | 'newer_version' }>` — tek IndexedDB işleminde, ya hep ya hiç.

- [ ] **Step 1:** Tests: yeni depo → `getSettings()` = `DEFAULT_SETTINGS`, bilinmeyen diyalog → tüm adımlar `false`; `markStep` kalıcı (depoyu yeniden aç, oku). Yedek: dışa aktar → yeni depoya içe aktar → aynı veri; `'{bozuk'` → `{ok:false, reason:'invalid'}` ve mevcut veri değişmemiş; `app: 'baska'` → `'wrong_app'`; `version: 2` → `'newer_version'`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement (`idb`). **Step 4:** PASS. **Step 5:** Commit `feat: on-device storage and backup`.

### Task 9: Uygulama kabuğu, yönlendirme, Ana ekran, Mekân ekranı

**Files:** Create `src/app/router.ts`, `src/app/AppContext.tsx`, `src/screens/Home.tsx`, `src/screens/Place.tsx`, tests; Modify `src/app/App.tsx` (DeviceCheck yerine router).

**Interfaces:**
- Produces: `type Route = {name:'home'} | {name:'place'; placeId: string} | {name:'dialog'; dialogId: string; step: StepName} | {name:'review'} | {name:'glossary'} | {name:'settings'} | {name:'about'} | {name:'device-check'}`; `parseHash(h: string): Route` (bilinmeyen → home); `toHash(r: Route): string` (örn. `#/dialog/cafe-01/listen`); `useRoute(): Route`; `navigate(r: Route): void`.
- `AppContext` = `{ content: ContentBundle; store: Store; settings: Settings; setSettings(s: Settings): Promise<void>; completeStep(dialogId: string, step: StepName): Promise<void>; refresh(): void }`, `useApp()`. `completeStep` = `markStep` + `recordActivity(streak, localDay(new Date()))` + `refresh()`; Task 10–13 adımları bitirmek için yalnızca bunu kullanır.

- [ ] **Step 1:** Tests: `completeStep('cafe-01','read')` → ilerleme kaydedildi ve seri 1; her Route için `parseHash(toHash(r))` eşit; `parseHash('#/xyz')` → home. Home: 10 mekân kartı `order` sırasıyla; bir kafe diyaloğunun 4 adımı tamamken kartta `1/N`; seri `🔥 3 gün`; tekrar düğmesi bugün vadesi gelen kart sayısını gösterir (`Tekrar: 2 kalıp`), 0 ise devre dışı. Place: diyalog listesi, seviye etiketi, tamamlanan adım sayısı `2/4`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement (sade, mobil öncelikli CSS; sistem fontu; açık/koyu tema `prefers-color-scheme`). **Step 4:** PASS. **Step 5:** Commit `feat: app shell, home and place screens`.

### Task 10: Diyalog ekranı ve Oku adımı

**Files:** Create `src/screens/dialog/DialogScreen.tsx`, `ReadStep.tsx`, `PhraseSheet.tsx`, tests

**Interfaces:** Consumes `parseLine`, `speak`, `pickVoices`, `newCard`, `Store`. Produces `<DialogScreen dialogId step/>` (4 sekme: `Oku · Dinle · Tamamla · Rol yap`, tamamlananlarda ✓); `<PhraseSheet phrase onClose/>`.

- [ ] **Step 1:** Tests: ifadeye dokununca sayfa `meaningTr`, `noteTr`, örnek cümle ve türün Türkçesi (`Deyim`/`Argo`/`Phrasal verb`/`Kalıp`) ile açılır; "Tekrar listeme ekle" → `putCard(newCard(...))`, düğme "Listede ✓" olur; `showTr:false` iken Türkçe satır gizli, göz düğmesiyle görünür; `showTr:true` iken görünür; satır ▶ → o satırın konuşmacı sesiyle `speak(plainText)`; "Okudum" → `completeStep(id,'read')`.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat: dialog screen and read step`.

### Task 11: Dinle adımı

**Files:** Create `src/screens/dialog/ListenStep.tsx`, test

- [ ] **Step 1:** Tests (`speak` taklit): "Baştan oynat" satırları sırayla, A/B sesleriyle ve seçili hızla (`0.75|1|1.25`) okur; durdur → `cancelSpeech`; metin modu `Tam metin / Kalıplar gizli / Gizli` (kalıplar gizliyken ifade yerine `____`); sorular: hepsi cevaplanınca doğru sayısı gösterilir ve `completeStep(id,'listen')`; `isTtsAvailable() === false` → "Bu cihazda İngilizce ses bulunamadı" uyarısı, oynat düğmesi devre dışı, sorular yine çözülebilir.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat: listen step`.

### Task 12: Tamamla adımı

**Files:** Create `src/practice/blanks.ts`, `src/screens/dialog/CompleteStep.tsx`, tests

**Interfaces:** Produces `makeChoices(correct: Phrase, pool: Phrase[], rng: () => number): string[]` — doğru + aynı mekândan en fazla 3 farklı çeldirici, karışık; havuz küçükse en az 2 seçenek.

- [ ] **Step 1:** Tests: `makeChoices` 4 benzersiz seçenek, doğru dahil, çeldiriciler aynı `placeIds` içinden; havuzda 1 başka ifade → 2 seçenek; aynı `rng` → aynı sıra. Ekran: 1. tur şıklı — yanlış seçim kırmızı + doğru gösterilir; 2. tur yazılı — `checkTyped` sonucu `Doğru / Neredeyse: <doğrusu> / Yanlış: <doğrusu>`; her iki turda yanlış yapılan ifade için kart yoksa `newCard`, varsa `review(card,false)`; iki tur bitince `completeStep(id,'complete')`.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat: complete step`.

### Task 13: Rol yap adımı

**Files:** Create `src/screens/dialog/RolePlayStep.tsx`, test

**Interfaces:** Consumes `startRecording`, `MicError`, `blobToPcm16k`, `SpeechRecognizer`, `compareSpoken`, `speak`. Uygulama genelinde tek `SpeechRecognizer` örneği `AppContext`'e eklenir (`recognizer: SpeechRecognizer`).

- [ ] **Step 1:** Tests (taklitlerle): rol seçimi A/B; karşı rol satırları seslendirilir, sıra kullanıcıya gelince "Basılı tut ve söyle"; bırakınca → yazıya dök → kelimeler yeşil/turuncu, yüzde, `Harika! / İyi / Tekrar dene`; "Kaydımı dinle", "Doğrusunu dinle" ve "Kaydı telefona kaydet" (Blob'u `<a download>` ile dosya olarak indirir) düğmeleri; `sttModelReady === null` → "Konuşma alıştırması için modeli bir kez indirmeniz gerekiyor (yaklaşık N MB, Wi-Fi önerilir)" + İndir; indirme sürerken ve model yokken puansız mod (kaydet + dinle) çalışır; `MicError('denied')` → "Mikrofon izni verilmedi. Ayarlar › Safari › Mikrofon'dan izin verebilirsiniz. Şimdilik satırları sesli okuyarak devam edebilirsiniz." ve kayıt düğmesi yerine "Sıradaki" düğmesi; son satır bitince `completeStep(id,'roleplay')`. Kayıt `Blob`'u hiçbir `fetch`'e verilmez (test: `fetch` taklidi çağrılmamış).
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat: role-play step`.

### Task 14: Tekrar, Sözlük, Ayarlar, Hakkında

**Files:** Create `src/screens/Review.tsx`, `Glossary.tsx`, `Settings.tsx`, `About.tsx`, tests

- [ ] **Step 1:** Tests: Review — vadesi gelen kartlar; ön yüz `meaningTr` (veya örnek cümlede boşluk), "Göster" → İngilizce + ▶; "Bildim"/"Bilemedim" → `review(...)`; oturum bitince seri `recordActivity` ile güncellenir. Sözlük — arama (`text` ve `meaningTr` içinde, büyük/küçük harf duyarsız), mekân ve tür süzgeci, listedeki kartı olanlar "zor" (box ≤ 2) üstte. Ayarlar — aksan, hız, Türkçe çeviri varsayılanı, model boyutu + "Modeli sil" (Cache Storage'dan, `sttModelReady:null`), "İlerlemeyi dışa aktar" (`gundelik-ingilizce-yedek-YYYY-MM-DD.json` indirme), "İçe aktar" (Task 8 hata nedenleri Türkçe: `Dosya okunamadı` / `Bu dosya bu uygulamaya ait değil` / `Bu yedek daha yeni bir sürümden`), "Cihaz testi" bağlantısı. Hakkında — sürüm, lisanslar (MIT, CC BY 4.0, Tatoeba atfı, kullanılan kütüphaneler ve Whisper model lisansı), "Bu uygulama hiçbir veri toplamaz" açıklaması.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat: review, glossary, settings, about`.

### Task 15: Ana ekrana ekleme rehberi, kalıcı depolama, çevrimdışı ve gizlilik uçtan uca testleri

**Files:** Create `src/app/InstallGuide.tsx`, `tests/app/InstallGuide.test.tsx`, `e2e/offline.spec.ts`, `e2e/privacy.spec.ts`

- [ ] **Step 1:** Tests: iOS kullanıcı ajanında, standalone değilken ve `installGuideDismissed:false` iken rehber görünür ("Paylaş ⬆︎ › Ana Ekrana Ekle" adımları, Türkçe, basit çizim); "Anladım" → kalıcı olarak gizlenir; standalone iken hiç görünmez. Açılışta `navigator.storage?.persist?.()` çağrılır. E2E offline: SW hazır olunca `context.setOffline(true)`, yeniden yükle → ana ekran, bir diyalog, Oku/Tamamla çalışır. E2E privacy: tüm akış boyunca (model indirme hariç) tüm isteklerin kaynağı uygulamanın kaynağına eşit; analitik/CDN alan adı yok.
- [ ] **Step 2–4:** FAIL → implement → PASS (`npm test`, `npm run e2e`). **Step 5:** Commit `feat: install guide, persistence, offline and privacy checks`.

### Task 16–18: İçerik yazımı (üç parti)

Her parti aynı adımlar. **Files:** `content/phrases/<placeId>.json`, `content/dialogs/<placeId>.json`.

- **Task 16:** `cafe`, `directions`, `transit` — mekân başına 10 diyalog.
- **Task 17:** `work`, `airport`, `travel` — mekân başına 10 diyalog.
- **Task 18:** `shopping`, `phone`, `health`, `social` — mekân başına 10 diyalog (`health` yalnızca idari: eczane, randevu; tıbbi tavsiye yok).

Kurallar (spec §8): A2–B1 ağırlıklı, mekân başına 1–2 B2; güncel ABD İngilizcesi (İngiliz kullanımı farklıysa `noteTr`'de belirtilir); her diyalogda ≥ 3 işaretli ifade; her ifadenin `example`'ı diyaloglardan farklı; küfür yok; diyalog id'leri `<placeId>-01` … `-10`; her diyalogda 2–3 anlama sorusu.

- [ ] **Step 1:** Mekânın ifadelerini, sonra diyaloglarını yaz.
- [ ] **Step 2:** `npm test -- content` → `validateContent` `[]`.
- [ ] **Step 3:** Kendi okuma kontrolü: doğallık, Türkçe çevirilerin doğruluğu, aynı ifadenin aşırı tekrarı yok.
- [ ] **Step 4:** Commit `content: <placeIds> dialogs`.

### Task 19: Tatoeba ek cümleleri (koşullu)

**Önkoşul:** Çalışma ortamının `downloads.tatoeba.org`'a erişimi (şu an engelli; kullanıcı claude.ai › Ayarlar › Yetenekler'den izin verirse). İzin yoksa bu görev atlanır, `practice.json` `[]` kalır ve Place ekranında bölüm görünmez.

**Files:** Create `scripts/import-tatoeba.mjs`, `tests/scripts/import-tatoeba.test.ts`; Modify `src/screens/Place.tsx`, `content/practice.json`

**Interfaces:** `selectSentences(rows: { id: number; en: string; tr: string; author: string; license: string }[], keywords: Record<string, string[]>): PracticeSentence[]`.

- [ ] **Step 1:** Tests: lisansı `CC BY 2.0 FR` veya `CC0` olmayan elenir; 4–14 kelime dışı elenir; Türkçe çevirisi olmayan elenir; mekân başına en fazla 50; anahtar kelime eşleşmesi kelime sınırıyla (`bus` ≠ `business`).
- [ ] **Step 2–4:** FAIL → implement → PASS; betiği çalıştır, çıktıyı gözden geçir, tuhaf cümleleri elle çıkar.
- [ ] **Step 5:** Place ekranına "Ek cümleler" bölümü: ▶, dokununca Türkçe, altında küçük atıf `Tatoeba #<id> · <author> · <license>`. Test ekle → PASS.
- [ ] **Step 6:** Commit `content: Tatoeba practice sentences`.

### Task 20: Kullanıcı denemesi için yayın ve kabul

- [ ] **Step 1:** `npm test && npm run e2e && npm run build` → hepsi PASS.
- [ ] **Step 2:** `dist/`'i aynı özel yayın sayfasına yeniden yayınla (Task 4'teki adres).
- [ ] **Step 3 — Kullanıcı:** iPhone 13'te ana ekrandan aç, güncelleme gelsin, uçak modunda bir diyaloğu dört adımıyla bitir (spec §11).
- [ ] **Step 4:** Geri bildirimi spec'e "Faz 1 geri bildirimi" olarak ekle; commit `docs: phase 1 acceptance notes`.
