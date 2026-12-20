# İleri seviye, Podcast, Okuma — Yapım Planı

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** 44 zor diyalog, 16 podcast, 16 kelime sözlüklü okuma metni; 4 konu; konu konu yayın.
**Spec:** `docs/superpowers/specs/2026-12-20-ileri-seviye-design.md`

## Global Constraints
- Level `A2|B1|B2|C1`. Advanced dialogs 6–16 lines (≥3 phrases); podcasts 30–70 lines (≥5 phrases, 4–5 questions); readings 2+ paragraphs, ≥2 questions.
- Every reading token resolves to: a function word (built-in list), a declared proper name (`N:` line), or a `Word` (lemma or listed form). Possessive `'s` resolves to its base.
- Place ids: `career`, `debate`, `drama`, `culture` (`group: 'advanced'`), added to `places.json` only with their content.
- No profanity; health/medical advice rules unchanged; all content original or public-domain adaptation (CC BY 4.0, source named).

## Review Focus
1. A reading word that is capitalised at sentence start or has curly apostrophes → still found.
2. Podcast left mid-playback → speech stops (no orphan audio).
3. Word cards (`w:<lemma>`) in Review/Glossary flows don't crash where phrase lookup fails.
4. Long podcast on iOS: speech never stalls (speak timeout + Durdur).
5. Old progress/backups (no readings) keep working.

### Task A: Content model + formats
Files: `src/content/types.ts`, `src/content/words.ts` (FUNCTION_WORDS, `tokenize(text): string[]`, `lookupWord(token, words, names): {kind:'word', word}|{kind:'function', meaning}|{kind:'name'}|null`), `scripts/content-format.mjs` (`=P` podcast header, `parseReadingsText`, `parseWordsText`), `scripts/build-content.mjs`, `src/content/validate.ts`, `src/content/index.ts`.
Types: `Place.group?: 'everyday'|'advanced'`; `Dialog.kind?: 'dialog'|'podcast'`; `Reading {id, placeId, level, titleTr, titleEn, source:{kind:'adapted'|'original', author, year, note}, names: string[], paragraphs: string[], questions: Question[]}`; `Word {lemma, pos, forms: string[], everyday, formal: string|null, technical: string|null, example: {en,tr}|null}`; `ContentBundle` + `readings`, `words`.
Tests: parser cases; tokenize/lookup (capitalised, curly apostrophe, possessive, names, function words); validator (podcast line counts, C1, uncovered reading word reported as `reading <id>: unknown word "<w>"`, duplicate word forms).

### Task B: Screens
Home: "İleri seviye" section (advanced places). Place: Diyaloglar / 🎧 Podcast / 📖 Okuma sections. `#/podcast/<id>` → `PodcastScreen` (play-all with highlight, Durdur, speed, Metni gizle, phrase tap, questions → `completeStep(id,'listen')`, cancel speech on unmount). `#/reading/<id>` → `ReadingScreen` (word buttons → `WordSheet`: tür, Gündelik, Resmî, Teknik, örnek, ▶, Tekrar listeme ekle as card `w:<lemma>`; questions; Okudum → `completeStep(id,'read')`). Review supports `w:` cards (front: gündelik anlam; back: kelime). Tests for each.

### Task C–F: Content per topic (career, debate, drama, culture)
Each: 11 dialogs, 4 podcasts in `content/src/<topic>.txt`; 4 readings in `content/src/readings/<topic>.txt`; new words in `content/src/words.txt`; place entry. `npm run content`, full suite green, push (auto-deploy).
