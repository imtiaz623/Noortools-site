/* NoorTools PWA: service worker registration + "Install" popup.
   Shown only when the app is not installed. Uses beforeinstallprompt where available,
   and gives manual instructions on iPhone/iPad Safari and other mobile browsers. */
(function () {
  'use strict';
  var KEY_DISMISS = 'noortools.install.dismissed', KEY_DONE = 'noortools.install.done';
  var DISMISS_DAYS = 7, SHOW_DELAY = 3500, FALLBACK_DELAY = 6500;

  // ---- Service worker ----
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* offline support is optional */ }); });
  }

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }

  function isInstalled() {
    try { if (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: minimal-ui)').matches)) return true; } catch (e) { /* ignore */ }
    return window.navigator.standalone === true || get(KEY_DONE) === '1';
  }
  function recentlyDismissed() {
    var t = parseInt(get(KEY_DISMISS) || '0', 10);
    return t && (Date.now() - t) < DISMISS_DAYS * 86400000;
  }
  if (isInstalled() || recentlyDismissed()) return;

  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isMobile = isIOS || /Android|Mobile|Windows Phone/i.test(ua);
  var deferred = null, box = null, shown = false;

  function close(remember) {
    if (box) { box.classList.remove('show'); var b = box; setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 250); box = null; }
    if (remember) set(KEY_DISMISS, String(Date.now()));
    document.removeEventListener('keydown', onKey);
  }
  function onKey(e) { if (e.key === 'Escape') close(true); }

  var ICON = '<img src="icon-192.png" width="52" height="52" alt="" class="inst-icon">';
  var SHARE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';

  function show(mode) {
    if (shown || box || document.getElementById('install-popup')) return;
    shown = true;
    box = document.createElement('div');
    box.id = 'install-popup'; box.className = 'install-popup'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-labelledby', 'install-title');
    var body, action = '';
    if (mode === 'prompt') {
      body = '<p>Add NoorTools to your device for quick access, a full-screen app experience and tools that keep working offline.</p>';
      action = '<button type="button" class="btn inst-go" id="install-go">Install</button>';
    } else if (mode === 'ios') {
      body = '<p>To install NoorTools on your iPhone or iPad:</p><ol class="inst-steps"><li>Tap the <strong>Share</strong> button ' + SHARE + ' in Safari.</li><li>Scroll and choose <strong>Add to Home Screen</strong>.</li><li>Tap <strong>Add</strong>.</li></ol>';
    } else {
      body = '<p>To install NoorTools on your phone:</p><ol class="inst-steps"><li>Open your browser menu <strong>⋮</strong> (or <strong>⋯</strong>).</li><li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li><li>Confirm with <strong>Install</strong>.</li></ol>';
    }
    box.innerHTML =
      '<div class="inst-head"><h2 id="install-title">Install</h2><span class="inst-sub">NoorTools app</span>' +
      '<button type="button" class="inst-close" id="install-close" aria-label="Close install popup">✕</button></div>' +
      '<div class="inst-body">' + ICON + '<div>' + body + '</div></div>' +
      '<div class="inst-actions">' + action + '<button type="button" class="btn ghost inst-later" id="install-later">' + (mode === 'prompt' ? 'Not now' : 'Got it') + '</button></div>';
    document.body.appendChild(box);
    requestAnimationFrame(function () { box.classList.add('show'); });
    document.addEventListener('keydown', onKey);
    document.getElementById('install-close').addEventListener('click', function () { close(true); });
    document.getElementById('install-later').addEventListener('click', function () { close(true); });
    var go = document.getElementById('install-go');
    if (go) go.addEventListener('click', function () {
      if (!deferred) { close(false); return; }
      go.disabled = true;
      deferred.prompt();
      Promise.resolve(deferred.userChoice).then(function (c) {
        deferred = null;
        if (c && c.outcome === 'accepted') { set(KEY_DONE, '1'); close(false); } else close(true);
      }, function () { close(true); });
    });
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    setTimeout(function () { if (deferred && !isInstalled()) show('prompt'); }, SHOW_DELAY);
  });
  window.addEventListener('appinstalled', function () { set(KEY_DONE, '1'); deferred = null; close(false); });

  // Fallback instructions where the browser never fires beforeinstallprompt (iOS, some Android browsers).
  if (isMobile) {
    setTimeout(function () { if (!deferred && !shown && !isInstalled()) show(isIOS ? 'ios' : 'manual'); }, isIOS ? SHOW_DELAY : FALLBACK_DELAY);
  }
})();
