// Puzzle Pro Service Worker
const CACHE_NAME = 'puzzle-pro-v2';
const urlsToCache = [
  '/',
  '/manifest.json',
  '/icon-512.png',
  '/favicon.ico'
];

// Rotas principais para cache
const ROUTES_TO_CACHE = [
  '/comercial/dashboard',
  '/comercial/registos',
  '/comercial/rede-mgm',
  '/comercial/puzzle-magico',
  '/comercial/alertas',
  '/kam/dashboard',
  '/kam/registos',
  '/kam/rede-mgm',
  '/kam/puzzle-magico',
  '/kam/crm-b2b',
  '/kam/simulator',
  '/kam/alertas',
  '/coordenacao/dashboard',
  '/direcao/dashboard'
];

// Install event - cache recursos essenciais
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Caching app shell');
        return cache.addAll(urlsToCache);
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event - limpar caches antigos
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[SW] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch event - estratégia Network First com fallback para cache
self.addEventListener('fetch', (event) => {
  // Ignorar requests não-GET
  if (event.request.method !== 'GET') return;

  // Ignorar requests de API do Supabase (sempre buscar da rede)
  if (event.request.url.includes('supabase.co')) {
    return event.respondWith(fetch(event.request));
  }

  // Para navegação (HTML), usar Network First
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Se conseguiu da rede, cache e retorna
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
          return response;
        })
        .catch(() => {
          // Se falhar, tenta do cache
          return caches.match(event.request).then((response) => {
            return response || caches.match('/');
          });
        })
    );
    return;
  }

  // Para assets estáticos, usar Cache First
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        if (response) {
          return response;
        }
        return fetch(event.request).then((response) => {
          // Não cachear se não for sucesso
          if (!response || response.status !== 200 || response.type === 'error') {
            return response;
          }
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
          return response;
        });
      })
  );
});

// Message event - para forçar atualização
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});