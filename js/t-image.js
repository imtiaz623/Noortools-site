/* Image and canvas utilities. The page config selects the mode. Everything runs in the browser; files are never uploaded. */
(function () {
  'use strict';
  var cfg = NT.cfg(); if (!cfg) return; var U = NT.ui, esc = NT.esc, M = {}, root = NT.$('eng');
  var MM = 300 / 25.4; function mm(n) { return Math.round(n * MM); }
  function fontOK(s) { return s; }
  function loadFiles(files) { return Promise.all(Array.prototype.map.call(files, function (f) { return NT.loadImage(f).then(function (r) { r.file = f; return r; }); })); }
  function cover(ctx, im, x, y, w, h) { var r = Math.max(w / im.naturalWidth, h / im.naturalHeight), dw = im.naturalWidth * r, dh = im.naturalHeight * r; ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); ctx.restore(); }
  function wrap(ctx, text, maxW) { var out = []; String(text).split(/\n/).forEach(function (p) { var words = p.split(/\s+/).filter(Boolean), cur = ''; if (!words.length) { out.push(''); return; } words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); }); return out; }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'file'; }

  /* studio: inputs + optional files -> canvas preview, PNG download and print */
  function studio(c) {
    var form = U.el('div', 'form-grid'); root.appendChild(form); c.inputs.forEach(function (f) { U.field(form, f, 'i'); });
    var imgs = [], st, cv = document.createElement('canvas'), zone;
    if (c.files) zone = U.drop(root, { label: c.files.label, accept: 'image/*', multiple: !!c.files.multiple, hint: c.files.hint }, function (fl) { loadFiles(fl).then(function (r) { imgs = c.files.multiple ? imgs.concat(r) : r.slice(0, 1); list(); draw(); }, function (e) { NT.say(st, 'err', e.message); }); });
    var info = U.el('p', 'hint'); root.appendChild(info);
    var bl = [{ id: 'i-dl', text: 'Download PNG', fn: dl }]; if (c.print !== false) bl.push({ id: 'i-print', text: 'Print', ghost: true, fn: function () { draw(); window.print(); } });
    if (c.sample) bl.push({ id: 'i-sample', text: 'Fill example', ghost: true, fn: function () { U.write(c.inputs, c.sample, 'i'); draw(); } });
    if (c.files) bl.push({ id: 'i-clear', text: 'Remove images', ghost: true, fn: function () { imgs = []; list(); draw(); } });
    U.btns(root, bl); st = U.status(root);
    var box = U.el('div', 'print-area ut-out'); box.style.textAlign = 'center'; box.style.marginTop = '14px'; root.appendChild(box); cv.style.cssText = 'max-width:100%;height:auto;border:1px solid #cfd9e3;background:#fff;border-radius:6px'; box.appendChild(cv);
    function list() { info.textContent = imgs.length ? imgs.length + ' image' + (imgs.length > 1 ? 's' : '') + ' added: ' + imgs.map(function (i) { return i.file.name; }).slice(0, 4).join(', ') + (imgs.length > 4 ? '…' : '') : ''; }
    function draw() { var v = U.read(c.inputs, 'i'); try { c.draw(cv, v, imgs); NT.clear(st); } catch (e) { NT.say(st, 'err', e.message); } }
    function dl() { draw(); cv.toBlob(function (b) { if (b) NT.download(b, c.name || 'image.png'); }, 'image/png'); }
    root.addEventListener('input', NT.debounce(draw, 120)); root.addEventListener('change', draw); U.write(c.inputs, null, 'i'); draw();
    return { draw: draw };
  }

  M.story = function () {
    studio({ name: 'story.png', files: { label: 'Choose a background photo', hint: 'Optional. A plain colour is used if you skip this.' }, sample: { title: 'Winter Sale', sub: 'Up to 30% off this week', cta: 'Order on WhatsApp', bg: '#0f6b57', fg: '#ffffff', pos: 'middle', dark: 35 },
      inputs: [{ id: 'title', label: 'Big title', def: 'Your title' }, { id: 'sub', label: 'Smaller line', opt: true }, { id: 'cta', label: 'Button text', opt: true }, { id: 'bg', label: 'Background colour', type: 'color', def: '#0f6b57' }, { id: 'fg', label: 'Text colour', type: 'color', def: '#ffffff' }, { id: 'pos', label: 'Text position', type: 'select', opts: [['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']], def: 'middle' }, { id: 'dark', label: 'Darken photo (0–80%)', type: 'number', def: 30, min: 0, max: 80 }],
      draw: function (cv, v, imgs) {
        cv.width = 1080; cv.height = 1920; var x = cv.getContext('2d'); x.fillStyle = v.bg || '#0f6b57'; x.fillRect(0, 0, 1080, 1920);
        if (imgs[0]) { cover(x, imgs[0].img, 0, 0, 1080, 1920); x.fillStyle = 'rgba(0,0,0,' + (Math.min(80, Math.max(0, +v.dark || 0)) / 100) + ')'; x.fillRect(0, 0, 1080, 1920); }
        x.fillStyle = v.fg; x.textAlign = 'center'; x.textBaseline = 'top'; var F = 'system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif';
        x.font = '800 104px ' + F; var t = wrap(x, v.title, 900), x2 = (function () { x.font = '500 56px ' + F; return wrap(x, v.sub || '', 900); })();
        var H = t.length * 124 + (x2.length ? 30 + x2.length * 72 : 0) + (v.cta ? 150 : 0), y = v.pos === 'top' ? 280 : v.pos === 'bottom' ? 1920 - 360 - H : (1920 - H) / 2;
        x.font = '800 104px ' + F; t.forEach(function (l) { x.fillText(l, 540, y); y += 124; }); if (x2.length) { y += 30; x.font = '500 56px ' + F; x2.forEach(function (l) { x.fillText(l, 540, y); y += 72; }); }
        if (v.cta) { y += 50; x.font = '700 48px ' + F; var w = Math.min(900, x.measureText(v.cta).width + 120); x.fillStyle = v.fg; rr(x, 540 - w / 2, y, w, 100, 50); x.fill(); x.fillStyle = v.bg; x.textBaseline = 'middle'; x.fillText(v.cta, 540, y + 52); }
      } });
  };

  M.stamp = function () {
    studio({ name: 'stamp.png', print: true, sample: { shape: 'round', top: 'SWEET BITES BAKERY', mid: 'PAID', bottom: 'LAHORE', color: '#1d4ed8', date: '' },
      inputs: [{ id: 'shape', label: 'Shape', type: 'select', opts: [['round', 'Round'], ['rect', 'Rectangle']], def: 'round' }, { id: 'top', label: 'Top text (business name)', def: 'YOUR BUSINESS' }, { id: 'mid', label: 'Centre text', def: 'PAID' }, { id: 'bottom', label: 'Bottom text', opt: true }, { id: 'date', label: 'Date line (optional)', type: 'date', opt: true }, { id: 'color', label: 'Ink colour', type: 'color', def: '#1d4ed8' }],
      draw: function (cv, v) {
        var S = 700; cv.width = S; cv.height = v.shape === 'rect' ? 420 : S; var x = cv.getContext('2d'), c = v.color || '#1d4ed8'; x.clearRect(0, 0, cv.width, cv.height); x.strokeStyle = c; x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; var F = 'Arial Black,Impact,Arial,sans-serif', top = String(v.top || '').toUpperCase(), bot = String(v.bottom || '').toUpperCase();
        if (v.shape === 'rect') { x.lineWidth = 14; rr(x, 14, 14, S - 28, 392, 24); x.stroke(); x.lineWidth = 4; rr(x, 34, 34, S - 68, 352, 16); x.stroke(); x.font = '700 44px ' + F; x.fillText(top, S / 2, 100, S - 100); x.font = '900 120px ' + F; x.fillText(String(v.mid || '').toUpperCase(), S / 2, 210, S - 100); x.font = '700 40px ' + F; x.fillText([bot, v.date].filter(Boolean).join('  •  '), S / 2, 330, S - 100); return; }
        x.lineWidth = 16; x.beginPath(); x.arc(350, 350, 330, 0, 7); x.stroke(); x.lineWidth = 5; x.beginPath(); x.arc(350, 350, 300, 0, 7); x.stroke(); x.beginPath(); x.arc(350, 350, 175, 0, 7); x.stroke();
        function arc(txt, up) { if (!txt) return; var n = txt.length, span = Math.min(Math.PI * 1.15, n * 0.115), R = up ? 238 : 252; x.font = '700 50px ' + F; for (var i = 0; i < n; i++) { var a = (up ? -Math.PI / 2 - span / 2 : Math.PI / 2 + span / 2) + (n === 1 ? span / 2 : i * span / (n - 1)) * (up ? 1 : -1); x.save(); x.translate(350 + R * Math.cos(a), 350 + R * Math.sin(a)); x.rotate(a + (up ? Math.PI / 2 : -Math.PI / 2)); x.fillText(txt[i], 0, 0); x.restore(); } }
        arc(top, true); arc(bot, false); x.font = '900 70px ' + F; x.fillText(String(v.mid || '').toUpperCase(), 350, v.date ? 335 : 350, 300); if (v.date) { x.font = '700 30px ' + F; x.fillText(v.date, 350, 400, 280); }
      } });
    var n = U.el('p', 'hint', 'The PNG has a transparent background. This is a digital image for your own documents; do not use it to imitate an official or government seal.'); root.appendChild(n);
  };

  M.urdu = function () {
    var SZ = { sq: [1080, 1080, 'Square post (1080×1080)'], st: [1080, 1920, 'Story (1080×1920)'], ln: [1600, 900, 'Wide (1600×900)'], a4: [2480, 3508, 'A4 page'] };
    studio({ name: 'urdu-text.png', sample: { txt: 'نئے سال کی مبارک باد\nآپ کی دعاؤں کا شکریہ', size: 'sq', font: 'nastaliq', fs: 90, fg: '#ffffff', bg: '#0f6b57' },
      inputs: [{ id: 'txt', label: 'Urdu text', type: 'textarea', h: 110, dir: 'rtl', ph: 'یہاں اردو لکھیں' }, { id: 'size', label: 'Image size', type: 'select', opts: Object.keys(SZ).map(function (k) { return [k, SZ[k][2]]; }), def: 'sq' }, { id: 'font', label: 'Font style', type: 'select', opts: [['nastaliq', 'Nastaliq (if installed on your device)'], ['naskh', 'Naskh / Arabic']], def: 'nastaliq' }, { id: 'fs', label: 'Font size', type: 'number', def: 90, min: 20, max: 300 }, { id: 'fg', label: 'Text colour', type: 'color', def: '#ffffff' }, { id: 'bg', label: 'Background', type: 'color', def: '#0f6b57' }],
      draw: function (cv, v) {
        var s = SZ[v.size] || SZ.sq; cv.width = s[0]; cv.height = s[1]; var x = cv.getContext('2d'); x.fillStyle = v.bg; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = v.fg; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
        var fs = Math.min(300, Math.max(20, +v.fs || 90)), fam = v.font === 'naskh' ? '"Noto Naskh Arabic","Traditional Arabic","Segoe UI",Tahoma,serif' : '"Noto Nastaliq Urdu","Jameel Noori Nastaleeq","Alvi Nastaleeq","Noto Naskh Arabic","Segoe UI",Tahoma,serif'; x.font = fs + 'px ' + fam;
        var L = wrap(x, v.txt, cv.width * 0.84), lh = fs * (v.font === 'naskh' ? 1.5 : 2), y = cv.height / 2 - (L.length - 1) * lh / 2; L.forEach(function (l) { x.fillText(l, cv.width / 2, y); y += lh; });
      } });
    root.appendChild(U.el('p', 'hint', 'The font comes from your own device, so the picture looks the way your phone or computer draws Urdu. Nastaliq appears only if a Nastaliq font is installed; otherwise a clear Naskh font is used. Check the result before you share it.'));
  };

  M.passport = function () {
    studio({ name: 'passport-photos-a4.png', files: { label: 'Choose staff photos', multiple: true, hint: 'One or more photos. Filenames are used as captions.' }, sample: { size: '35x45', copies: 6, cap: true, lines: true },
      inputs: [{ id: 'size', label: 'Photo size', type: 'select', opts: [['35x45', '35 × 45 mm'], ['25x35', '25 × 35 mm'], ['51x51', '2 × 2 inch'], ['40x50', '40 × 50 mm']], def: '35x45' }, { id: 'copies', label: 'Copies of each photo', type: 'number', def: 6, min: 1, max: 60 }, { id: 'cap', label: 'Print the filename under each photo', type: 'checkbox', def: false }, { id: 'lines', label: 'Draw thin cut lines', type: 'checkbox', def: true }],
      draw: function (cv, v, imgs) {
        cv.width = 2480; cv.height = 3508; var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 2480, 3508); if (!imgs.length) { x.fillStyle = '#6b7c8c'; x.font = '60px sans-serif'; x.textAlign = 'center'; x.fillText('Add photos to see the A4 sheet', 1240, 1700); return; }
        var p = String(v.size).split('x'), w = mm(+p[0]), h = mm(+p[1]), gap = mm(2), cap = v.cap ? 46 : 0, mx = mm(10), my = mm(10), cx = mx, cy = my, n = Math.max(1, Math.min(60, +v.copies || 1)), count = 0, full = false;
        outer: for (var i = 0; i < imgs.length; i++) for (var k = 0; k < n; k++) { if (cx + w > 2480 - mx) { cx = mx; cy += h + cap + gap; } if (cy + h + cap > 3508 - my) { full = true; break outer; } cover(x, imgs[i].img, cx, cy, w, h); if (v.lines) { x.strokeStyle = '#999'; x.lineWidth = 1; x.strokeRect(cx, cy, w, h); } if (v.cap) { x.fillStyle = '#111'; x.font = '30px sans-serif'; x.textAlign = 'center'; x.fillText(imgs[i].file.name.replace(/\.[^.]+$/, '').slice(0, 22), cx + w / 2, cy + h + 34); } cx += w + gap; count++; }
        if (full) NT.say(NT.$('eng').querySelector('div[hidden], .msg') || document.body, 'warn', 'The sheet is full: only ' + count + ' photos fit on one A4 page. Lower the copies.');
      } });
    root.appendChild(U.el('p', 'hint', 'Photos are cropped to fill each frame. Print at 100% scale (no “fit to page”) so sizes stay correct. Check the size rules of the office that will accept the photo.'));
  };

  M.stickers = function () {
    studio({ name: 'sticker-sheet.png', files: { label: 'Choose a logo or picture (optional)', hint: 'Shown on every sticker.' }, sample: { txt: 'Fresh Bakes\nSweet Bites\nHandle with care', shape: 'round', size: 40, bg: '#fde68a', fg: '#1f2937', lines: true },
      inputs: [{ id: 'txt', label: 'Sticker text (one sticker per line; repeats to fill the page)', type: 'textarea', h: 90 }, { id: 'shape', label: 'Shape', type: 'select', opts: [['round', 'Circle'], ['rect', 'Rounded square'], ['wide', 'Label (wide)']], def: 'round' }, { id: 'size', label: 'Size (mm)', type: 'number', def: 40, min: 15, max: 100 }, { id: 'bg', label: 'Sticker colour', type: 'color', def: '#fde68a' }, { id: 'fg', label: 'Text colour', type: 'color', def: '#1f2937' }, { id: 'lines', label: 'Draw cut outline', type: 'checkbox', def: true }],
      draw: function (cv, v, imgs) {
        cv.width = 2480; cv.height = 3508; var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 2480, 3508); var T = String(v.txt || '').split(/\n/).map(function (s) { return s.trim(); }).filter(Boolean); if (!T.length && !imgs.length) T = [''];
        var s = mm(Math.min(100, Math.max(15, +v.size || 40))), w = v.shape === 'wide' ? Math.round(s * 1.8) : s, h = s, g = mm(4), mx = mm(10), cols = Math.max(1, Math.floor((2480 - 2 * mx + g) / (w + g))), rows = Math.max(1, Math.floor((3508 - 2 * mx + g) / (h + g))), ox = (2480 - (cols * (w + g) - g)) / 2, oy = mm(10);
        for (var i = 0; i < cols * rows; i++) { var cx = ox + (i % cols) * (w + g), cy = oy + Math.floor(i / cols) * (h + g), t = T.length ? T[i % T.length] : '';
          x.fillStyle = v.bg; if (v.shape === 'round') { x.beginPath(); x.arc(cx + w / 2, cy + h / 2, Math.min(w, h) / 2, 0, 7); x.fill(); if (v.lines) { x.strokeStyle = '#888'; x.lineWidth = 2; x.stroke(); } } else { rr(x, cx, cy, w, h, v.shape === 'rect' ? w * .12 : h * .2); x.fill(); if (v.lines) { x.strokeStyle = '#888'; x.lineWidth = 2; x.stroke(); } }
          var th = h * 0.1; if (imgs[0]) { var m = Math.min(w, h) * (t ? 0.5 : 0.7), im = imgs[0].img, r = Math.min(m / im.naturalWidth, m / im.naturalHeight); x.drawImage(im, cx + w / 2 - im.naturalWidth * r / 2, cy + (t ? h * 0.12 : h / 2 - im.naturalHeight * r / 2), im.naturalWidth * r, im.naturalHeight * r); }
          if (t) { x.fillStyle = v.fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + Math.round(th * 1.5) + 'px system-ui,Arial,sans-serif'; var L = wrap(x, t, w * 0.8), lh = th * 1.7, y0 = imgs[0] ? cy + h * 0.82 - (L.length - 1) * lh / 2 : cy + h / 2 - (L.length - 1) * lh / 2; L.forEach(function (l, j) { x.fillText(l, cx + w / 2, y0 + j * lh); }); } }
      } });
    root.appendChild(U.el('p', 'hint', 'Print on sticker paper at 100% scale. Do a test print on plain paper first and hold it against your sticker sheet.'));
  };

  M.seocheck = function () {
    var st = U.status(root), out = U.el('div', 'print-area'); U.drop(root, { label: 'Choose your featured image', accept: 'image/*', hint: 'JPG, PNG, WebP or GIF.' }, function (fl) {
      var f = fl[0]; NT.loadImage(f).then(function (r) {
        var w = r.img.naturalWidth, h = r.img.naturalHeight, ratio = w / h, kb = f.size / 1024, name = f.name, ext = (name.split('.').pop() || '').toLowerCase(), rows = [];
        function add(l, val, ok, note) { rows.push([l, val, ok, note]); }
        add('Width', w + ' px', w >= 1200, w >= 1200 ? 'Good for large previews on social platforms' : 'At least 1200 px wide is a common recommendation for big preview cards');
        add('Aspect ratio', ratio.toFixed(2) + ' : 1', Math.abs(ratio - 1.91) < 0.12, Math.abs(ratio - 1.91) < 0.12 ? 'Close to the common 1.91:1 (1200×630) share card' : 'Social sites may crop it; 1200×630 (1.91:1) is the common share size');
        add('File size', U.fmtSize(f.size), kb <= 300, kb <= 300 ? 'Small enough to load quickly' : kb <= 800 ? 'Acceptable, but compressing would help page speed' : 'Large. Compress it for faster loading');
        add('Format', ext.toUpperCase() || f.type, ['jpg', 'jpeg', 'png', 'webp', 'avif'].indexOf(ext) >= 0, ext === 'png' ? 'PNG is fine for graphics; photos are smaller as JPG or WebP' : 'Web-friendly format');
        var good = /^[a-z0-9-]+\.[a-z0-9]+$/.test(name); add('File name', name, good, good ? 'Lowercase with hyphens, which is clean' : 'Use lowercase words joined by hyphens, e.g. fruit-cake-recipe.jpg. Avoid spaces and IMG_1234 style names');
        var ok = rows.filter(function (r) { return r[2]; }).length;
        out.innerHTML = '<div class="tbl-scroll"><table class="tbl"><thead><tr><th>Check</th><th>Your image</th><th>Result</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td data-l="Check">' + esc(r[0]) + '</td><td data-l="Your image" style="overflow-wrap:anywhere">' + esc(r[1]) + '</td><td data-l="Result">' + (r[2] ? '✔ ' : '⚠ ') + esc(r[3]) + '</td></tr>'; }).join('') + '</tbody></table></div><p class="hint">Do not forget alt text: describe the picture in plain words on the page. These are guidelines, not rules from any search engine.</p>';
        NT.say(st, ok === rows.length ? 'ok' : 'info', ok + ' of ' + rows.length + ' checks look good.'); URL.revokeObjectURL(r.url);
      }, function (e) { NT.say(st, 'err', e.message); });
    }); root.appendChild(st); root.appendChild(out);
  };

  M.renamer = function () {
    var files = [], st = U.status(root), form = U.el('div', 'form-grid'), inputs = [{ id: 'pat', label: 'New name pattern', def: 'product-{n}', hint: 'Use {n} for the number and {name} for the old name' }, { id: 'start', label: 'Start number', type: 'number', def: 1 }, { id: 'pad', label: 'Number length', type: 'select', opts: ['1', '2', '3', '4'], def: '2' }, { id: 'clean', label: 'Clean {name} to lowercase-with-hyphens', type: 'checkbox', def: true }];
    root.appendChild(form); inputs.forEach(function (f) { U.field(form, f, 'r'); }); U.write(inputs, null, 'r');
    U.drop(root, { label: 'Choose files', multiple: true, hint: 'Any image or file type. Nothing is uploaded.' }, function (fl) { files = files.concat(Array.prototype.slice.call(fl)); go(); });
    U.btns(root, [{ id: 'r-zip', text: 'Download renamed ZIP', fn: zip }, { id: 'r-clear', text: 'Clear files', ghost: true, fn: function () { files = []; go(); } }]); root.appendChild(st); var out = U.el('div', 'ut-out'); root.appendChild(out);
    function names() { var v = U.read(inputs, 'r'), used = {}; return files.map(function (f, i) { var m = f.name.match(/^(.*?)(\.[^.]+)?$/), base = m[1], ext = (m[2] || '').toLowerCase(); var nm = String(v.pat || '{n}').replace(/\{name\}/g, v.clean ? slug(base) : base).replace(/\{n\}/g, String((+v.start || 0) + i).padStart(+v.pad, '0')).replace(/[\\/:*?"<>|]/g, '-'); var full = nm + ext, k = 1; while (used[full.toLowerCase()]) full = nm + '-' + (++k) + ext; used[full.toLowerCase()] = 1; return full; }); }
    function go() { if (!files.length) { out.innerHTML = ''; return NT.clear(st); } var n = names(); out.innerHTML = '<div class="tbl-scroll"><table class="tbl"><thead><tr><th>#</th><th>Old name</th><th>New name</th></tr></thead><tbody>' + files.map(function (f, i) { return '<tr><td data-l="#">' + (i + 1) + '</td><td data-l="Old name" style="overflow-wrap:anywhere">' + esc(f.name) + '</td><td data-l="New name" style="overflow-wrap:anywhere"><strong>' + esc(n[i]) + '</strong></td></tr>'; }).join('') + '</tbody></table></div>'; NT.say(st, 'info', files.length + ' file(s). Your originals are not changed; you download renamed copies.'); }
    function zip() { if (!files.length) return NT.say(st, 'warn', 'Add some files first.'); NT.say(st, 'info', 'Preparing ZIP…'); U.loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', function () { return window.JSZip; }).then(function () { var z = new JSZip(), n = names(); files.forEach(function (f, i) { z.file(n[i], f); }); return z.generateAsync({ type: 'blob' }); }).then(function (b) { NT.download(b, 'renamed-files.zip'); NT.say(st, 'ok', 'ZIP downloaded.'); }, function (e) { NT.say(st, 'err', e.message); }); }
    root.addEventListener('input', NT.debounce(go, 150)); root.addEventListener('change', go);
  };

  M.invite = function () {
    var inputs = [{ id: 'name', label: 'Child / guest of honour', def: 'Ayesha' }, { id: 'age', label: 'Turning (age, optional)', opt: true, def: '5' }, { id: 'date', label: 'Date and time', def: 'Saturday 20 December, 5 PM' }, { id: 'venue', label: 'Venue', def: 'Our home, Lahore' }, { id: 'msg', label: 'Short message', def: 'Please join us for cake and fun!', opt: true }, { id: 'c1', label: 'Colour 1', type: 'color', def: '#7c3aed' }, { id: 'c2', label: 'Colour 2', type: 'color', def: '#f472b6' }], form = U.el('div', 'form-grid'), st; root.appendChild(form); inputs.forEach(function (f) { U.field(form, f, 'v'); }); U.write(inputs, null, 'v');
    var cv = document.createElement('canvas'); cv.width = 540; cv.height = 960; cv.style.cssText = 'max-width:100%;height:auto;width:300px;border-radius:12px;border:1px solid #cfd9e3;display:block;margin:12px auto';
    var raf, t0, DUR = 9000;
    U.btns(root, [{ id: 'v-play', text: 'Play preview', ghost: true, fn: play }, { id: 'v-rec', text: 'Record & download video', fn: rec }]); st = U.status(root); root.appendChild(cv);
    var dots = []; for (var i = 0; i < 40; i++) dots.push({ x: Math.random() * 540, y: Math.random() * 960, r: 4 + Math.random() * 10, s: 0.3 + Math.random() * 0.9, a: Math.random() * 6 });
    function frame(t) { var v = U.read(inputs, 'v'), x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 540, 960); g.addColorStop(0, v.c1); g.addColorStop(1, v.c2); x.fillStyle = g; x.fillRect(0, 0, 540, 960);
      dots.forEach(function (d) { var y = (d.y + t / 1000 * d.s * 60) % 1000 - 20; x.globalAlpha = 0.35; x.fillStyle = '#fff'; x.beginPath(); x.arc(d.x + Math.sin(t / 900 + d.a) * 14, y, d.r, 0, 7); x.fill(); }); x.globalAlpha = 1;
      function fade(a, b) { return Math.max(0, Math.min(1, Math.min((t - a) / 500, (b - t) / 500 + 1))); } var F = 'system-ui,Arial,sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.textBaseline = 'middle';
      x.globalAlpha = fade(300, 99999); x.font = '700 40px ' + F; x.fillText("You're invited!", 270, 190 + (1 - fade(300, 99999)) * 30);
      x.globalAlpha = fade(1800, 99999); x.font = '900 92px ' + F; var nm = v.name || ''; x.fillText(nm, 270, 360, 480);
      if (v.age) { x.globalAlpha = fade(3000, 99999); x.font = '700 48px ' + F; x.fillText('is turning ' + v.age, 270, 450); }
      x.globalAlpha = fade(4200, 99999); x.font = '600 38px ' + F; wrap(x, v.date, 440).forEach(function (l, i) { x.fillText(l, 270, 600 + i * 48); });
      x.globalAlpha = fade(5400, 99999); x.font = '600 34px ' + F; wrap(x, v.venue, 440).forEach(function (l, i) { x.fillText(l, 270, 740 + i * 44); });
      if (v.msg) { x.globalAlpha = fade(6600, 99999); x.font = '500 30px ' + F; wrap(x, v.msg, 440).forEach(function (l, i) { x.fillText(l, 270, 850 + i * 40); }); } x.globalAlpha = 1; }
    function play(cb) { cancelAnimationFrame(raf); t0 = performance.now(); (function loop(n) { var t = n - t0; frame(Math.min(t, DUR)); if (t < DUR) raf = requestAnimationFrame(loop); else if (typeof cb === 'function') cb(); })(t0); }
    function rec() {
      if (!cv.captureStream || !window.MediaRecorder) return NT.say(st, 'err', 'Your browser cannot record video here. Try Chrome on a computer or recent Android.');
      var mt = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].filter(function (m) { return MediaRecorder.isTypeSupported(m); })[0], chunks = [], r = new MediaRecorder(cv.captureStream(30), mt ? { mimeType: mt } : undefined);
      r.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); }; r.onstop = function () { var b = new Blob(chunks, { type: r.mimeType || 'video/webm' }); NT.download(b, 'birthday-invitation.' + (/mp4/.test(b.type) ? 'mp4' : 'webm')); NT.say(st, 'ok', 'Video saved. WhatsApp and most phones play it; if one does not, open it in Chrome or convert it to MP4.'); };
      NT.say(st, 'info', 'Recording ' + DUR / 1000 + ' seconds… please wait.'); r.start(); play(function () { setTimeout(function () { r.stop(); }, 200); });
    }
    frame(DUR); root.addEventListener('input', function () { frame(DUR); });
  };

  var fn = M[cfg.mode]; if (fn) fn();
})();
