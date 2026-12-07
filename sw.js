/* NoorTools service worker – offline-friendly app shell. Auto-versioned by build.py. */
const VERSION = '2a0f28f6d3';
const CORE = 'noortools-core-' + VERSION;
const LIBS = 'noortools-libs-v1';
const PRECACHE = ["./", "index.html", "css/style.css", "favicon.svg", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "manifest.webmanifest", "about.html", "aspect-ratio-calculator.html", "background-remover.html", "client-brief-tool.html", "color-palette-tool.html", "contact.html", "currency-converter.html", "cv-builder.html", "data-formatter.html", "excel-to-pdf.html", "hijri-date-converter.html", "hourly-rate-calculator.html", "image-compressor.html", "image-resizer.html", "image-to-pdf.html", "invoice-generator.html", "invoice-receipt-helper.html", "late-payment-reminder.html", "lorem-clean-placeholder.html", "milestone-planner.html", "password-generator.html", "pdf-to-excel.html", "pdf-to-text.html", "platform-fee-calculator.html", "privacy-policy.html", "profit-margin-calculator.html", "proposal-generator.html", "qr-barcode-generator.html", "quotation-generator.html", "salary-slip-generator.html", "scientific-calculator.html", "scope-checklist.html", "terms-disclaimer.html", "text-formatter.html", "timezone-converter.html", "video-compressor.html", "video-seo-generator.html", "whatsapp-qr-generator.html", "word-counter.html", "zakat-calculator.html", "js/adx.js", "js/aspect-ratio-calculator.js", "js/background-remover.js", "js/calculator.js", "js/client-brief-tool.js", "js/color-palette-tool.js", "js/common.js", "js/currency-converter.js", "js/cv-builder.js", "js/data-formatter.js", "js/excel-to-pdf.js", "js/hijri.js", "js/home.js", "js/hourly-rate-calculator.js", "js/image-compressor.js", "js/image-resizer.js", "js/image-to-pdf.js", "js/invoice-receipt-helper.js", "js/invoice.js", "js/late-payment-reminder.js", "js/lorem-clean-placeholder.js", "js/milestone-planner.js", "js/password-generator.js", "js/pdf-extract.js", "js/pdf-to-excel.js", "js/pdf-to-text.js", "js/platform-fee-calculator.js", "js/privacy.js", "js/profit-margin-calculator.js", "js/proposal-generator.js", "js/pwa.js", "js/qr-barcode-generator.js", "js/qr-generator.js", "js/quotation-generator.js", "js/salary-slip.js", "js/scope-checklist.js", "js/text-formatter.js", "js/timezone-converter.js", "js/video-compressor.js", "js/video-seo.js", "js/word-counter.js", "js/zakat.js", "js/vendor/qrcode.js"];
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
