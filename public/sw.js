'use strict';

/* ============================================================
   عامل الخدمة — تثبيت التطبيق وتخزين هيكل الواجهة
   ملاحظة: طلبات /api لا تُخزَّن مطلقاً حتى لا تظهر بيانات قديمة.
   ============================================================ */

const CACHE_NAME = 'media-center-v1.2.0';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/style.css',
  './assets/js/utils.js',
  './assets/js/api.js',
  './assets/js/data.js',
  './assets/js/store.js',
  './assets/js/views.js',
  './assets/js/app.js',
  './assets/img/logo.svg',
  './assets/img/logo-white.svg',
  './assets/img/logo-mark.svg',
  './assets/img/logo-mark-white.svg',
  './assets/img/icon.svg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(APP_SHELL);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key !== CACHE_NAME;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  /* لا تخزين لطلبات API أو أي طلب غير GET */
  if (url.pathname.indexOf('/api/') === 0 || url.pathname === '/api') return;

  const sameOrigin = url.origin === self.location.origin;

  /* الأصول المحلية: الشبكة أولاً ثم الذاكرة المؤقتة */
  if (sameOrigin) {
    event.respondWith(
      fetch(request).then(function (response) {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      }).catch(function () {
        return caches.match(request).then(function (cached) {
          return cached || (request.mode === 'navigate' ? caches.match('./index.html') : undefined);
        });
      })
    );
    return;
  }

  /* خطوط Google: الذاكرة أولاً مع تحديث خلفي */
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.match(request).then(function (cached) {
        const network = fetch(request).then(function (response) {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
          }
          return response;
        }).catch(function () { return cached; });
        return cached || network;
      })
    );
  }
});
