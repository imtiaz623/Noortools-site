/* Register / tracker engine: add records, search, totals, expiry and due alerts, CSV export and print. Records are saved in this browser only. */
(function () {
  'use strict';
  var $ = NT.$, cfg = NT.cfg(); if (!cfg) return;
  var root = $('eng'), C = cfg.rank ? [{ id: '__rank', label: cfg.rank.label || 'Rank', type: 'calc' }].concat(cfg.cols) : cfg.cols, KEY = 'tbl.' + cfg.key, rows = NT.store.get(KEY, []) || [], edit = -1, sortCol = cfg.sort || null, sortDir = cfg.sortDesc ? -1 : 1, q = '';
  NT.profilePanel(root);
  var inputs = C.filter(function (c) { return c.type !== 'calc'; });
  var form = document.createElement('div'); form.className = 'form-grid'; root.appendChild(form);
  inputs.forEach(function (c) {
    var w = document.createElement('div'); w.className = 'field'; if (c.wide) w.style.gridColumn = '1/-1';
    var h = '<label for="t-' + c.id + '">' + NT.esc(c.label) + (c.opt ? ' <span class="hint">(optional)</span>' : '') + '</label>';
    if (c.type === 'select') h += '<select id="t-' + c.id + '">' + c.opts.map(function (o) { return '<option>' + NT.esc(o) + '</option>'; }).join('') + '</select>';
    else if (c.type === 'textarea') h += '<textarea id="t-' + c.id + '" style="min-height:60px"></textarea>';
    else h += '<input type="' + (c.type === 'number' ? 'number' : c.type === 'date' ? 'date' : 'text') + '" id="t-' + c.id + '" autocomplete="off"' + (c.type === 'number' ? ' inputmode="decimal" step="any"' : '') + (c.ph ? ' placeholder="' + NT.esc(c.ph) + '"' : '') + '>';
    w.innerHTML = h; form.appendChild(w);
  });
  var bar = document.createElement('div'); bar.className = 'btn-row';
  bar.innerHTML = '<button type="button" class="btn" id="t-add">Add to list</button><button type="button" class="btn ghost" id="t-cancel" hidden>Cancel edit</button>';
  root.appendChild(bar);
  var st = document.createElement('div'); st.id = 't-status'; st.hidden = true; root.appendChild(st);
  var head = document.createElement('div'); head.className = 'tbl-head';
  head.innerHTML = '<h3 style="margin:0">Your records</h3><input type="search" id="t-q" placeholder="Search…" aria-label="Search records"><span class="hint" id="t-n"></span>';
  root.appendChild(head);
  var stats = document.createElement('div'); stats.className = 'stats'; stats.setAttribute('aria-live', 'polite'); root.appendChild(stats);
  var wrap = document.createElement('div'); wrap.className = 'print-area tbl-wrap'; wrap.id = 't-wrap'; root.appendChild(wrap);
  var act = document.createElement('div'); act.className = 'btn-row';
  act.innerHTML = '<button type="button" class="btn ghost" id="t-print">Print / Save as PDF</button><button type="button" class="btn ghost" id="t-csv">Download CSV (Excel)</button>' + (cfg.sample ? '<button type="button" class="btn ghost" id="t-sample">Add example rows</button>' : '') + '<button type="button" class="btn ghost" id="t-clear">Delete all records</button>';
  root.appendChild(act);
  var fns = {};
  function calcRow(r, prev) {
    var o = {}; C.forEach(function (c) { if (c.type !== 'calc') o[c.id] = c.type === 'number' ? parseFloat(r[c.id]) || 0 : (r[c.id] || ''); });
    C.forEach(function (c) {
      if (c.type !== 'calc') return; var v;
      try { var ids = Object.keys(o); fns[c.id] = fns[c.id] && fns[c.id].k === ids.join() ? fns[c.id] : { k: ids.join(), f: new Function(ids.join(','), 'daysTo,daysSince,max,min,round', 'return (' + c.expr + ');') };
        v = fns[c.id].f.apply(null, ids.map(function (k) { return o[k]; }).concat([NT.days, function (d) { return -NT.days(d); }, Math.max, Math.min, Math.round])); } catch (e) { v = NaN; }
      if (c.run) v = (prev && prev[c.id] || 0) + (isFinite(v) ? v : 0);
      o[c.id] = v;
    });
    return o;
  }
  function view() {
    var out = [], prev = null;
    rows.forEach(function (r, i) { var o = calcRow(r, prev); o.__i = i; prev = o; out.push(o); });
    if (cfg.rank) out.forEach(function (o) { var v = +o[cfg.rank.col] || 0; o.__rank = 1 + out.filter(function (x) { return (+x[cfg.rank.col] || 0) > v; }).length; });
    if (q) { var w = q.toLowerCase().split(/\s+/); out = out.filter(function (o) { var t = C.map(function (c) { return o[c.id]; }).join(' ').toLowerCase(); return w.every(function (x) { return t.indexOf(x) > -1; }); }); }
    if (sortCol) { var c = C.filter(function (x) { return x.id === sortCol; })[0]; out.sort(function (a, b) { var x = a[sortCol], y = b[sortCol]; if (c && (c.type === 'number' || c.type === 'calc')) return ((+x || 0) - (+y || 0)) * sortDir; return String(x || '').localeCompare(String(y || '')) * sortDir; }); }
    return out;
  }
  function cell(c, v) {
    if (c.type === 'date') return v ? NT.esc(NT.longDate(v)) : ''; if (c.type === 'number' || c.type === 'calc') { if (typeof v === 'number' && isFinite(v)) return (c.money ? NT.money(v) : Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 })); return v === '' || v == null ? '' : '–'; }
    return NT.esc(v);
  }
  function badge(o) {
    var b = '';
    if (cfg.expiry) { var d = NT.days(o[cfg.expiry.col]); if (!isNaN(d)) { if (d < 0) b = '<span class="bd red">Expired ' + (-d) + ' d ago</span>'; else if (d <= (cfg.expiry.warn || 60)) b = '<span class="bd amb">' + d + ' days left</span>'; else b = '<span class="bd grn">OK</span>'; } }
    if (cfg.due) { var paid = cfg.due.paid ? /paid|yes|done/i.test(o[cfg.due.paid]) : false; var d2 = NT.days(o[cfg.due.col]); if (!paid && !isNaN(d2)) b = d2 < 0 ? '<span class="bd red">' + (-d2) + ' days overdue</span>' : '<span class="bd amb">due in ' + d2 + ' d</span>'; else if (paid) b = '<span class="bd grn">Paid</span>'; }
    return b;
  }
  function render() {
    var v = view(), totals = {}, h = '<table class="tbl"><thead><tr>';
    C.forEach(function (c) { h += '<th><button type="button" class="th" data-s="' + c.id + '">' + NT.esc(c.label) + (sortCol === c.id ? (sortDir > 0 ? ' ▲' : ' ▼') : '') + '</button></th>'; });
    if (cfg.expiry || cfg.due) h += '<th>Status</th>'; h += '<th class="noprint">Actions</th></tr></thead><tbody>';
    v.forEach(function (o) {
      var cls = ''; if (cfg.expiry) { var d = NT.days(o[cfg.expiry.col]); if (!isNaN(d)) cls = d < 0 ? 'r-red' : d <= (cfg.expiry.warn || 60) ? 'r-amb' : ''; }
      h += '<tr class="' + cls + '">'; C.forEach(function (c) { h += '<td data-l="' + NT.esc(c.label) + '">' + cell(c, o[c.id]) + '</td>'; if (c.total) totals[c.id] = (totals[c.id] || 0) + (isFinite(o[c.id]) ? +o[c.id] || 0 : 0); });
      if (cfg.expiry || cfg.due) h += '<td>' + badge(o) + '</td>'; h += '<td class="noprint"><button type="button" class="btn small ghost" data-e="' + o.__i + '">Edit</button> <button type="button" class="btn small ghost" data-d="' + o.__i + '">Delete</button></td></tr>';
    });
    if (!v.length) h += '<tr><td colspan="' + (C.length + 2) + '" class="hint">' + (rows.length ? 'No record matches your search.' : (cfg.empty || 'Nothing here yet. Add your first record above.')) + '</td></tr>';
    else if (Object.keys(totals).length) { h += '<tr class="tot">'; C.forEach(function (c, i) { h += '<td>' + (c.total ? '<strong>' + cell(c, totals[c.id]) + '</strong>' : (i === 0 ? '<strong>Total</strong>' : '')) + '</td>'; }); h += (cfg.expiry || cfg.due ? '<td></td>' : '') + '<td class="noprint"></td></tr>'; }
    h += '</tbody></table>'; var P = NT.profile.get();
    wrap.innerHTML = '<div class="dp-head print-only"><div class="dp-biz">' + NT.esc(P.name || cfg.title) + '</div><div class="dp-sub">' + NT.esc(cfg.title) + ' · ' + NT.esc(NT.longDate(NT.today())) + '</div></div><div class="tbl-scroll">' + h + '</div>';
    var s = '<span class="stat">Records: <strong>' + rows.length + '</strong></span>'; C.forEach(function (c) { if (c.total && rows.length) s += '<span class="stat">' + NT.esc(c.label) + ': <strong>' + cell(c, totals[c.id]) + '</strong></span>'; });
    if (cfg.expiry) { var ex = 0, soon = 0; view().forEach(function (o) { var d = NT.days(o[cfg.expiry.col]); if (d < 0) ex++; else if (d <= (cfg.expiry.warn || 60)) soon++; }); s += '<span class="stat red">Expired: <strong>' + ex + '</strong></span><span class="stat amb">Expiring soon: <strong>' + soon + '</strong></span>'; }
    if (cfg.due) { var od = 0, tot = 0; view().forEach(function (o) { var paid = cfg.due.paid ? /paid|yes|done/i.test(o[cfg.due.paid]) : false; if (!paid && NT.days(o[cfg.due.col]) < 0) { od++; if (cfg.due.amt) tot += +o[cfg.due.amt] || 0; } }); s += '<span class="stat red">Overdue: <strong>' + od + '</strong></span>' + (cfg.due.amt ? '<span class="stat red">Overdue amount: <strong>' + NT.esc(NT.money(tot)) + '</strong></span>' : ''); }
    if (cfg.stats) cfg.stats.forEach(function (x) { var val = 0; try { val = new Function('rows', 'return (' + x.expr + ');')(v); } catch (e) { val = NaN; } s += '<span class="stat">' + NT.esc(x.label) + ': <strong>' + NT.esc(x.fmt === 'money' ? NT.money(val) : (isFinite(val) ? Number(val).toLocaleString('en-US', { maximumFractionDigits: 2 }) : '–')) + '</strong></span>'; });
    stats.innerHTML = s; if (cfg.summary) wrap.insertAdjacentHTML('beforeend', summary(v)); $('t-n').textContent = q ? v.length + ' of ' + rows.length + ' shown' : '';
  }
  function summary(v) {
    var S = cfg.summary, g = {}, order = [], by = C.filter(function (c) { return c.id === S.by; })[0];
    v.forEach(function (o) { var k = String(o[S.by] || '(blank)').trim() || '(blank)'; if (!g[k]) { g[k] = { n: 0 }; order.push(k); } g[k].n++; (S.sum || []).forEach(function (c) { g[k][c] = (g[k][c] || 0) + (+o[c] || 0); }); (S.min || []).forEach(function (c) { var x = +o[c]; if (x === x && o[c] !== '') g[k]['min_' + c] = g[k]['min_' + c] == null ? x : Math.min(g[k]['min_' + c], x); }); });
    if (!order.length) return ''; order.sort();
    var col = function (id) { return C.filter(function (c) { return c.id === id; })[0] || {}; };
    var h = '<h3 style="margin:18px 0 8px">' + NT.esc(S.title || 'Summary') + '</h3><div class="tbl-scroll"><table class="tbl"><thead><tr><th>' + NT.esc(by ? by.label : S.by) + '</th><th>Records</th>' + (S.sum || []).map(function (c) { return '<th>' + NT.esc(col(c).label || c) + ' (total)</th>'; }).join('') + (S.min || []).map(function (c) { return '<th>Lowest ' + NT.esc(col(c).label || c) + '</th>'; }).join('') + '</tr></thead><tbody>';
    order.forEach(function (k) { h += '<tr><td data-l="' + NT.esc(by ? by.label : S.by) + '">' + NT.esc(k) + '</td><td data-l="Records">' + g[k].n + '</td>' + (S.sum || []).map(function (c) { return '<td data-l="' + NT.esc(col(c).label || c) + '">' + cell(col(c), g[k][c]) + '</td>'; }).join('') + (S.min || []).map(function (c) { return '<td data-l="Lowest">' + (g[k]['min_' + c] != null ? cell(col(c), g[k]['min_' + c]) : '–') + '</td>'; }).join('') + '</tr>'; });
    return h + '</tbody></table></div>';
  }
  function save() { if (!NT.store.set(KEY, rows)) NT.say(st, 'warn', 'Could not save in this browser (storage may be full or blocked). Download the CSV to keep your records.'); }
  function el(id) { return $('t-' + id); }
  function clearForm() { inputs.forEach(function (c) { el(c.id).value = c.def === 'today' ? NT.today() : (c.def != null ? c.def : (c.type === 'select' ? c.opts[0] : '')); }); edit = -1; $('t-add').textContent = 'Add to list'; $('t-cancel').hidden = true; }
  $('t-add').addEventListener('click', function () {
    var r = {}, miss = []; inputs.forEach(function (c) { r[c.id] = el(c.id).value.trim(); if (c.req && !r[c.id]) miss.push(c.label); });
    if (miss.length) return NT.say(st, 'err', 'Please fill in: ' + miss.join(', ') + '.'); NT.clear(st);
    if (edit > -1) rows[edit] = r; else rows.push(r); save(); clearForm(); render(); NT.say(st, 'ok', 'Saved in this browser.'); setTimeout(function () { NT.clear(st); }, 1800);
  });
  $('t-cancel').addEventListener('click', clearForm);
  wrap.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-s')) { var s = b.getAttribute('data-s'); if (sortCol === s) sortDir = -sortDir; else { sortCol = s; sortDir = 1; } render(); }
    if (b.hasAttribute('data-d') && confirm('Delete this record?')) { rows.splice(+b.getAttribute('data-d'), 1); save(); render(); }
    if (b.hasAttribute('data-e')) { edit = +b.getAttribute('data-e'); var r = rows[edit]; inputs.forEach(function (c) { el(c.id).value = r[c.id] || ''; }); $('t-add').textContent = 'Update record'; $('t-cancel').hidden = false; form.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  });
  $('t-q').addEventListener('input', NT.debounce(function () { q = $('t-q').value.trim(); render(); }, 100));
  $('t-print').addEventListener('click', function () { window.print(); });
  $('t-csv').addEventListener('click', function () {
    if (!rows.length) return NT.say(st, 'warn', 'There are no records to download yet.'); var v = view();
    NT.download(new Blob(['﻿' + NT.csv([C.map(function (c) { return c.label; })].concat(v.map(function (o) { return C.map(function (c) { return o[c.id]; }); })))], { type: 'text/csv;charset=utf-8' }), cfg.key + '-' + NT.today() + '.csv');
  });
  $('t-clear').addEventListener('click', function () { if (rows.length && confirm('Delete ALL records from this browser? This cannot be undone. Download the CSV first if you need a copy.')) { rows = []; save(); render(); } });
  if (cfg.sample) $('t-sample').addEventListener('click', function () { cfg.sample.forEach(function (r) { rows.push(r); }); save(); render(); });
  document.addEventListener('ntprofile', render);
  clearForm(); render();
})();
