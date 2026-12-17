// Service worker do app: cache do "app shell" para abrir sem internet.
// Os dados offline ficam a cargo do cache persistente do Firestore (ver js/firebase/init.js).
// Ao mudar arquivos do app, aumente a VERSAO para forçar a atualização no iPhone.
const VERSAO = 'rodei-v0.1.0';

const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/base.css',
  './css/components.css',
  './js/app.js',
  './js/router.js',
  './js/firebase/config.js',
  './js/firebase/init.js',
  './js/firebase/auth.js',
  './js/data/db.js',
  './js/data/fotos.js',
  './js/lib/calc.js',
  './js/lib/datas.js',
  './js/lib/formato.js',
  './js/lib/imagem.js',
  './js/components/calendario.js',
  './js/components/favoritos.js',
  './js/screens/esqueleto.js',
  './js/screens/login.js',
  './js/screens/inicio.js',
  './js/screens/nova-viagem.js',
  './js/screens/chegada.js',
  './js/screens/viagem-outro-dia.js',
  './js/screens/abastecimento.js',
  './js/screens/relatorio.js',
  './js/screens/ajustes.js',
  './js/reports/pdf.js',
  './js/reports/planilha.js',
  './js/notifications/push.js',
  './assets/icons/icon-192.png',
  './assets/icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(SHELL)));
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

// Arquivos do próprio app: cache primeiro. Firebase/Google: sempre rede (o SDK cuida do offline).
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(e.request).then((r) => r || fetch(e.request))
  );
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
