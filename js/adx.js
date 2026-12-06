/* Adsterra units: loaded after the page, lazily, in stable containers. No popunders, no redirects. */
(function () {
  'use strict';
  var NATIVE_SRC = 'https://bauval.org/21/ba4171fb087512b8351987b8c9932c4b';
  var BANNER_KEY = 'd539b3553c32cb698819e23752de7a75';
  var BANNER_SRC = 'https://bauval.org/22/' + BANNER_KEY;
  try { // not shown to visitors in European time zones (no consent message covers this network)
    var tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
    if (/^Europe\//.test(tz)) return;
  } catch (e) {}
  var nWrap = document.getElementById('adx-native-wrap'), bWrap = document.getElementById('adx-banner-wrap'), box = document.getElementById('adx-banner');
  if (!nWrap || !bWrap || !box) return;

  function onView(el, fn) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { io.disconnect(); fn(); }
    }, { rootMargin: '300px 0px' });
    io.observe(el);
  }

  function loadNative() {
    nWrap.hidden = false;
    var s = document.createElement('script');
    s.async = true; s.setAttribute('data-cfasync', 'false'); s.setAttribute('fetchpriority', 'high'); s.src = NATIVE_SRC;
    s.onerror = function () { nWrap.hidden = true; };
    nWrap.appendChild(s);
    setTimeout(function () { // hide the empty block if nothing was served
      var c = document.getElementById('container-ba4171fb087512b8351987b8c9932c4b');
      if (c && !c.children.length && !c.offsetHeight) nWrap.hidden = true;
    }, 8000);
  }

  function loadBanner() {
    bWrap.hidden = false;
    var f = document.createElement('iframe');
    f.title = 'Advertisement'; f.width = 300; f.height = 250; f.setAttribute('scrolling', 'no'); f.setAttribute('loading', 'lazy');
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox'); // no top-level navigation
    f.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>html,body{margin:0;padding:0;overflow:hidden;background:transparent}</style></head><body>' +
      '<script>atOptions={"key":"' + BANNER_KEY + '","format":"iframe","height":250,"width":300,"params":{}};<\/script>' +
      '<script data-cfasync="false" src="' + BANNER_SRC + '"><\/script></body></html>';
    box.appendChild(f);
  }

  var holder = nWrap.parentNode;
  function start() { onView(holder, function () { loadNative(); loadBanner(); }); }
  if (document.readyState === 'complete') setTimeout(start, 800); else window.addEventListener('load', function () { setTimeout(start, 800); });
})();
