// Service worker do app: cache do "app shell" para abrir sem internet.
// Os dados offline ficam a cargo do cache persistente do Firestore (ver js/firebase/init.js).
// Ao mudar arquivos do app, aumente a VERSAO para forçar a atualização no iPhone.
const VERSAO = 'rodei-v0.4.4';

const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/base.css',
  './css/components.css',
  './css/tokens.css',
  './js/app.js',
  './js/components/calendario.js',
  './js/components/favoritos.js',
  './js/data/api.js',
  './js/data/db.js',
  './js/data/demo.js',
  './js/data/firebase-backend.js',
  './js/data/fotos.js',
  './js/firebase/auth.js',
  './js/firebase/config.js',
  './js/firebase/init.js',
  './js/lib/assinatura.js',
  './js/lib/calc.js',
  './js/lib/datas.js',
  './js/lib/formato.js',
  './js/lib/icones.js',
  './js/lib/imagem.js',
  './js/lib/ui.js',
  './js/notifications/push.js',
  './js/reports/dados.js',
  './js/reports/pdf.js',
  './js/reports/planilha.js',
  './js/router.js',
  './js/screens/abastecimento.js',
  './js/screens/ajustes.js',
  './js/screens/chegada.js',
  './js/screens/inicio.js',
  './js/screens/login.js',
  './js/screens/nova-viagem.js',
  './js/screens/relatorio.js',
  './js/screens/viagem-comum.js',
  './js/screens/viagem-outro-dia.js',
  './js/screens/viagens.js',
  './vendor/jspdf.plugin.autotable.min.js',
  './vendor/jspdf.umd.min.js',
  './vendor/xlsx-estilo.min.js',
  './assets/icons/icon-192.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/favicon-32.png',
  './favicon.svg',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' ignora o cache HTTP do navegador, para não guardar arquivos velhos.
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((chaves) =>
      Promise.all(chaves.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Arquivos do próprio app: rede primeiro (sempre a versão mais nova), cache se estiver offline.
// SDK do Firebase e fontes (versões fixas): cache primeiro, para o app abrir sem internet.
const EXTERNOS_CACHEAVEIS = ['https://www.gstatic.com/firebasejs/', 'https://fonts.googleapis.com/', 'https://fonts.gstatic.com/'];

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);

  if (url.origin === self.location.origin) {
    e.respondWith(
      // no-cache: sempre confere com o servidor se o arquivo mudou (evita misturar versões).
      fetch(e.request, { cache: 'no-cache' })
        .then((r) => { if (r.ok) { const c = r.clone(); caches.open(VERSAO).then((cache) => cache.put(e.request, c)); } return r; })
        .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  if (EXTERNOS_CACHEAVEIS.some((p) => e.request.url.startsWith(p))) {
    e.respondWith(
      caches.match(e.request).then((r) => r || fetch(e.request).then((resp) => {
        const c = resp.clone();
        caches.open(VERSAO).then((cache) => cache.put(e.request, c));
        return resp;
      }))
    );
  }
});

// Lembretes (FCM). A Cloud Function envia mensagens "data-only" com titulo/corpo/link;
// aqui mostramos a notificação. No iPhone só funciona com o app adicionado à Tela de Início.
self.addEventListener('push', (e) => {
  let dados = {};
  try {
    const payload = e.data ? e.data.json() : {};
    dados = payload.data || payload;
  } catch (_) { /* payload inválido */ }
  const titulo = dados.titulo || 'Rodei';
  e.waitUntil(
    self.registration.showNotification(titulo, {
      body: dados.corpo || '',
      icon: './assets/icons/icon-192.png',
      badge: './assets/icons/icon-192.png',
      data: { link: dados.link || './' },
    })
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const link = e.notification.data?.link || './';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((abertas) => {
      for (const c of abertas) { if ('focus' in c) { c.navigate(link); return c.focus(); } }
      return self.clients.openWindow(link);
    })
  );
});
