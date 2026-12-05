(function () {
  'use strict';
  var $ = NT.$, cur = { h: 160, s: 82, l: 24 };
  function hsl2rgb(h, s, l) { s /= 100; l /= 100; var k = function (n) { return (n + h / 30) % 12; }, a = s * Math.min(l, 1 - l), f = function (n) { return l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); }; return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)]; }
  function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, h = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) }; }
  function hex(rgb) { return '#' + rgb.map(function (v) { return v.toString(16).padStart(2, '0'); }).join(''); }
  function parseHex(v) { v = v.trim().replace('#', ''); if (/^[0-9a-f]{3}$/i.test(v)) v = v.split('').map(function (c) { return c + c; }).join(''); return /^[0-9a-f]{6}$/i.test(v) ? [0, 2, 4].map(function (i) { return parseInt(v.substr(i, 2), 16); }) : null; }
  function lum(c) { var a = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function rot(d, s, l) { return { h: (cur.h + d + 360) % 360, s: s == null ? cur.s : s, l: l == null ? cur.l : l }; }
  function palette() {
    var t = $('cp-type').value;
    if (t === 'comp') return [rot(0), rot(180), rot(180, null, Math.min(90, cur.l + 25)), rot(0, null, Math.min(92, cur.l + 40)), rot(0, null, Math.max(10, cur.l - 12))];
    if (t === 'analog') return [rot(-60), rot(-30), rot(0), rot(30), rot(60)];
    if (t === 'triad') return [rot(0), rot(120), rot(240), rot(0, null, Math.min(92, cur.l + 38)), rot(120, null, Math.max(12, cur.l - 10))];
    if (t === 'split') return [rot(0), rot(150), rot(210), rot(0, null, Math.min(92, cur.l + 38)), rot(0, null, Math.max(10, cur.l - 12))];
    return [8, 20, cur.l, 60, 80].map(function (l, i) { return i === 2 ? rot(0) : rot(0, null, l); });
  }
  var pal = [];
  function show(from) {
    var rgb = cur.rgb || hsl2rgb(cur.h, cur.s, cur.l), hx = hex(rgb);
    if (from !== 'pick') $('cp-pick').value = hx; if (from !== 'hex') $('cp-hex').value = hx;
    if (from !== 'rgb') $('cp-rgb').value = 'rgb(' + rgb.join(', ') + ')'; if (from !== 'hsl') $('cp-hsl').value = 'hsl(' + cur.h + ', ' + cur.s + '%, ' + cur.l + '%)';
    pal = palette().map(function (c) { return hex(hsl2rgb(c.h, c.s, c.l)); });
    $('cp-swatches').innerHTML = pal.map(function (p) { var tc = ratio(parseHex(p), [255, 255, 255]) >= 3 ? '#fff' : '#111'; return '<button type="button" class="swatch" data-c="' + p + '" style="background:' + p + ';color:' + tc + '" aria-label="Copy ' + p + '">' + p.toUpperCase() + '</button>'; }).join('');
    [['cp-c1', '#ffffff', 'White'], ['cp-c2', '#111111', 'Black']].forEach(function (b) {
      var r = ratio(rgb, parseHex(b[1])), lvl = r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA large text only' : 'Fails';
      var el = $(b[0]); el.style.background = hx; el.style.color = b[1]; el.innerHTML = '<strong>' + b[2] + ' text</strong><br>' + r.toFixed(2) + ' : 1 – ' + lvl;
    });
  }
  function set(rgb, from) { cur = rgb2hsl(rgb[0], rgb[1], rgb[2]); cur.rgb = rgb; show(from); }
  $('cp-pick').addEventListener('input', function () { set(parseHex($('cp-pick').value), 'pick'); });
  $('cp-hex').addEventListener('input', function () { var c = parseHex($('cp-hex').value); if (c) set(c, 'hex'); });
  $('cp-rgb').addEventListener('input', function () { var m = $('cp-rgb').value.match(/(\d{1,3})\D+(\d{1,3})\D+(\d{1,3})/); if (m && [1, 2, 3].every(function (i) { return +m[i] <= 255; })) set([+m[1], +m[2], +m[3]], 'rgb'); });
  $('cp-hsl').addEventListener('input', function () { var m = $('cp-hsl').value.match(/(\d{1,3})\D+(\d{1,3})\D+(\d{1,3})/); if (m && +m[1] <= 360 && +m[2] <= 100 && +m[3] <= 100) { cur = { h: +m[1], s: +m[2], l: +m[3] }; show('hsl'); } });
  $('cp-type').addEventListener('change', function () { show(); });
  $('cp-title').closest('section').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cp]'); if (b) { NT.copy($('cp-' + b.getAttribute('data-cp')).value, b); return; }
    var s = e.target.closest('.swatch'); if (s) NT.copy(s.getAttribute('data-c'), s, 'Copied ✓');
  });
  $('cp-css').addEventListener('click', function () { NT.copy(':root {\n' + pal.map(function (p, i) { return '  --color-' + (i + 1) + ': ' + p + ';'; }).join('\n') + '\n}', $('cp-css')); });
  show();
})();
