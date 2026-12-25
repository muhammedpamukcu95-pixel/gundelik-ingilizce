import { useApp } from '../app/AppContext';
import { VERSION } from '../app/version';

export function About() {
  const { content } = useApp();
  const tatoeba = content.practice.length > 0;
  return (
    <main class="screen">
      <a class="back" href="#/settings">‹ Ayarlar</a>
      <h1>Hakkında</h1>
      <section class="card">
        <p><strong>MPenG</strong> — sürüm {VERSION}</p>
        <p>Bu uygulama hiçbir veri toplamaz. Reklam, hesap, analitik ya da izleme yoktur. İlerlemeniz, eklediğiniz PDF'ler ve ses kayıtlarınız yalnızca bu telefonda kalır; sesiniz hiçbir sunucuya gönderilmez.</p>
        <p class="muted">İnternet yalnızca uygulamanın kendisini ve isterseniz konuşma modelini indirmek için kullanılır.</p>
      </section>
      <section class="card">
        <h2>Lisanslar</h2>
        <ul>
          <li>Uygulama kodu: MIT lisansı, açık kaynak.</li>
          <li>Diyaloglar ve ifade açıklamaları: bu proje için özgün olarak yazıldı, CC BY 4.0.</li>
          {tatoeba && <li>Ek cümleler: Tatoeba (tatoeba.org), CC BY 2.0 FR / CC0. Her cümlenin yazarı yanında belirtilir.</li>}
          <li>YDS kelimeleri: anlamlar, eş anlamlılar ve örnek cümleler MPenG için özgün olarak yazıldı, CC BY 4.0.</li>
          <li>Çıkmış sınav sorularının telifi ÖSYM'ye aittir ve uygulamada yer almaz. Eklediğiniz belgeler yalnızca telefonunuzda okunur; soruların görüntüsü de orada kesilir.</li>
          <li>PDF okuma: PDF.js (Apache 2.0).</li>
          <li>Konuşma tanıma: OpenAI Whisper modeli (MIT), Hugging Face ONNX dönüşümü; transformers.js ve ONNX Runtime (Apache 2.0 / MIT).</li>
          <li>Arayüz: Preact (MIT), idb (ISC), Workbox (MIT).</li>
          <li>Seslendirme: telefonunuzun kendi sesleri kullanılır.</li>
        </ul>
      </section>
    </main>
  );
}
