/* NoorTools – shared helpers (navigation, formatting, downloads). */
(function () {
  'use strict';

  // ---------- Navigation ----------
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }
  var ddBtn = document.querySelector('.dd-btn');
  var ddMenu = document.querySelector('.dd-menu');
  if (ddBtn && ddMenu) {
    ddBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = ddMenu.classList.toggle('open');
      ddBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', function (e) {
      if (!ddMenu.contains(e.target)) {
        ddMenu.classList.remove('open');
        ddBtn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        ddMenu.classList.remove('open');
        ddBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }
  var yearEls = document.querySelectorAll('[data-year]');
  for (var i = 0; i < yearEls.length; i++) yearEls[i].textContent = new Date().getFullYear();

  // ---------- Helpers exposed as window.NT ----------
  var NT = {};

  /** Escape text before inserting it into innerHTML. */
  NT.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /** Parse a numeric input value; empty / invalid becomes 0. */
  NT.num = function (el) {
    var v = parseFloat(typeof el === 'string' ? el : el && el.value);
    return isFinite(v) ? v : 0;
  };

  /** Format a number with thousands separators. */
  NT.fmt = function (n, dec) {
    if (dec === undefined) dec = 2;
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  };

  /** Trigger a browser download for a Blob. */
  NT.download = function (blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  };

  /** Show a status message inside a container element. type: ok | err | warn | info */
  NT.say = function (el, type, text) {
    if (!el) return;
    el.className = 'msg ' + type;
    el.textContent = text;
    el.hidden = false;
    el.setAttribute('role', type === 'err' ? 'alert' : 'status');
  };
  NT.clear = function (el) { if (el) { el.hidden = true; el.textContent = ''; } };

  /** Wire up a drop zone: calls onFiles(FileList|Array) */
  NT.dropzone = function (zone, input, onFiles) {
    if (!zone || !input) return;
    zone.addEventListener('click', function (e) { if (e.target !== input) input.click(); });
    zone.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
    });
    ['dragenter', 'dragover'].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add('drag'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.remove('drag'); });
    });
    zone.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) onFiles(e.dataTransfer.files);
    });
    input.addEventListener('change', function () {
      if (input.files && input.files.length) onFiles(input.files);
      input.value = '';
    });
  };

  /** jsPDF's built-in fonts only cover Latin text. Replace other characters with "?" so the PDF never shows garbled glyphs. */
  NT.lost = 0;
  NT.pdfSafe = function (s) {
    return String(s == null ? '' : s).replace(/[^\u0000-\u00FF\u20AC\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026]/g, function () { NT.lost++; return '?'; });
  };

  NT.baseName = function (name) { return String(name || 'file').replace(/\.[^.]+$/, ''); };

  NT.progress = function (bar, pct) {
    if (!bar) return;
    if (pct === null) { bar.classList.remove('on'); return; }
    bar.classList.add('on');
    bar.firstElementChild.style.width = Math.max(0, Math.min(100, pct)) + '%';
  };

  /** True when a required CDN library failed to load. */
  NT.needLib = function (cond, statusEl, name) {
    if (cond) return true;
    NT.say(statusEl, 'err', 'The ' + name + ' library could not be loaded. Please check your internet connection, disable content blockers for this page, and reload.');
    return false;
  };

  NT.$ = function (id) { return document.getElementById(id); };
  NT.copy = function (text, btn, done) {
    function ok() { if (btn) { var t = btn.getAttribute('data-label') || btn.textContent; btn.setAttribute('data-label', t); btn.textContent = done || 'Copied ✓'; setTimeout(function () { btn.textContent = t; }, 1600); } }
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(ok, fallback); } else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (e) {} document.body.removeChild(ta);
    }
  };
  NT.debounce = function (fn, ms) { var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms || 120); }; };
  NT.loadImage = function (file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { res({ img: im, url: url }); };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('This file could not be read as an image.')); };
      im.src = url;
    });
  };
  window.NT = NT;
})();
