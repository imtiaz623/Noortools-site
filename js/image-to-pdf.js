/* Image to PDF – converts JPG / PNG / WebP images into a single PDF using jsPDF, offline in the browser. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var list = $('img-list'), status = $('img-status'), bar = $('img-progress'), btn = $('img-make');
  var items = []; // {id, file, url, rot}
  var uid = 0, dragIndex = -1;
  var MAX_FILES = 100, MAX_BYTES = 25 * 1024 * 1024;

  function addFiles(files) {
    NT.clear(status);
    var skipped = 0;
    Array.prototype.forEach.call(files, function (f) {
      var okType = /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name);
      if (!okType || f.size > MAX_BYTES || items.length >= MAX_FILES) { skipped++; return; }
      items.push({ id: ++uid, file: f, url: URL.createObjectURL(f), rot: 0 });
    });
    if (skipped) NT.say(status, 'warn', skipped + ' file(s) were skipped – only JPG, PNG and WebP images under 25 MB are supported (max ' + MAX_FILES + ' images).');
    render();
  }

  function render() {
    list.innerHTML = '';
    items.forEach(function (it, i) {
      var li = document.createElement('li');
      li.draggable = true; li.dataset.index = i;
      li.innerHTML = '<span class="idx">' + (i + 1) + '</span><div class="pic"><img alt="Preview of ' + NT.esc(it.file.name) + '"></div>' +
        '<div class="nm"></div><div class="acts">' +
        '<button type="button" data-a="up" aria-label="Move earlier"' + (i === 0 ? ' disabled' : '') + '>←</button>' +
        '<button type="button" data-a="rot" aria-label="Rotate 90 degrees">⟳</button>' +
        '<button type="button" data-a="rm" aria-label="Remove image">✕</button>' +
        '<button type="button" data-a="down" aria-label="Move later"' + (i === items.length - 1 ? ' disabled' : '') + '>→</button></div>';
      var img = li.querySelector('img'); img.src = it.url; img.style.transform = 'rotate(' + it.rot + 'deg)';
      if (it.rot % 180 !== 0) img.style.maxWidth = '120px';
      li.querySelector('.nm').textContent = it.file.name;
      li.addEventListener('dragstart', function () { dragIndex = i; li.classList.add('dragging'); });
      li.addEventListener('dragend', function () { li.classList.remove('dragging'); });
      li.addEventListener('dragover', function (e) { e.preventDefault(); });
      li.addEventListener('drop', function (e) {
        e.preventDefault();
        if (dragIndex < 0 || dragIndex === i) return;
        var m = items.splice(dragIndex, 1)[0]; items.splice(i, 0, m); dragIndex = -1; render();
      });
      list.appendChild(li);
    });
    btn.disabled = !items.length;
    $('img-count').textContent = items.length ? items.length + ' image' + (items.length > 1 ? 's' : '') + ' ready – drag to reorder or use the arrows.' : 'No images selected yet.';
    $('img-clear').hidden = !items.length;
  }

  list.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var i = parseInt(b.closest('li').dataset.index, 10), a = b.dataset.a;
    if (a === 'up' && i > 0) { var t = items[i]; items[i] = items[i - 1]; items[i - 1] = t; }
    else if (a === 'down' && i < items.length - 1) { var t2 = items[i]; items[i] = items[i + 1]; items[i + 1] = t2; }
    else if (a === 'rot') items[i].rot = (items[i].rot + 90) % 360;
    else if (a === 'rm') { URL.revokeObjectURL(items[i].url); items.splice(i, 1); }
    render();
  });
  $('img-clear').addEventListener('click', function () {
    items.forEach(function (it) { URL.revokeObjectURL(it.url); }); items = []; NT.clear(status); NT.progress(bar, null); render();
  });
  NT.dropzone($('img-drop'), $('img-input'), addFiles);

  /** Draw the image (with rotation, white background) on a canvas and return a JPEG data URL + size. */
  function rasterise(it, quality) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        var MAXD = 3000, s = Math.min(1, MAXD / Math.max(img.naturalWidth, img.naturalHeight));
        var w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
        var swap = it.rot % 180 !== 0, c = document.createElement('canvas');
        c.width = swap ? h : w; c.height = swap ? w : h;
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.translate(c.width / 2, c.height / 2); x.rotate(it.rot * Math.PI / 180);
        x.drawImage(img, -w / 2, -h / 2, w, h);
        resolve({ data: c.toDataURL('image/jpeg', quality), w: c.width, h: c.height });
      };
      img.onerror = function () { reject(new Error('Could not read "' + it.file.name + '". The file may be corrupted.')); };
      img.src = it.url;
    });
  }

  btn.addEventListener('click', function () {
    NT.clear(status);
    if (!NT.needLib(window.jspdf && window.jspdf.jsPDF, status, 'jsPDF')) return;
    if (!items.length) return;
    var jsPDF = window.jspdf.jsPDF, size = $('img-size').value, orient = $('img-orient').value,
      margin = parseFloat($('img-margin').value), q = parseFloat($('img-quality').value), doc = null;
    btn.disabled = true; NT.progress(bar, 2);

    var chain = Promise.resolve();
    items.forEach(function (it, i) {
      chain = chain.then(function () { return rasterise(it, q); }).then(function (r) {
        var pw, ph, o;
        if (size === 'fit') { pw = r.w * 25.4 / 150; ph = r.h * 25.4 / 150; o = pw > ph ? 'l' : 'p'; margin = 0; }
        else {
          var base = size === 'letter' ? [215.9, 279.4] : [210, 297];
          o = orient === 'auto' ? (r.w > r.h ? 'l' : 'p') : (orient === 'landscape' ? 'l' : 'p');
          pw = o === 'l' ? base[1] : base[0]; ph = o === 'l' ? base[0] : base[1];
        }
        if (!doc) doc = new jsPDF({ unit: 'mm', format: [pw, ph], orientation: o });
        else doc.addPage([pw, ph], o);
        var aw = pw - 2 * margin, ah = ph - 2 * margin, sc = Math.min(aw / r.w, ah / r.h);
        var dw = r.w * sc, dh = r.h * sc;
        doc.addImage(r.data, 'JPEG', (pw - dw) / 2, (ph - dh) / 2, dw, dh, undefined, 'FAST');
        NT.progress(bar, Math.round(((i + 1) / items.length) * 95));
      });
    });
    chain.then(function () {
      var blob = doc.output('blob');
      NT.download(blob, 'images-' + new Date().toISOString().slice(0, 10) + '.pdf');
      NT.progress(bar, 100);
      NT.say(status, 'ok', 'Done! Your PDF (' + items.length + ' page' + (items.length > 1 ? 's' : '') + ', ' + (blob.size / 1048576).toFixed(2) + ' MB) was created on your device and downloaded.');
    }).catch(function (err) {
      NT.say(status, 'err', err.message || 'Something went wrong while creating the PDF.'); NT.progress(bar, null);
    }).then(function () { btn.disabled = !items.length; setTimeout(function () { NT.progress(bar, null); }, 1500); });
  });

  render();
})();
