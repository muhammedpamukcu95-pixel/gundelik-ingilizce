import { useState } from 'preact/hooks';
import { content, questionById } from '../icerik';
import { exportBackup, isKept, parseBackup, restore, save } from '../depo';
import { version } from '../../package.json';
import { today, useStore } from './ortak';

const PREVIEW = !!import.meta.env.VITE_ONIZLEME;

async function give(name: string, text: string, type: string): Promise<void> {
  const file = new File([text], name, { type });
  if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }).catch(() => {}); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

export function Settings() {
  const s = useStore();
  const [say, setSay] = useState('');
  const flagged = Object.keys(s.flags).map((id) => questionById.get(id)).filter((q) => q !== undefined);
  const load = async (f: File | undefined) => {
    if (!f) return;
    try { await restore(parseBackup(await f.text())); setSay('Yedek yüklendi.'); } catch { setSay('Bu dosya bir MPenG yedeği değil; hiçbir şey değişmedi.'); }
  };
  return (
    <main class="page">
      <div class="top plain"><div class="bar"><a href="#/">Geri</a></div></div>
      <div class="body stack" style="gap:18px;padding-top:4px">
        <h1 class="meaning">Ayarlar</h1>
        {!isKept() && <p class="why">Bu tarayıcı kayda izin vermiyor (gizli sekme olabilir). İlerlemen uygulama kapanınca silinir.</p>}
        <label class="card stack" style="gap:8px"><span class="semi">Sınav tarihi</span><input class="field" type="date" value={s.settings.examDay} onChange={(e) => e.currentTarget.value && save('settings', { ...s.settings, examDay: e.currentTarget.value })} /></label>
        {PREVIEW ? <p class="card small">Bu bir önizleme sayfası: internet ister, yedek alamaz ve ilerlemen silinebilir. Asıl uygulama telefona eklenince internetsiz çalışır.</p> : <section class="card stack" style="gap:10px">
          <h2 class="semi">Yedek</h2>
          <p class="dim small">İlerlemen yalnızca bu telefonda durur. Telefonu değiştirmeden önce yedek al.</p>
          <button class="big open" onClick={() => give(`mpeng-yedek-${today()}.json`, exportBackup(), 'application/json')}>Yedek al</button>
          <div><input class="hidden" id="yedek" type="file" accept="application/json,.json" onChange={(e) => { void load(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} /><label class="big open" for="yedek">Yedekten yükle</label></div>
          <p role="status" class="small">{say}</p>
        </section>}
        <section class="card stack" style="gap:10px">
          <h2 class="semi">{`Hata var dediğin sorular: ${flagged.length}`}</h2>
          {flagged.length ? (
            <>
              <ul class="small dim">{flagged.map((q) => <li key={q.id}>{`${q.no}. soru: ${(q.sentences?.[0] ?? q.stem).slice(0, 60)}…`}</li>)}</ul>
              {!PREVIEW && <button class="big open" onClick={() => give('mpeng-hatali-sorular.txt', flagged.map((q) => `${q.id} (${q.type})`).join('\n'), 'text/plain')}>Listeyi paylaş</button>}
            </>
          ) : <p class="dim small">Bir soruda hata görürsen açıklamanın altındaki “Bu soruda hata var”a dokun; burada toplanır.</p>}
        </section>
        <section class="card stack small" style="gap:8px">
          <h2 class="semi" style="font-size:17px">Hakkında</h2>
          <p>{`Sürüm ${version}. ${content.words.length} kelime, ${content.questions.length} soru, ${content.patterns.length} kalıp, ${content.dialogs.length} diyalog.`}</p>
          <p>Hesap, reklam ve takip yok. Uygulama internete yalnızca kendi dosyalarını almak için bağlanır.</p>
          <p>Bütün kelime anlamları, örnekler, sorular, kalıplar ve diyaloglar MPenG için özgün yazıldı (CC BY 4.0). Sorular ÖSYM sorusu değildir.</p>
          <p>Kod: MIT. Yazı tipi: Overpass (OFL 1.1). Kullanılan yazılımlar: Preact (MIT), idb (ISC), Workbox (MIT).</p>
        </section>
      </div>
    </main>
  );
}
