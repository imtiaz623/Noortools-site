(function () {
  'use strict';
  var $ = NT.$, im = null, name = 'image';
  function lockOn() { return $('rs-lock').checked; }
  function info(msg) { $('rs-info').textContent = msg || ''; }
  function load(files) {
    var f = files[0]; NT.clear($('rs-status'));
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return NT.say($('rs-status'), 'err', 'Please choose a JPG, PNG or WebP image.');
    if (f.size > 40 * 1048576) return NT.say($('rs-status'), 'err', 'This file is larger than 40 MB.');
    NT.loadImage(f).then(function (r) { im = r.img; name = NT.baseName(f.name); $('rs-work').hidden = false; $('rs-w').value = im.naturalWidth; $('rs-h').value = im.naturalHeight; $('rs-pct').value = 100;
      $('rs-orig').textContent = 'Original: ' + im.naturalWidth + ' × ' + im.naturalHeight + ' px · ' + (f.size / 1024).toFixed(0) + ' KB'; info(''); }).catch(function (e) { NT.say($('rs-status'), 'err', e.message); });
  }
  NT.dropzone($('rs-drop'), $('rs-input'), load);
  $('rs-w').addEventListener('input', function () { if (im && lockOn() && +$('rs-w').value) $('rs-h').value = Math.max(1, Math.round(+$('rs-w').value * im.naturalHeight / im.naturalWidth)); });
  $('rs-h').addEventListener('input', function () { if (im && lockOn() && +$('rs-h').value) $('rs-w').value = Math.max(1, Math.round(+$('rs-h').value * im.naturalWidth / im.naturalHeight)); });
  $('rs-pct').addEventListener('input', function () { if (!im) return; var p = +$('rs-pct').value / 100; if (p > 0) { $('rs-w').value = Math.max(1, Math.round(im.naturalWidth * p)); $('rs-h').value = Math.max(1, Math.round(im.naturalHeight * p)); } });
  $('rs-preset').addEventListener('change', function () { var v = $('rs-preset').value.split('x'); if (v.length === 2) { $('rs-w').value = v[0]; $('rs-h').value = v[1]; if (im && Math.abs(v[0] / v[1] - im.naturalWidth / im.naturalHeight) > 0.01) { $('rs-lock').checked = false; info('The ratio lock was turned off for this exact size, so the picture may look slightly stretched. Crop it first for a perfect fit.'); } } });
  $('rs-q').addEventListener('input', function () { $('rs-q-v').textContent = $('rs-q').value; });
  $('rs-go').addEventListener('click', function () {
    if (!im) return; var w = Math.round(+$('rs-w').value), h = Math.round(+$('rs-h').value);
    if (!(w >= 1 && h >= 1) || w > 8000 || h > 8000) return NT.say($('rs-status'), 'err', 'Enter a width and height between 1 and 8,000 pixels.');
    var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'), type = $('rs-fmt').value;
    if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); } x.imageSmoothingQuality = 'high';
    var s = im, steps = 0; // step-down for sharper results on big reductions
    var cw = im.naturalWidth, ch = im.naturalHeight;
    while (cw / 2 > w && ch / 2 > h && steps < 6) { var t = document.createElement('canvas'); cw = Math.round(cw / 2); ch = Math.round(ch / 2); t.width = cw; t.height = ch; var tc = t.getContext('2d'); tc.imageSmoothingQuality = 'high'; tc.drawImage(s, 0, 0, cw, ch); s = t; steps++; }
    x.drawImage(s, 0, 0, w, h);
    c.toBlob(function (b) {
      if (!b) return NT.say($('rs-status'), 'err', 'Your browser could not create this format. Try JPG or PNG.');
      var ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg'; if (b.type && b.type !== type) ext = b.type === 'image/png' ? 'png' : ext;
      NT.download(b, name + '-' + w + 'x' + h + '.' + ext); NT.say($('rs-status'), 'ok', 'Done: ' + w + ' × ' + h + ' px, ' + (b.size / 1024).toFixed(0) + ' KB.');
    }, type, +$('rs-q').value / 100);
  });
  $('rs-reset').addEventListener('click', function () { im = null; $('rs-work').hidden = true; NT.clear($('rs-status')); });
})();
