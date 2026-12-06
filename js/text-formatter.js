(function () {
  'use strict';
  var $ = NT.$, t = $('tf-text'), prev = null, small = 'a an and as at but by for in nor of on or the to up via'.split(' ');
  var ops = {
    upper: function (s) { return s.toUpperCase(); },
    lower: function (s) { return s.toLowerCase(); },
    title: function (src) { return src.toLowerCase().replace(/(^|[\s(\["“-])(\p{L})([\p{L}'’]*)/gu, function (m, p, a, b, off) { var w = a + b; var low = small.indexOf(w) > -1 && src.slice(src.lastIndexOf('\n', off) + 1, off).trim().length > 0; return p + (low ? w : a.toUpperCase() + b); }); },
    sentence: function (s) { var l = s.toLowerCase(); return l.replace(/(^\s*|[.!?؟۔]\s+|\n\s*)(\p{L})/gu, function (m, p, c) { return p + c.toUpperCase(); }).replace(/\bi\b/g, 'I'); },
    spaces: function (s) { return s.replace(/[ \t ]+/g, ' ').replace(/ ?\n ?/g, '\n').trim(); },
    blank: function (s) { return s.split('\n').filter(function (l) { return l.trim(); }).join('\n'); },
    trim: function (s) { return s.split('\n').map(function (l) { return l.trim(); }).join('\n'); },
    dupes: function (s) { var seen = {}; return s.split('\n').filter(function (l) { var k = l.trim(); if (!k) return true; if (seen[k]) return false; seen[k] = 1; return true; }).join('\n'); },
    sort: function (s) { return s.split('\n').filter(function (l) { return l.trim(); }).sort(function (a, b) { return a.localeCompare(b, undefined, { sensitivity: 'base' }); }).join('\n'); },
    join: function (s) { return s.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).join(' '); }
  };
  document.getElementById('tf-title').closest('section').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tf]'); if (!b) return; var before = t.value; if (!before) { $('tf-info').textContent = 'Paste some text first.'; return; }
    prev = before; t.value = ops[b.getAttribute('data-tf')](before); var diff = before.length - t.value.length;
    $('tf-info').textContent = b.textContent.trim() + ' applied' + (diff > 0 ? ' – ' + diff + ' characters removed.' : '.');
  });
  $('tf-undo').addEventListener('click', function () { if (prev != null) { var c = t.value; t.value = prev; prev = c; $('tf-info').textContent = 'Undone. Press Undo again to redo.'; } });
  $('tf-copy').addEventListener('click', function () { NT.copy(t.value, $('tf-copy')); });
  $('tf-clear').addEventListener('click', function () { prev = t.value; t.value = ''; $('tf-info').textContent = ''; t.focus(); });
})();
