/* Card maker: ID badges, loyalty and discount cards, tickets, invitations, visiting cards. Fill a form (one card) or type one card per line (bulk). Print on A4. Everything stays in this browser. */
(function () {
  'use strict';
  var $ = NT.$, cfg = NT.cfg(); if (!cfg) return;
  var root = $('eng'), KEY = 'cards.' + cfg.key, saved = NT.store.get(KEY, null) || {}, form_ = !!cfg.fields, photoURL = '';
  var SZ = { cr80: { ar: '85.6/54', w: '85.6mm', pc: 2, s: 1, sc: 2 }, badge: { ar: '54/86', w: '54mm', pc: 3, s: 1, sc: 2 }, a6: { ar: '148/105', w: '148mm', pc: 1, s: .58, sc: 1 }, a6p: { ar: '105/148', w: '105mm', pc: 1, s: .8, sc: 1 }, ticket: { ar: '180/70', w: '180mm', pc: 1, s: .5, sc: 1 }, sq: { ar: '1/1', w: '80mm', pc: 2, s: 1.07, sc: 2 } };
  var Z = SZ[cfg.size || 'cr80'];
  NT.profilePanel(root);
  var form = document.createElement('div'); form.className = 'form-grid'; root.appendChild(form);
  function fieldHtml(f) {
    var h = '<label for="k-' + f.id + '">' + NT.esc(f.label) + (f.opt ? ' <span class="hint">(optional)</span>' : '') + '</label>';
    if (f.type === 'select') return h + '<select id="k-' + f.id + '">' + f.opts.map(function (o) { return '<option>' + NT.esc(o) + '</option>'; }).join('') + '</select>';
    if (f.type === 'textarea') return h + '<textarea id="k-' + f.id + '" style="min-height:64px" placeholder="' + NT.esc(f.ph || '') + '"></textarea>';
    return h + '<input type="' + (f.type || 'text') + '" id="k-' + f.id + '" autocomplete="off" placeholder="' + NT.esc(f.ph || '') + '"' + (f.type === 'number' ? ' inputmode="decimal" step="any"' : '') + '>';
  }
  if (form_) cfg.fields.forEach(function (f) { var w = document.createElement('div'); w.className = 'field'; if (f.wide) w.style.gridColumn = '1/-1'; w.innerHTML = fieldHtml(f); form.appendChild(w); });
  else { var w0 = document.createElement('div'); w0.className = 'field'; w0.style.gridColumn = '1/-1'; w0.innerHTML = '<label for="k-items">' + NT.esc(cfg.itemsLabel) + ' <span class="hint">(one per line: ' + NT.esc(cfg.format) + ')</span></label><textarea id="k-items" style="min-height:130px" placeholder="' + NT.esc(cfg.ph) + '"></textarea>'; form.appendChild(w0); }
  var ex = document.createElement('div'); ex.className = 'form-grid'; root.appendChild(ex);
  ex.innerHTML = '<div class="field"><label for="k-copies">' + (cfg.serial ? 'How many cards (numbered)' : 'Copies of each') + '</label><input type="number" id="k-copies" min="1" max="200" value="1" inputmode="numeric"></div>' +
    '<div class="field"><label for="k-theme">Style</label><select id="k-theme"><option value="solid">Solid colour</option><option value="light">Light with colour band</option><option value="dark">Dark</option></select></div>' +
    '<div class="field"><label for="k-acc">Accent colour</label><input type="color" id="k-acc" value="' + (cfg.accent || '#0f766e') + '" style="height:44px;padding:2px"></div>' +
    (cfg.photo ? '<div class="field"><label for="k-photo">Photo <span class="hint">(optional, stays on this device)</span></label><input type="file" id="k-photo" accept="image/*"></div>' : '') +
    (cfg.serial ? '<div class="field"><label for="k-start">First number</label><input type="number" id="k-start" min="0" value="' + (cfg.serial.start || 1) + '" inputmode="numeric"></div>' : '');
  var bar = document.createElement('div'); bar.className = 'btn-row';
  bar.innerHTML = '<button type="button" class="btn" id="k-print">Print / Save as PDF</button>' + (cfg.message ? '<button type="button" class="btn ghost" id="k-msg">Copy as message</button>' : '') + (cfg.vcf ? '<button type="button" class="btn ghost" id="k-vcf">Download contact (.vcf)</button><button type="button" class="btn ghost" id="k-vtxt">Copy contact text</button>' : '') + '<button type="button" class="btn ghost" id="k-sample">Fill example</button><button type="button" class="btn ghost" id="k-reset">Clear</button>';
  root.appendChild(bar);
  var st = document.createElement('div'); st.id = 'k-status'; st.hidden = true; root.appendChild(st);
  var h3 = document.createElement('h3'); h3.style.margin = '22px 0 8px'; h3.textContent = 'Preview'; root.appendChild(h3);
  var out = document.createElement('div'); out.className = 'print-area cd-sheet'; out.id = 'k-out'; root.appendChild(out);

  function items() {
    if (form_) { var o = {}; cfg.fields.forEach(function (f) { o[f.id] = $('k-' + f.id).value.trim(); }); return [o]; }
    return $('k-items').value.split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { var p = l.split('|').map(function (x) { return x.trim(); }), o = {}; cfg.keys.forEach(function (k, i) { o[k] = p[i] || ''; }); return o; });
  }
  function vcard(o, P) {
    var n = o.name || P.owner || '', L = ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + n + ';;;;', 'FN:' + n];
    var org = o.org || P.name; if (org) L.push('ORG:' + org); if (o.title) L.push('TITLE:' + o.title);
    var ph = o.phone || P.phone; if (ph) L.push('TEL;TYPE=CELL:' + ph); if (o.email || P.email) L.push('EMAIL:' + (o.email || P.email)); if (o.web) L.push('URL:' + o.web);
    var ad = o.address || P.address; if (ad) L.push('ADR;TYPE=WORK:;;' + ad + ';;;;'); L.push('END:VCARD'); return L.join('\r\n');
  }
  function qrSvg(text) {
    if (!window.qrcode || !text) return '<div class="cd-ph">QR</div>';
    try { if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; var q = qrcode(0, 'M'); q.addData(text); q.make(); return '<div class="cd-qr">' + q.createSvgTag({ scalable: true, margin: 0 }) + '</div>'; } catch (e) { return '<div class="cd-ph">QR too long</div>'; }
  }
  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }
  function card(o, idx, P) {
    var serial = cfg.serial ? (cfg.serial.prefix || '') + pad((+$('k-start').value || 0) + idx, cfg.serial.pad || 4) : '';
    var t = (cfg.tpl).replace(/\[\[([\s\S]*?)\]\]/g, function (m, inner) { var ok = true; inner.replace(/\{([\w:]+)\}/g, function (x, k) { if (tok(k, true) === '') ok = false; }); return ok ? inner : ''; });
    function tok(k, raw) {
      var m = k.match(/^(qr|bc|stamps|n2):?(\w*)$/); if (m) { var v = m[2] === 'v' ? vcard(o, P) : (m[2] ? o[m[2]] : serial);
        if (m[1] === 'qr') return raw ? (v ? 'x' : '') : qrSvg(m[2] === 'v' ? v : (v || '')); if (m[1] === 'bc') return raw ? (v ? 'x' : '') : '<div class="cd-bc">' + (NT.barcodeSvg(v, 30) || '') + '<small>' + NT.esc(v) + '</small></div>';
        if (m[1] === 'stamps') { var c = Math.max(0, Math.min(20, parseInt(o[m[2]], 10) || 0)), h = ''; for (var i = 0; i < c; i++) h += '<i></i>'; return raw ? (c ? 'x' : '') : '<div class="cd-st">' + h + '</div>'; } }
      var map = { shop: P.name, owner: P.owner, phone: P.phone, addr: P.address, email: P.email, reg: P.reg, n: serial, date: NT.longDate(NT.today()), cur: NT.profile.cur() };
      if (k === 'photo') return raw ? 'x' : (photoURL ? '<img class="cd-img" alt="Photo" src="' + photoURL + '">' : '<div class="cd-ph">Photo</div>');
      var v2 = k in map ? map[k] : o[k]; if (v2 == null) v2 = ''; var f = form_ && cfg.fields.filter(function (x) { return x.id === k; })[0]; if (f && f.type === 'date') v2 = NT.longDate(v2);
      return raw ? v2 : NT.esc(v2);
    }
    return '<div class="cd">' + t.replace(/\{([\w:]+)\}/g, function (m, k) { var r = tok(k, false); return r; }) + '</div>';
  }
  function render() {
    var P = NT.profile.get(), list = items(), copies = Math.max(1, Math.min(200, +$('k-copies').value || 1)), all = [];
    if (cfg.serial || form_) { var base = list.length ? list : []; base.forEach(function (o) { for (var i = 0; i < copies; i++) all.push(o); }); }
    else list.forEach(function (o) { for (var i = 0; i < copies; i++) all.push(o); });
    if (all.length > 300) { all = all.slice(0, 300); NT.say(st, 'warn', 'Showing the first 300 cards. Print in smaller batches.'); } else NT.clear(st);
    var th = $('k-theme').value; out.className = 'print-area cd-sheet th-' + th + ' sz-' + (cfg.size || 'cr80');
    out.style.cssText = '--ar:' + Z.ar + ';--w:' + Z.w + ';--pc:' + Z.pc + ';--s:' + Z.s + ';--sc:' + Z.sc + ';--acc:' + $('k-acc').value;
    var emptyOk = form_ && !all.length; out.innerHTML = all.length ? all.map(function (o, i) { return card(o, i, P); }).join('') : '<p class="hint" style="padding:14px">Fill in the details above and your cards appear here.</p>';
    var s = { theme: th, acc: $('k-acc').value, copies: $('k-copies').value }; if (form_) { s.f = {}; cfg.fields.forEach(function (f) { s.f[f.id] = $('k-' + f.id).value; }); } else s.items = $('k-items').value; if (cfg.serial) s.start = $('k-start').value;
    NT.store.set(KEY, s); return emptyOk;
  }
  function setAll(s) {
    s = s || {}; $('k-theme').value = s.theme || cfg.theme || 'solid'; if (s.acc || cfg.accent) $('k-acc').value = s.acc || cfg.accent; $('k-copies').value = s.copies || cfg.copies || 1; if (cfg.serial) $('k-start').value = s.start || cfg.serial.start || 1;
    if (form_) cfg.fields.forEach(function (f) { var v = s.f && s.f[f.id] != null ? s.f[f.id] : (f.def === 'today' ? NT.today() : (f.def || '')); $('k-' + f.id).value = v; }); else $('k-items').value = s.items || '';
  }
  function fromSample() { var s = cfg.sample; if (form_) { var o = {}; cfg.fields.forEach(function (f) { o[f.id] = s[f.id] != null ? s[f.id] : (f.def === 'today' ? NT.today() : ''); }); setAll({ f: o, theme: $('k-theme').value, acc: $('k-acc').value, copies: $('k-copies').value, start: cfg.serial && $('k-start').value }); } else setAll({ items: s, theme: $('k-theme').value, acc: $('k-acc').value, copies: $('k-copies').value, start: cfg.serial && $('k-start').value }); render(); }
  setAll(saved); render();
  root.addEventListener('input', NT.debounce(render, 120)); root.addEventListener('change', function (e) { if (e.target.id === 'k-photo') return; render(); }); document.addEventListener('ntprofile', render);
  if (cfg.photo) $('k-photo').addEventListener('change', function () { var f = this.files[0]; if (!f) { photoURL = ''; return render(); } var r = new FileReader(); r.onload = function () { photoURL = r.result; render(); }; r.readAsDataURL(f); });
  $('k-print').addEventListener('click', function () { render(); window.print(); });
  $('k-sample').addEventListener('click', fromSample);
  $('k-reset').addEventListener('click', function () { NT.store.del(KEY); photoURL = ''; setAll(null); render(); });
  if (cfg.message) $('k-msg').addEventListener('click', function () {
    var o = items()[0] || {}, P = NT.profile.get(), M = { shop: P.name, owner: P.owner, phone: P.phone, addr: P.address, email: P.email };
    var t = cfg.message.replace(/\[\[([\s\S]*?)\]\]/g, function (m, inner) { var ok = true; inner.replace(/\{(\w+)\}/g, function (x, k) { if (!(k in M ? M[k] : o[k])) ok = false; }); return ok ? inner : ''; }).replace(/\{(\w+)\}/g, function (m, k) { var v = k in M ? M[k] : o[k]; var f = form_ && cfg.fields.filter(function (x) { return x.id === k; })[0]; return f && f.type === 'date' ? NT.longDate(v) : (v || ''); });
    NT.copy(t, $('k-msg'));
  });
  if (cfg.vcf) {
    $('k-vtxt').addEventListener('click', function () { NT.copy(vcard(items()[0] || {}, NT.profile.get()), $('k-vtxt')); });
    $('k-vcf').addEventListener('click', function () { var o = items()[0] || {}; NT.download(new Blob([vcard(o, NT.profile.get())], { type: 'text/vcard' }), (NT.baseName(o.name || 'contact').replace(/\s+/g, '-').toLowerCase() || 'contact') + '.vcf'); });
  }
})();
