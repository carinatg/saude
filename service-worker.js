/* =========================================================
   saúde — service worker
   Guarda uma cópia dos arquivos do app no aparelho para que
   ele abra mesmo sem internet. Não guarda nem envia seus dados:
   eles continuam no localStorage e no IndexedDB do navegador.

   Ao mudar o app, aumente o número da versão abaixo para que
   os aparelhos baixem os arquivos novos.
   ========================================================= */

const CACHE_VERSION = 'saude-v4';
const APP_FILES = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

// Na instalação, guarda os arquivos do app
self.addEventListener('install', (event) => {
  // cache: 'reload' garante que a cópia guardada seja a versão mais nova do servidor
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) =>
    cache.addAll(APP_FILES.map((file) => new Request(file, { cache: 'reload' })))));
  self.skipWaiting();
});

// Ao ativar, apaga cópias de versões antigas
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((names) =>
    Promise.all(names.filter((name) => name !== CACHE_VERSION).map((name) => caches.delete(name)))));
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Fontes do Google: usa a cópia guardada; se não tiver, baixa e guarda
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(caches.open(CACHE_VERSION).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
      return response;
    }));
    return;
  }

  // Arquivos do app: tenta a internet primeiro (para pegar atualizações) e usa a cópia se estiver sem conexão
  if (url.origin === self.location.origin) {
    // cache: 'no-cache' faz o navegador conferir no servidor se o arquivo mudou
    event.respondWith(fetch(request, { cache: 'no-cache' }).then((response) => {
      if (response.ok) caches.open(CACHE_VERSION).then((cache) => cache.put(request, response.clone()));
      return response;
    }).catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html'))));
  }
});
