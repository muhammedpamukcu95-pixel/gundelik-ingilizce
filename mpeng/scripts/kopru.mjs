// Phones that opened the older app in the browser get its cached start page at this address too. That page asks
// here for its own entry script, which is this one: it fetches the update and opens the new app.
import { writeFileSync } from 'node:fs';

const OLD = ['index-BZ-Vx099.js', 'index-Do9ZAqcI.js', 'index-CHkQFwrA.js', 'index-D1x-aLjv.js'];
const code = `const n = Number(sessionStorage.getItem('kopru') || 0);
document.getElementById('app').textContent = 'MPenG hazırlanıyor…';
if (n < 5) {
  sessionStorage.setItem('kopru', n + 1);
  const go = () => location.reload();
  navigator.serviceWorker.addEventListener('controllerchange', go);
  navigator.serviceWorker.getRegistrations().then((all) => Promise.all(all.map((r) => r.update().catch(() => {}))));
  setTimeout(go, 6000);
} else document.getElementById('app').textContent = 'Güncelleme alınamadı. İnternetini kontrol edip sayfayı yenile.';
`;
for (const name of OLD) writeFileSync(`${process.argv[2]}/assets/${name}`, code);
