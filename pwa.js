// Home screen app: works offline once loaded, and says so when a new version is ready.
(() => {
  if (!('serviceWorker' in navigator)) return;
  const bar = t => { if (document.getElementById('upd')) return; const b = document.createElement('button'); b.id = 'upd'; b.textContent = 'New version ready. Tap to update'; b.onclick = () => { b.textContent = 'Updating…'; b.disabled = true; try { save(); } catch (e) {} t.postMessage('go'); }; document.body.append(b); };
  const had = !!navigator.serviceWorker.controller; let once = 0;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !once++) location.reload(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
    const watch = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) bar(w); });
    if (r.waiting && navigator.serviceWorker.controller) bar(r.waiting); watch(r.installing); r.addEventListener('updatefound', () => watch(r.installing));
    setInterval(() => r.update().catch(() => {}), 30 * 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(() => {});
  navigator.storage?.persist?.();
})();
