/* Label and card sheet maker: price tags, shelf labels, barcode labels, loyalty and table cards. One item per line; print on A4. */
(function () {
  'use strict';
  var $ = NT.$, cfg = NT.cfg(); if (!cfg) return;
  var root = $('eng'), KEY = 'lab.' + cfg.key, saved = NT.store.get(KEY, null) || {};
  NT.profilePanel(root);
  var form = document.createElement('div'); form.className = 'form-grid'; root.appendChild(form);
  var colsOpt = (cfg.cols || [2, 3, 4, 5]).map(function (n) { return '<option value="' + n + '"' + (n === cfg.defCols ? ' selected' : '') + '>' + n + ' per row</option>'; }).join('');
  form.innerHTML = '<div class="field" style="grid-column:1/-1"><label for="l-items">' + NT.esc(cfg.itemsLabel) + ' <span class="hint">(one per line: ' + NT.esc(cfg.format) + ')</span></label><textarea id="l-items" style="min-height:130px" placeholder="' + NT.esc(cfg.ph) + '"></textarea></div>' +
    '<div class="field"><label for="l-cols">Labels per row</label><select id="l-cols">' + colsOpt + '</select></div>' +
    '<div class="field"><label for="l-copies">Copies of each</label><input type="number" id="l-copies" min="1" max="200" value="1" inputmode="numeric"></div>' +
    '<div class="field"><label class="check"><input type="checkbox" id="l-shop" checked> Show shop name</label></div>' +
    '<div class="field"><label class="check"><input type="checkbox" id="l-border" checked> Cut-out border</label></div>' +
    (cfg.extra ? '<div class="field"><label for="l-extra">' + NT.esc(cfg.extra) + '</label><input type="text" id="l-extra" autocomplete="off"></div>' : '');
  var bar = document.createElement('div'); bar.className = 'btn-row';
  bar.innerHTML = '<button type="button" class="btn" id="l-print">Print / Save as PDF</button><button type="button" class="btn ghost" id="l-sample">Fill example</button><button type="button" class="btn ghost" id="l-reset">Clear</button>';
  root.appendChild(bar);
  var st = document.createElement('div'); st.id = 'l-status'; st.hidden = true; root.appendChild(st);
  var h3 = document.createElement('h3'); h3.style.margin = '22px 0 8px'; h3.textContent = 'Preview (A4 sheet)'; root.appendChild(h3);
  var out = document.createElement('div'); out.className = 'print-area lab-sheet'; out.id = 'l-out'; root.appendChild(out);
  function parse() {
    return $('l-items').value.split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { var p = l.split('|').map(function (x) { return x.trim(); }), o = {}; cfg.keys.forEach(function (k, i) { o[k] = p[i] || ''; }); return o; });
  }
  function render() {
    var items = parse(), copies = Math.max(1, Math.min(200, +$('l-copies').value || 1)), cols = +$('l-cols').value, P = NT.profile.get(), cur = NT.profile.cur(), all = [], html = '', extra = cfg.extra ? $('l-extra').value.trim() : '';
    items.forEach(function (o) { for (var i = 0; i < copies; i++) all.push(o); });
    if (all.length > 400) { all = all.slice(0, 400); NT.say(st, 'warn', 'Showing the first 400 labels. Print in smaller batches for best results.'); } else NT.clear(st);
    out.style.setProperty('--cols', cols); out.className = 'print-area lab-sheet ' + (cfg.style || '') + ($('l-border').checked ? ' bordered' : '');
    all.forEach(function (o) {
      html += '<div class="lab">';
      if ($('l-shop').checked && P.name) html += '<div class="lab-shop">' + NT.esc(P.name) + '</div>';
      cfg.render.forEach(function (r) {
        var v = o[r.f]; if (!v && !r.always) return;
        if (r.barcode) { html += '<div class="lab-bc">' + (NT.barcodeSvg(v, r.h || 34) || '') + '<div class="lab-code">' + NT.esc(v) + '</div></div>'; return; }
        if (r.qr) { html += '<div class="lab-qr" data-q="' + NT.esc(v) + '"></div>'; return; }
        var t = r.fmt === 'money' && v && !isNaN(parseFloat(v)) ? cur + ' ' + Number(parseFloat(v)).toLocaleString('en-US', { maximumFractionDigits: 2 }) : v;
        html += '<div class="' + (r.cls || '') + '">' + (r.pre ? NT.esc(r.pre) : '') + NT.esc(t) + '</div>';
      });
      if (extra) html += '<div class="lab-ex">' + NT.esc(extra) + '</div>';
      if ($('l-shop').checked && P.phone && cfg.showPhone) html += '<div class="lab-ph">' + NT.esc(P.phone) + '</div>';
      html += '</div>';
    });
    out.innerHTML = all.length ? html : '<p class="hint" style="padding:14px">Type your items above and the labels appear here.</p>';
    NT.store.set(KEY, { items: $('l-items').value, cols: $('l-cols').value, copies: $('l-copies').value, extra: extra });
  }
  if (saved.items) { $('l-items').value = saved.items; $('l-cols').value = saved.cols || $('l-cols').value; $('l-copies').value = saved.copies || 1; if (cfg.extra) $('l-extra').value = saved.extra || ''; }
  render();
  form.addEventListener('input', NT.debounce(render, 120)); form.addEventListener('change', render); document.addEventListener('ntprofile', render);
  $('l-print').addEventListener('click', function () { render(); window.print(); });
  $('l-sample').addEventListener('click', function () { $('l-items').value = cfg.sample; render(); });
  $('l-reset').addEventListener('click', function () { $('l-items').value = ''; NT.store.del(KEY); render(); });
})();
