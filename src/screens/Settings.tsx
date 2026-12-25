import { useEffect, useState } from 'preact/hooks';
import { getVoices, isNovelty, pickVoices, speak } from '../speech/tts';
import { useApp } from '../app/AppContext';
import { localDay } from '../progress/day';
import { exportBackup, importBackup } from '../storage/backup';
import { MODEL_MB, type ModelSize } from '../speech/stt';
import type { Settings as S } from '../storage/db';

const IMPORT_ERRORS = {
  invalid: 'Dosya okunamadı.',
  wrong_app: 'Bu dosya bu uygulamaya ait değil.',
  newer_version: 'Bu yedek daha yeni bir sürümden. Önce uygulamayı güncelleyin.',
};

export function Settings() {
  const { settings, setSettings, store, refresh, recognizer } = useApp();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (patch: Partial<S>) => setSettings({ ...settings, ...patch });
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    getVoices().then((all) => setVoices(all.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('en') && !isNovelty(v))));
  }, []);
  const tryVoice = (who: 'A' | 'B') => {
    const picked = pickVoices(voices, settings.accent, { A: settings.voiceA, B: settings.voiceB });
    speak(who === 'A' ? 'Hi there! What can I get you?' : 'Could I get a medium latte to go, please?', { voice: picked[who], rate: settings.rate });
  };
  const voiceRow = (who: 'A' | 'B', label: string) => (
    <label class="spread">{label}
      <span class="row">
        <select aria-label={`${label} sesi`} value={(who === 'A' ? settings.voiceA : settings.voiceB) ?? ''}
          onChange={(e) => set(who === 'A' ? { voiceA: (e.target as HTMLSelectElement).value || null } : { voiceB: (e.target as HTMLSelectElement).value || null })}>
          <option value="">Otomatik</option>
          {voices.map((v) => <option value={v.voiceURI} key={v.voiceURI}>{`${v.name} (${v.lang})`}</option>)}
        </select>
        <button aria-label={`${label} sesini dene`} onClick={(e) => { e.preventDefault(); tryVoice(who); }}>▶</button>
      </span>
    </label>
  );

  const doExport = async () => {
    const blob = new Blob([await exportBackup(store)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mpeng-yedek-${localDay(new Date())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  };

  const doImport = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const r = await importBackup(store, await file.text());
    input.value = '';
    if (r.ok) {
      await setSettings(await store.getSettings());
      refresh();
      setMessage({ ok: true, text: 'İlerlemeniz geri yüklendi.' });
    } else {
      setMessage({ ok: false, text: IMPORT_ERRORS[r.reason] });
    }
  };

  const deleteModel = async () => {
    recognizer.unload();
    try { await (globalThis as any).caches?.delete('transformers-cache'); } catch { /* nothing cached */ }
    await set({ sttModelReady: null });
  };

  return (
    <main class="screen settings">
      <a class="back" href="#/">‹ Ana ekran</a>
      <h1>Ayarlar</h1>

      <section class="card">
        <h2>YDS hedefi</h2>
        <label class="spread">Sınav tarihi
          <input type="date" aria-label="Sınav tarihi" value={settings.examDate} onChange={(e) => { const v = (e.target as HTMLInputElement).value; if (v) set({ examDate: v }); }} />
        </label>
        <label class="spread">Hedef puan
          <input type="number" aria-label="Hedef puan" min={50} max={100} value={settings.targetScore} onChange={(e) => { const v = Number((e.target as HTMLInputElement).value); if (v >= 50 && v <= 100) set({ targetScore: v }); }} />
        </label>
        <label class="spread">Günlük yeni kelime
          <select aria-label="Günlük yeni kelime" value={String(settings.newWordsPerDay)} onChange={(e) => set({ newWordsPerDay: Number((e.target as HTMLSelectElement).value) })}>
            {[10, 20, 30, 40].map((n) => <option value={String(n)} key={n}>{n}</option>)}
          </select>
        </label>
      </section>

      <section class="card">
        <h2>Ses</h2>
        <fieldset class="row" style="border:0;padding:0;margin:0">
          <legend class="muted">Aksan</legend>
          <label class="row"><input type="radio" name="accent" checked={settings.accent === 'en-US'} onChange={() => set({ accent: 'en-US' })} /> Amerikan (ABD)</label>
          <label class="row"><input type="radio" name="accent" checked={settings.accent === 'en-GB'} onChange={() => set({ accent: 'en-GB' })} /> İngiliz</label>
        </fieldset>
        <label class="spread">Konuşma hızı
          <select aria-label="Konuşma hızı" value={String(settings.rate)} onChange={(e) => set({ rate: Number((e.target as HTMLSelectElement).value) as S['rate'] })}>
            <option value="0.75">Yavaş (0.75×)</option>
            <option value="1">Normal (1×)</option>
            <option value="1.25">Hızlı (1.25×)</option>
          </select>
        </label>
        {voiceRow('A', 'Karşı taraf (A)')}
        {voiceRow('B', 'Sen (B)')}
        <p class="muted">Daha doğal sesler için iPhone'da Ayarlar › Erişilebilirlik › Seslendirilen İçerik › Sesler › İngilizce bölümünden "Gelişmiş" ya da "Premium" bir ses indirebilirsiniz.</p>
      </section>

      <section class="card">
        <h2>Okuma</h2>
        <label class="row"><input type="checkbox" checked={settings.showTr} onChange={() => set({ showTr: !settings.showTr })} /> Türkçe çeviriyi her zaman göster</label>
      </section>

      <section class="card">
        <h2>Konuşma modeli</h2>
        <label class="spread">Model
          <select aria-label="Model boyutu" value={settings.sttModel} onChange={(e) => set({ sttModel: (e.target as HTMLSelectElement).value as ModelSize })}>
            <option value="tiny">{`Hızlı (tiny, ~${MODEL_MB.tiny} MB)`}</option>
            <option value="base">{`Daha isabetli (base, ~${MODEL_MB.base} MB)`}</option>
          </select>
        </label>
        <p class="muted">{settings.sttModelReady ? `İndirilmiş model: ${settings.sttModelReady}` : 'Model henüz indirilmedi. Rol yap adımında indirebilirsiniz.'}</p>
        {settings.sttModelReady && <button onClick={deleteModel}>Modeli sil</button>}
      </section>

      <section class="card">
        <h2>Yedek</h2>
        <p class="muted">Telefon değiştirirken ilerlemenizi bir dosya olarak taşıyabilirsiniz. Dosya yalnızca sizde kalır.</p>
        <button onClick={doExport}>İlerlemeyi dışa aktar</button>
        <label class="button" style="margin-left:8px">
          İçe aktar
          <input type="file" accept="application/json,.json" aria-label="İçe aktar" onChange={doImport} style="display:none" />
        </label>
        {message && <p class={message.ok ? 'ok' : 'bad'}>{message.text}</p>}
      </section>

      <nav class="row bottom-nav">
        <a class="button" href="#/device-check">Cihaz testi</a>
        <a class="button" href="#/about">Hakkında ve lisanslar</a>
      </nav>
    </main>
  );
}
