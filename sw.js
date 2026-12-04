/* NoorTools service worker – offline-friendly app shell. Auto-versioned by build.py. */
const VERSION = '5662f11e77';
const CORE = 'noortools-core-' + VERSION;
const LIBS = 'noortools-libs-v1';
const PRECACHE = ["./", "index.html", "css/style.css", "favicon.svg", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "manifest.webmanifest", "about.html", "contact.html", "cv-builder.html", "excel-to-pdf.html", "hijri-date-converter.html", "image-compressor.html", "image-to-pdf.html", "invoice-generator.html", "pdf-to-excel.html", "pdf-to-text.html", "privacy-policy.html", "salary-slip-generator.html", "scientific-calculator.html", "terms-disclaimer.html", "video-seo-generator.html", "whatsapp-qr-generator.html", "zakat-calculator.html", "js/calculator.js", "js/common.js", "js/contact.js", "js/cv-builder.js", "js/excel-to-pdf.js", "js/hijri.js", "js/image-compressor.js", "js/image-to-pdf.js", "js/invoice.js", "js/pdf-extract.js", "js/pdf-to-excel.js", "js/pdf-to-text.js", "js/privacy.js", "js/pwa.js", "js/qr-generator.js", "js/salary-slip.js", "js/video-seo.js", "js/zakat.js", "js/vendor/qrcode.js"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CORE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('noortools-core-') && k !== CORE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === 'navigate') {            // pages: network first, cached copy when offline
      e.respondWith(fetch(req).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(CORE).then(c => c.put(req, cp)); } return r; })
        .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
      return;
    }
    e.respondWith(caches.match(req).then(hit => {   // static files: cached copy, refreshed in the background
      const net = fetch(req).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(CORE).then(c => c.put(req, cp)); } return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.hostname === 'cdnjs.cloudflare.com') {   // tool libraries: cache after first use so tools work offline
    e.respondWith(caches.open(LIBS).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }))));
  }
});
