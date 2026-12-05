(function () {
  'use strict';
  var $ = NT.$, cv = $('bg-canvas'), ctx = cv.getContext('2d', { willReadFrequently: true }), src = null, key = [255, 255, 255], MAX = 2000;
  function setKey(c) { key = c; $('bg-key').style.background = 'rgb(' + c.join(',') + ')'; $('bg-key-t').textContent = 'rgb(' + c.join(', ') + ')'; }
  function autoKey() {
    var w = src.width, h = src.height, pts = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1], [w >> 1, 0], [0, h >> 1], [w - 1, h >> 1], [w >> 1, h - 1]], s = [0, 0, 0];
    pts.forEach(function (p) { var d = src.ctx.getImageData(Math.max(0, p[0] - 2), Math.max(0, p[1] - 2), 4, 4).data; for (var i = 0; i < 3; i++) s[i] += d[i]; });
    setKey(s.map(function (v) { return Math.round(v / pts.length); }));
  }
  function render() {
    if (!src) return;
    var tol = +$('bg-tol').value, soft = +$('bg-soft').value, w = src.width, h = src.height;
    $('bg-tol-v').textContent = tol; $('bg-soft-v').textContent = soft;
    var img = src.ctx.getImageData(0, 0, w, h), d = img.data, n = w * h, dist = new Float32Array(n), i, k = key;
    for (i = 0; i < n; i++) { var dr = d[i * 4] - k[0], dg = d[i * 4 + 1] - k[1], db = d[i * 4 + 2] - k[2]; dist[i] = Math.sqrt(dr * dr + dg * dg + db * db) / 1.732; }
    var lim = tol + soft, remove = new Uint8Array(n);
    if ($('bg-mode').value === 'all') { for (i = 0; i < n; i++) if (dist[i] <= lim) remove[i] = 1; }
    else {
      var stack = new Int32Array(n), sp = 0, push = function (p) { if (!remove[p] && dist[p] <= lim) { remove[p] = 1; stack[sp++] = p; } };
      for (i = 0; i < w; i++) { push(i); push((h - 1) * w + i); } for (i = 0; i < h; i++) { push(i * w); push(i * w + w - 1); }
      while (sp) { var p = stack[--sp], x = p % w; if (x > 0) push(p - 1); if (x < w - 1) push(p + 1); if (p >= w) push(p - w); if (p < n - w) push(p + w); }
    }
    for (i = 0; i < n; i++) { if (remove[i]) { var a = dist[i] <= tol ? 0 : (soft ? (dist[i] - tol) / soft : 1); d[i * 4 + 3] = Math.round(d[i * 4 + 3] * a); } }
    cv.width = w; cv.height = h; var fill = $('bg-fill').value;
    if (fill !== 'none') { ctx.fillStyle = fill; ctx.fillRect(0, 0, w, h); var t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').putImageData(img, 0, 0); ctx.drawImage(t, 0, 0); }
    else ctx.putImageData(img, 0, 0);
  }
  var go = NT.debounce(render, 40);
  function load(files) {
    var f = files[0]; NT.clear($('bg-status'));
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return NT.say($('bg-status'), 'err', 'Please choose a JPG, PNG or WebP image.');
    if (f.size > 25 * 1048576) return NT.say($('bg-status'), 'err', 'This file is larger than 25 MB.');
    NT.loadImage(f).then(function (r) {
      var sc = Math.min(1, MAX / Math.max(r.img.naturalWidth, r.img.naturalHeight)), w = Math.max(1, Math.round(r.img.naturalWidth * sc)), h = Math.max(1, Math.round(r.img.naturalHeight * sc));
      var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(r.img, 0, 0, w, h); URL.revokeObjectURL(r.url);
      src = { canvas: c, ctx: x, width: w, height: h, name: NT.baseName(f.name) }; $('bg-work').hidden = false; autoKey(); render();
      if (sc < 1) NT.say($('bg-status'), 'info', 'The photo was reduced to ' + w + ' × ' + h + ' pixels to keep the tool fast.');
    }).catch(function (e) { NT.say($('bg-status'), 'err', e.message); });
  }
  NT.dropzone($('bg-drop'), $('bg-input'), load);
  ['bg-tol', 'bg-soft', 'bg-mode', 'bg-fill'].forEach(function (i) { $(i).addEventListener('input', go); });
  cv.addEventListener('click', function (e) {
    if (!src) return; var r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) * cv.width / r.width), y = Math.floor((e.clientY - r.top) * cv.height / r.height);
    var p = src.ctx.getImageData(Math.min(cv.width - 1, Math.max(0, x)), Math.min(cv.height - 1, Math.max(0, y)), 1, 1).data; setKey([p[0], p[1], p[2]]); render();
  });
  $('bg-auto').addEventListener('click', function () { if (src) { autoKey(); render(); } });
  $('bg-reset').addEventListener('click', function () { src = null; $('bg-work').hidden = true; NT.clear($('bg-status')); });
  $('bg-dl').addEventListener('click', function () { if (!src) return; cv.toBlob(function (b) { NT.download(b, src.name + '-no-background.png'); }, 'image/png'); });
})();
