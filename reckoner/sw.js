// Self-destructing service worker -- the main /reckoner/ calculator is retired
// (Dec 2026) and /reckoner/ now shows the site's not-found page; only
// /reckoner/on-prem/ (and /reckoner/cloud/) remain.
//
// The old main worker was registered with scope /reckoner/, so it also took
// over /reckoner/on-prem/ and /reckoner/cloud/ and answered them with its own
// cached index.html -- wrong calculator, and its ../assets/main.js resolved to
// the wrong folder, so the site header, footer and menu were missing. It would
// also keep showing that cached calculator at /reckoner/ after the page was
// removed from the server.
//
// Browsers re-fetch this file on every visit inside that scope. Visitors who
// still have the old worker get this one instead: it deletes the old worker's
// precache (only that one -- the on-prem and cloud workers keep theirs),
// unregisters itself, and reloads any tab it controlled, so the page comes
// from the network (the not-found page at /reckoner/, the right calculator
// elsewhere).
//
// Keep this file published at reckoner/sw.js: do not delete it, 404 it or
// redirect it -- the old worker is only removed when this script loads. It is
// not a Workbox worker, so tools/sw-revisions.js no longer touches it.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const scope = self.registration.scope; // e.g. https://iamlogic.com/reckoner/
    const names = await caches.keys();
    // Workbox names its precache "workbox-precache-v2-<scope>". The on-prem and
    // cloud caches end in ".../reckoner/on-prem/" or ".../reckoner/cloud/", so
    // they don't match.
    await Promise.all(names.filter(n => n.endsWith('-' + scope)).map(n => caches.delete(n)));
    await self.registration.unregister();
    const tabs = await self.clients.matchAll({ type: 'window' });
    await Promise.all(tabs.map(tab => tab.navigate(tab.url).catch(() => {})));
  })());
});
