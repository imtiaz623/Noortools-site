/* Small UI helpers shared by the utility tools: build forms, drop zones and outputs without repeating markup. */
(function () {
  'use strict';
  var NT = window.NT = window.NT || {};
  if (!NT.$) NT.$ = function (id) { return document.getElementById(id); };
  if (!NT.cfg) NT.cfg = function () { var e = document.getElementById('cfg'); try { return JSON.parse(e.textContent); } catch (x) { return null; } };
  var U = NT.ui = {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  NT.esc = NT.esc || esc;
  U.el = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  U.field = function (parent, f, pre) {
    var w = U.el('div', 'field'); if (f.wide !== false && (f.type === 'textarea' || f.wide)) w.style.gridColumn = '1/-1';
    var id = (pre || 'u') + '-' + f.id, h = '<label for="' + id + '">' + esc(f.label) + (f.opt ? ' <span class="hint">(optional)</span>' : '') + '</label>';
    if (f.type === 'textarea') h += '<textarea id="' + id + '" style="min-height:' + (f.h || 120) + 'px" placeholder="' + esc(f.ph || '') + '"' + (f.dir ? ' dir="' + f.dir + '"' : '') + '></textarea>';
    else if (f.type === 'select') h += '<select id="' + id + '">' + f.opts.map(function (o) { var v = typeof o === 'object' ? o[0] : o, t = typeof o === 'object' ? o[1] : o; return '<option value="' + esc(v) + '">' + esc(t) + '</option>'; }).join('') + '</select>';
    else if (f.type === 'checkbox') h = '<label class="chk"><input type="checkbox" id="' + id + '"> ' + esc(f.label) + '</label>';
    else h += '<input type="' + (f.type || 'text') + '" id="' + id + '" autocomplete="off" placeholder="' + esc(f.ph || '') + '"' + (f.type === 'number' ? ' inputmode="decimal" step="any"' : '') + (f.min != null ? ' min="' + f.min + '"' : '') + (f.max != null ? ' max="' + f.max + '"' : '') + '>';
    if (f.hint) h += '<span class="hint">' + esc(f.hint) + '</span>';
    w.innerHTML = h; parent.appendChild(w); return w;
  };
  U.read = function (inputs, pre) { var v = {}; inputs.forEach(function (f) { var e = NT.$((pre || 'u') + '-' + f.id); v[f.id] = f.type === 'checkbox' ? e.checked : (f.type === 'number' ? (e.value === '' ? '' : +e.value) : e.value); }); return v; };
  U.write = function (inputs, v, pre) { inputs.forEach(function (f) { var e = NT.$((pre || 'u') + '-' + f.id); if (!e) return; var x = v && v[f.id] != null ? v[f.id] : (f.def != null ? f.def : ''); if (f.type === 'checkbox') e.checked = !!x; else e.value = x; }); };
  U.drop = function (parent, o, cb) {
    var z = U.el('div', 'dropzone'); z.tabIndex = 0; z.setAttribute('role', 'button'); z.setAttribute('aria-label', o.label || 'Choose files');
    z.innerHTML = '<input type="file" ' + (o.accept ? 'accept="' + o.accept + '"' : '') + (o.multiple ? ' multiple' : '') + '><span class="dz-btn">' + esc(o.label || 'Select file') + '</span><span class="dz-or">or drop ' + (o.multiple ? 'them' : 'it') + ' here</span>' + (o.hint ? '<span class="hint">' + esc(o.hint) + '</span>' : '');
    parent.appendChild(z); NT.dropzone(z, z.querySelector('input'), cb); return z;
  };
  U.btns = function (parent, list) { var r = U.el('div', 'btn-row'); list.forEach(function (b) { var e = U.el('button', 'btn' + (b.ghost ? ' ghost' : '')); e.type = 'button'; e.id = b.id; e.textContent = b.text; if (b.fn) e.addEventListener('click', b.fn); r.appendChild(e); }); parent.appendChild(r); return r; };
  U.status = function (parent) { var s = U.el('div'); s.hidden = true; parent.appendChild(s); return s; };
  U.stats = function (arr) { return arr.map(function (a) { return '<span class="stat' + (a[2] ? ' ' + a[2] : '') + '"><span>' + esc(a[0]) + '</span> <strong>' + esc(a[1]) + '</strong></span>'; }).join(''); };
  /* A live text tool: inputs on top, results below. cfg: key, inputs, sample, run(v) -> {stats, text, html, msg:[type,text], rows}, download:{name,mime,btn} */
  U.tool = function (c) {
    var root = NT.$('eng'), KEY = 'ut.' + c.key, saved = NT.store ? NT.store.get(KEY, null) : null;
    var form = U.el('div', 'form-grid'); root.appendChild(form); c.inputs.forEach(function (f) { U.field(form, f, 'u'); });
    var bl = [{ id: 'u-go', text: c.button || 'Run', fn: go }, { id: 'u-copy', text: 'Copy result', ghost: true }];
    if (c.download) bl.push({ id: 'u-dl', text: c.download.btn || 'Download', ghost: true });
    if (c.sample) bl.push({ id: 'u-sample', text: 'Fill example', ghost: true }); bl.push({ id: 'u-reset', text: 'Clear', ghost: true }); if (c.print) bl.push({ id: 'u-print', text: 'Print', ghost: true });
    U.btns(root, bl);
    var st = U.status(root), stats = U.el('div', 'stats'); stats.setAttribute('aria-live', 'polite'); root.appendChild(stats);
    var out = U.el('div', 'print-area ut-out'); root.appendChild(out), last = { text: '' };
    var last;
    function go() {
      var v = U.read(c.inputs, 'u'), r = {}; try { r = c.run(v) || {}; } catch (e) { r = { msg: ['err', 'Something went wrong: ' + e.message] }; }
      last = r; if (r.msg) NT.say(st, r.msg[0], r.msg[1]); else NT.clear(st);
      stats.innerHTML = r.stats ? U.stats(r.stats) : '';
      if (r.html != null) out.innerHTML = r.html; else if (r.text != null) { out.innerHTML = '<label for="u-out" class="sr-only">Result</label><textarea id="u-out" readonly style="min-height:' + (r.rows || 180) + 'px;width:100%;font-family:' + (c.mono === false ? 'inherit' : 'ui-monospace,Consolas,monospace') + ';font-size:.92rem"></textarea>'; NT.$('u-out').value = r.text; } else out.innerHTML = '';
      if (NT.store) NT.store.set(KEY, v);
    }
    root.addEventListener('input', NT.debounce(function () { if (c.live !== false) go(); }, 160)); root.addEventListener('change', function () { if (c.live !== false) go(); });
    NT.$('u-copy').addEventListener('click', function () { var t = last.copy != null ? last.copy : (last.text || out.innerText || ''); if (!t) return NT.say(st, 'warn', 'Nothing to copy yet.'); NT.copy(t, NT.$('u-copy')); });
    if (c.download) NT.$('u-dl').addEventListener('click', function () { var t = last.text || ''; if (!t) return NT.say(st, 'warn', 'Nothing to download yet.'); var d = typeof c.download.name === 'function' ? c.download.name(U.read(c.inputs, 'u')) : c.download.name; NT.download(new Blob([t], { type: c.download.mime || 'text/plain' }), d); });
    if (c.sample) NT.$('u-sample').addEventListener('click', function () { U.write(c.inputs, c.sample, 'u'); go(); });
    if (c.print) NT.$('u-print').addEventListener('click', function () { go(); window.print(); });
    NT.$('u-reset').addEventListener('click', function () { if (NT.store) NT.store.del(KEY); U.write(c.inputs, null, 'u'); out.innerHTML = ''; stats.innerHTML = ''; NT.clear(st); });
    U.write(c.inputs, saved, 'u'); var hasSaved = saved && c.inputs.some(function (f) { return saved[f.id]; }); if (hasSaved || c.auto) go();
    return { go: go, out: out, status: st };
  };
  U.fileUrl = function (f) { return URL.createObjectURL(f); };
  U.fmtSize = function (n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; };
  U.loadScript = function (src, test) { return new Promise(function (res, rej) { if (test && test()) return res(); var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Could not load a required library.')); }; document.head.appendChild(s); }); };
})();
