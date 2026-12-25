import { useEffect, useState } from 'preact/hooks';
import { useApp, useStored } from '../../app/AppContext';
import { toHash } from '../../app/router';
import { AddDocument } from '../../docs/AddDocument';
import { BOOKLETS } from '../../yds/booklets';
import { parseBooklets } from '../../yds/pdf/parse';
import { FORMAT, readPages, toStored } from '../../yds/pdf/read';
import { byType, isMistake } from '../../yds/score';
import { TYPE_TR, type YdsType } from '../../yds/types';

export function YdsHome() {
  const { store, refresh } = useApp();
  const [removing, setRemoving] = useState('');
  const [updating, setUpdating] = useState(false);
  const data = useStored(async () => {
    const [exams, answers] = await Promise.all([store.getExams(), store.getAnswers()]);
    return { exams: exams.sort((a, b) => a.fileName.localeCompare(b.fileName) || a.firstPage - b.firstPage), answers };
  });

  // Sets added by an earlier version are read again from the stored file, to get their cut-outs.
  useEffect(() => {
    const old = [...new Set((data?.exams ?? []).filter((e) => (e.format ?? 1) < FORMAT).map((e) => e.fileId))];
    if (!old.length || updating) return;
    setUpdating(true);
    (async () => {
      for (const fileId of old) {
        const file = await store.getFile(fileId);
        const mine = data!.exams.filter((e) => e.fileId === fileId);
        if (!file) continue;
        const fresh = toStored(parseBooklets(await readPages(file, () => {})), { name: mine[0].fileName, size: file.size }, new Date());
        await store.putExams(fresh.filter((e) => mine.some((m) => m.id === e.id)), null);
      }
    })().catch(() => {}).finally(() => { setUpdating(false); refresh(); });
  }, [data]);

  const answers = data?.answers ?? [];
  const mistakes = answers.filter(isMistake).length;
  const have = new Set((data?.exams ?? []).map((e) => e.kind));
  const types = (Object.keys(TYPE_TR) as YdsType[]).filter((t) => have.has('yds') || (have.has('yokdil') && t !== 'dialogue' && t !== 'restatement') || t === 'vocab');

  return (
    <main class="screen">
      <h1>Sorular</h1>
      {data && !data.exams.length && <p>Burada soru bankandaki sorular görünür: her sorunun kitapçıktaki görüntüsü ve cevabı. Başlamak için aşağıdan belge ekle, birden fazla dosyayı aynı anda seçebilirsin.</p>}
      {updating && <p class="muted" role="status">Soruların görüntüleri hazırlanıyor…</p>}

      {!!data?.exams.length && (
        <>
          {mistakes > 0 && <a class="card" href={toHash({ name: 'solve', set: 'mistakes', type: 'all' })}><span class="title">Yanlışlarım</span><span class="muted">{`${mistakes} soru`}</span></a>}
          <h2>Soru tipine göre</h2>
          <div class="chips">{types.map((t) => <a class="button" href={toHash({ name: 'solve', set: 'all', type: t })} key={t}>{TYPE_TR[t]}</a>)}</div>
          <h2>Setlerim</h2>
          {data.exams.map((e) => {
            const mine = answers.filter((a) => a.id.startsWith(`${e.id}:`));
            return (
              <div class="card exam" key={e.id}>
                <a href={toHash({ name: 'solve', set: e.id, type: 'all' })}>
                  <span class="title">{e.title}</span>
                  <span class="muted">{mine.length ? `${mine.length}/${e.questions.length} çözüldü, ${mine.filter((a) => a.correct).length} doğru` : `${e.questions.length} soru`}</span>
                  {!e.keyFound && <span class="warn">Cevap anahtarı bulunamadı</span>}
                </a>
                {removing === e.id
                  ? <button class="mini bad" onClick={async () => { await store.deleteExam(e.id); setRemoving(''); refresh(); }}>Evet, sil</button>
                  : <button class="mini" aria-label={`${e.title} setini sil`} onClick={() => setRemoving(e.id)}>Sil</button>}
              </div>
            );
          })}
        </>
      )}

      {answers.length > 0 && (
        <>
          <h2>Soru tipi analizi</h2>
          <p class="muted">En düşükten yükseğe. Her sorunun son cevabı sayılır.</p>
          <dl class="card stats">
            {byType(answers).map((t) => <div key={t.type}><dt>{TYPE_TR[t.type]}</dt><dd>{`${t.correct}/${t.asked}`}</dd><meter min={0} max={t.asked} value={t.correct} aria-label={TYPE_TR[t.type]} /></div>)}
          </dl>
        </>
      )}

      <AddDocument />

      <details class="card">
        <summary>ÖSYM'nin resmî kitapçıkları</summary>
        <p class="muted">Bağlantı ÖSYM'nin sitesini açar. PDF'yi telefonuna kaydet, sonra belge olarak ekle. 2022 ve sonrası yalnızca %10'luk bölümdür.</p>
        <ul class="links">{BOOKLETS.map((b) => <li key={b.url}><a href={b.url} target="_blank" rel="noopener noreferrer">{b.title}</a>{!b.full && <span class="muted"> %10</span>}</li>)}</ul>
      </details>
    </main>
  );
}
