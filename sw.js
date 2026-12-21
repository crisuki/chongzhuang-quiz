/* 刷题 — Service Worker（离线缓存；每个题库目录自动使用自己的缓存名） */
importScripts('./questions.js');

var BANK = self.QUESTION_BANK || {};
var META = BANK.meta || {};
var VERSION = 'v' + (META.version || '1.0.0');

// 目录路径，例如 /chongzhuang-quiz/ 或 /chongzhuang-quiz/exams/new-exam/
var SCOPE_PATH = new URL('./', self.location.href).pathname;
var IS_NESTED = SCOPE_PATH.indexOf('/exams/') !== -1;
var SCOPE_KEY = SCOPE_PATH.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase() || 'root';
var CACHE_PREFIX = 'quiz-cache-' + (IS_NESTED ? 'exam-' : 'root-') + SCOPE_KEY;
var CACHE = CACHE_PREFIX + '-' + VERSION;

// 单题库版本留下的旧缓存，只在根题库的 SW 里清理
var LEGACY_CACHES = IS_NESTED ? [] : ['chongzhuang-quiz-v1.0.0'];

var ASSETS = [
  './',
  './index.html',
  './styles.css',
  './questions.js',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        var oldOwn = k.indexOf(CACHE_PREFIX + '-') === 0 && k !== CACHE;
        return oldOwn || LEGACY_CACHES.indexOf(k) !== -1;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 根题库的 SW 不碰 /exams/ 下面的新题库，交给它们自己的 SW。
  if (!IS_NESTED && url.pathname.indexOf(SCOPE_PATH + 'exams/') === 0) return;

  var isShell = url.pathname === SCOPE_PATH || url.pathname === SCOPE_PATH + 'index.html';

  if (req.mode === 'navigate') {
    if (!isShell) return;
    // Network first for pages so a new version is picked up; fall back to cache offline.
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put('./index.html', copy); });
        }
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (cached) {
          return cached || caches.match('./');
        });
      })
    );
    return;
  }

  // 只处理自己目录下的静态资源。
  if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;

  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      });
    })
  );
});
