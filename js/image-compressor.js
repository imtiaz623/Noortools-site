/* Image Compressor – shrinks JPG / PNG / WebP images to a target size in KB, entirely in the browser (canvas). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var list = $('ic-list'), status = $('ic-status'), btn = $('ic-run'), bar = $('ic-progress');
  var items = [], uid = 0, MAX_FILES = 30, MAX_BYTES = 40 * 1024 * 1024;

  function kb(n) { return n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : (n / 1024).toFixed(1) + ' KB'; }

  function addFiles(files) {
    NT.clear(status);
    var skipped = 0;
    Array.prototype.forEach.call(files, function (f) {
      var ok = /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name);
      if (!ok || f.size > MAX_BYTES || items.length >= MAX_FILES) { skipped++; return; }
      items.push({ id: ++uid, file: f, result: null });
    });
    if (skipped) NT.say(status, 'warn', skipped + ' file(s) skipped – only JPG, PNG and WebP images up to 40 MB are supported (max ' + MAX_FILES + ' files).');
    render();
  }

  function render() {
    list.innerHTML = '';
    items.forEach(function (it, i) {
      var li = document.createElement('li');
      li.className = 'ic-item';
      var r = it.result;
      var info = r
        ? '<span class="ic-sizes">' + kb(it.file.size) + ' → <strong>' + kb(r.blob.size) + '</strong> (' + (r.saved > 0 ? 'saved ' + r.saved + '%' : 'no reduction') + ') · ' + r.w + '×' + r.h + ' px</span><span class="ic-note ' + r.cls + '">' + NT.esc(r.note) + '</span>'
        : '<span class="ic-sizes">' + kb(it.file.size) + ' · waiting</span>';
      li.innerHTML = '<div class="ic-name"></div><div class="ic-meta">' + info + '</div><div class="ic-acts"></div>';
      li.querySelector('.ic-name').textContent = it.file.name;
      var acts = li.querySelector('.ic-acts');
      if (r) {
        var d = document.createElement('button');
        d.type = 'button'; d.className = 'btn small'; d.textContent = 'Download';
        d.addEventListener('click', function () { NT.download(r.blob, r.name); });
        acts.appendChild(d);
      }
      var x = document.createElement('button');
      x.type = 'button'; x.className = 'btn small ghost'; x.textContent = 'Remove'; x.setAttribute('aria-label', 'Remove ' + it.file.name);
      x.addEventListener('click', function () { items.splice(i, 1); render(); });
      acts.appendChild(x);
      list.appendChild(li);
    });
    btn.disabled = !items.length;
    $('ic-count').textContent = items.length ? items.length + ' image' + (items.length > 1 ? 's' : '') + ' ready.' : 'No images selected yet.';
    $('ic-clear').hidden = !items.length;
  }

  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Could not read "' + file.name + '". The file may be damaged.')); };
      img.src = url;
    });
  }

  function toBlob(canvas, type, q) {
    return new Promise(function (res) { canvas.toBlob(function (b) { res(b); }, type, q); });
  }

  /** Draw the image at the given scale on a white canvas. */
  function draw(img, scale) {
    var w = Math.max(1, Math.round(img.naturalWidth * scale)), h = Math.max(1, Math.round(img.naturalHeight * scale));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
    return c;
  }

  /** Binary-search the highest quality whose file size fits under the target. */
  async function bestQuality(canvas, type, target) {
    var hi = await toBlob(canvas, type, 0.95);
    if (!hi) return null;
    if (hi.size <= target) return { blob: hi, q: 0.95 };
    var lo = 0.2, loBlob = await toBlob(canvas, type, lo);
    if (loBlob.size > target) return { blob: loBlob, q: lo, over: true };
    var best = { blob: loBlob, q: lo };
    for (var i = 0; i < 7; i++) {
      var mid = (lo + 0.95) / 2;
      var b = await toBlob(canvas, type, mid);
      if (b.size <= target) { best = { blob: b, q: mid }; lo = mid; } else { break; }
    }
    // Refine between best.q and 0.95
    var a = best.q, z = 0.95;
    for (var j = 0; j < 6; j++) {
      var m = (a + z) / 2, bb = await toBlob(canvas, type, m);
      if (bb.size <= target) { best = { blob: bb, q: m }; a = m; } else { z = m; }
    }
    return best;
  }

  async function compressOne(it, opts) {
    var f = it.file, img = await loadImage(f);
    var maxDim = opts.maxDim, scale = 1;
    if (maxDim && Math.max(img.naturalWidth, img.naturalHeight) > maxDim) scale = maxDim / Math.max(img.naturalWidth, img.naturalHeight);
    var type = opts.type;
    var ext = type === 'image/webp' ? 'webp' : 'jpg';
    var probe = await toBlob(draw(img, 0.05), type, 0.5);
    if (probe && probe.type !== type) { type = 'image/jpeg'; ext = 'jpg'; opts.fallback = true; }
    if (f.size <= opts.target && scale === 1 && f.type === type) {
      return { blob: f, name: f.name, w: img.naturalWidth, h: img.naturalHeight, saved: 0, cls: 'ok', note: 'Already under the target size, so the original file is kept.' };
    }
    var res, canvas, steps = 0;
    for (;;) {
      canvas = draw(img, scale);
      res = await bestQuality(canvas, type, opts.target);
      if (!res) throw new Error('Your browser could not encode "' + f.name + '".');
      if (!res.over || Math.max(canvas.width, canvas.height) <= 240 || steps >= 14) break;
      scale *= 0.85; steps++;
    }
    var base = NT.baseName(f.name), saved = Math.round((1 - res.blob.size / f.size) * 100);
    var note, cls;
    if (res.blob.size <= opts.target) { note = 'Target reached' + (steps ? ' (image was also scaled down to fit)' : '') + '.'; cls = 'ok'; }
    else { note = 'Smallest size reached was above your target. Try a larger target or a smaller maximum dimension.'; cls = 'warn'; }
    if (res.blob.size >= f.size && f.size <= opts.target * 1.0001) { return { blob: f, name: f.name, w: img.naturalWidth, h: img.naturalHeight, saved: 0, cls: 'ok', note: 'Already under the target size, so the original file is kept.' }; }
    return { blob: res.blob, name: base + '-compressed.' + ext, w: canvas.width, h: canvas.height, saved: saved, cls: cls, note: note };
  }

  btn.addEventListener('click', async function () {
    NT.clear(status);
    var target = Math.round(NT.num($('ic-target')) * 1024);
    if (!(target >= 5 * 1024)) { NT.say(status, 'err', 'Enter a target size of at least 5 KB.'); return; }
    var opts = { target: target, type: $('ic-format').value, maxDim: parseInt($('ic-maxdim').value, 10) || 0, fallback: false };
    btn.disabled = true; NT.progress(bar, 3);
    var failed = 0;
    for (var i = 0; i < items.length; i++) {
      try { items[i].result = await compressOne(items[i], opts); }
      catch (e) { failed++; items[i].result = null; NT.say(status, 'err', e.message); }
      NT.progress(bar, 3 + 97 * (i + 1) / items.length);
      render();
    }
    btn.disabled = false;
    setTimeout(function () { NT.progress(bar, null); }, 600);
    if (!failed) {
      var total = items.reduce(function (s, it) { return s + (it.result ? it.result.blob.size : 0); }, 0);
      NT.say(status, 'ok', 'Done. Total size after compression: ' + kb(total) + '. Use the Download buttons next to each image.' + (opts.fallback ? ' (Your browser does not support WebP encoding, so JPEG was used.)' : ''));
    }
  });

  $('ic-clear').addEventListener('click', function () { items = []; NT.clear(status); render(); });
  NT.dropzone($('ic-drop'), $('ic-input'), addFiles);
  render();
})();
