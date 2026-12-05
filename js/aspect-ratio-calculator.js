(function () {
  'use strict';
  var $ = NT.$, P = [['16:9', 16, 9], ['4:3', 4, 3], ['1:1', 1, 1], ['9:16', 9, 16], ['3:2', 3, 2], ['21:9', 21, 9], ['A4 (1:1.414)', 1, 1.4142]];
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function r2(v) { return Math.round(v * 100) / 100; }
  P.forEach(function (p) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn small ghost'; b.textContent = p[0]; b.addEventListener('click', function () { $('ar-rw').value = p[1]; $('ar-rh').value = p[2]; calc(); }); $('ar-presets').appendChild(b); });
  function calc() {
    var rw = parseFloat($('ar-rw').value), rh = parseFloat($('ar-rh').value), w = parseFloat($('ar-w').value), h = parseFloat($('ar-h').value), size = '–', ratio = '–', dec = '–', fw, fh;
    if (rw > 0 && rh > 0) {
      if (w > 0 && !(h > 0)) { h = w * rh / rw; size = r2(w) + ' × ' + r2(h); fw = w; fh = h; }
      else if (h > 0 && !(w > 0)) { w = h * rw / rh; size = r2(w) + ' × ' + r2(h); fw = w; fh = h; }
      else if (w > 0 && h > 0) { size = r2(w) + ' × ' + r2(h); fw = w; fh = h; }
      else { fw = rw; fh = rh; }
    }
    if (w > 0 && h > 0) {
      if (Number.isInteger(w) && Number.isInteger(h)) { var g = gcd(w, h); ratio = (w / g) + ':' + (h / g); } else ratio = r2(w / h) + ':1';
      dec = (w / h).toFixed(4);
    } else if (rw > 0 && rh > 0) { ratio = rw + ':' + rh; dec = (rw / rh).toFixed(4); }
    $('ar-o-size').textContent = size; $('ar-o-ratio').textContent = ratio; $('ar-o-dec').textContent = dec;
    if (fw && fh) { var f = $('ar-frame'), mx = 220, k = Math.min(mx / fw, 140 / fh); f.style.width = Math.max(30, fw * k) + 'px'; f.style.height = Math.max(20, fh * k) + 'px'; f.textContent = ratio !== '–' ? ratio : ''; }
    var pw = parseFloat($('ar-pw').value), ph = parseFloat($('ar-ph').value), u = $('ar-pu').value, dpi = +$('ar-dpi').value;
    if (pw > 0 && ph > 0) { var inch = u === 'cm' ? 1 / 2.54 : u === 'mm' ? 1 / 25.4 : 1, px = Math.round(pw * inch * dpi), py = Math.round(ph * inch * dpi); $('ar-o-px').textContent = px.toLocaleString('en-US') + ' × ' + py.toLocaleString('en-US'); $('ar-o-mp').textContent = (px * py / 1e6).toFixed(1); }
    else { $('ar-o-px').textContent = '–'; $('ar-o-mp').textContent = '–'; }
  }
  $('ar-title').closest('section').addEventListener('input', calc);
  $('ar-title').closest('section').addEventListener('change', calc);
  calc();
})();
