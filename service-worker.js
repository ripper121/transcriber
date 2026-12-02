const STATIC_CACHE = 'voiceink-static-v24';
const SHARE_CACHE = 'voiceink-shares';
const TRANSFORMERS_CACHE = 'fckvoicemsg-transformers-runtime-v1';
const SHARE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const APP_SHELL = ['./', './index.html', './privacy.html', './terms.html', './styles.css', './legal.css', './app.js', './app.json', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './images/brand-meme.png'];

async function cleanupShareCache() {
  const cache = await caches.open(SHARE_CACHE);
  const requests = await cache.keys();
  await Promise.all(requests.map(async (request) => {
    const response = await cache.match(request);
    const cachedAt = Number(response?.headers.get('X-VoiceInk-Cached-At'));
    if (!Number.isFinite(cachedAt) || Date.now() - cachedAt > SHARE_MAX_AGE_MS) await cache.delete(request);
  }));
}

self.addEventListener('install', (event) => event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (event) => event.waitUntil(Promise.all([
  caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('voiceink-static-') && key !== STATIC_CACHE).map((key) => caches.delete(key)))),
  cleanupShareCache()
]).then(() => self.clients.claim())));

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'POST' && url.pathname.endsWith('/share-target')) {
    event.respondWith((async () => {
      try {
        const formData = await event.request.formData();
        const file = formData.get('media') || formData.get('audio');
        if (!(file instanceof File) || !file.size) return Response.redirect(new URL('./?shareError=empty', event.request.url), 303);
        const id = `${Date.now()}-${crypto.randomUUID()}`;
        const requestUrl = new URL(`./shared-audio/${encodeURIComponent(id)}`, event.request.url).href;
        const isVideo = file.type.startsWith('video/');
        const fallbackName = isVideo ? 'whatsapp-video.mp4' : 'whatsapp-voice-message.opus';
        const fallbackType = isVideo ? 'video/mp4' : 'audio/ogg';
        const headers = new Headers({ 'Content-Type': file.type || fallbackType, 'X-VoiceInk-Name': encodeURIComponent(file.name || fallbackName), 'X-VoiceInk-Cached-At': String(Date.now()) });
        const cache = await caches.open(SHARE_CACHE);
        await cleanupShareCache();
        await cache.put(requestUrl, new Response(file, { headers }));
        return Response.redirect(new URL(`./?share=${encodeURIComponent(id)}`, event.request.url), 303);
      } catch { return Response.redirect(new URL('./?shareError=failed', event.request.url), 303); }
    })());
    return;
  }
  if (event.request.method !== 'GET') return;
  if (url.origin === 'https://cdn.jsdelivr.net') {
    event.respondWith(caches.open(TRANSFORMERS_CACHE).then(async (cache) => {
      const cached = await cache.match(event.request);
      if (cached) return cached;
      const response = await fetch(event.request);
      if (response.ok) await cache.put(event.request, response.clone());
      return response;
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
    if (response.ok && event.request.destination !== 'document') caches.open(STATIC_CACHE).then((cache) => cache.put(event.request, response.clone()));
    return response;
  }).catch(() => event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});

// Build v__APP_VERSION__
