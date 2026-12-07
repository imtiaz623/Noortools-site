/* Calculator engine: inputs and output formulas come from a JSON config. Last-used inputs are remembered in this browser. */
(function () {
  'use strict';
  var $ = NT.$, cfg = NT.cfg(); if (!cfg) return;
  var root = $('eng'), F = cfg.fields, O = cfg.outputs, KEY = 'calc.' + cfg.key;
  var useProfile = cfg.profile !== false; if (useProfile) NT.profilePanel(root);
  var form = document.createElement('div'); form.className = 'form-grid'; root.appendChild(form);
  F.forEach(function (f) {
    var w = document.createElement('div'); w.className = 'field'; if (f.wide) w.style.gridColumn = '1/-1';
    var h = '<label for="c-' + f.id + '">' + NT.esc(f.label) + (f.hint ? ' <span class="hint">(' + NT.esc(f.hint) + ')</span>' : '') + '</label>';
    if (f.type === 'select') h += '<select id="c-' + f.id + '">' + f.opts.map(function (o) { var v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o; return '<option value="' + NT.esc(v) + '">' + NT.esc(l) + '</option>'; }).join('') + '</select>';
    else h += '<input type="' + (f.type === 'text' ? 'text' : f.type === 'date' ? 'date' : 'number') + '" id="c-' + f.id + '" autocomplete="off"' + (f.type === 'text' || f.type === 'date' ? '' : ' inputmode="decimal" step="any" min="' + (f.min != null ? f.min : 0) + '"') + '>';
    w.innerHTML = h; form.appendChild(w);
  });
  var res = document.createElement('div'); res.className = 'stats'; res.setAttribute('aria-live', 'polite'); res.style.marginTop = '18px'; root.appendChild(res);
  var note = document.createElement('div'); note.id = 'c-note'; note.className = 'msg info'; note.hidden = true; root.appendChild(note);
  var bar = document.createElement('div'); bar.className = 'btn-row';
  bar.innerHTML = '<button type="button" class="btn" id="c-copy">Copy result</button><button type="button" class="btn ghost" id="c-print">Print / Save as PDF</button>' + (cfg.sample ? '<button type="button" class="btn ghost" id="c-sample">Fill example</button>' : '') + '<button type="button" class="btn ghost" id="c-reset">Reset</button>';
  root.appendChild(bar);
  var pr = document.createElement('div'); pr.className = 'print-area doc-preview'; pr.id = 'c-print-area'; pr.hidden = false; pr.style.marginTop = '14px'; root.appendChild(pr);

  function raw(f) { var e = $('c-' + f.id); if (f.type === 'text' || f.type === 'date') return e.value.trim(); if (f.type === 'select') { var n = parseFloat(e.value); return isNaN(n) ? e.value : n; } return parseFloat(e.value) || 0; }
  function setAll(v) { F.forEach(function (f) { var x = v && v[f.id] != null ? v[f.id] : f.def; $('c-' + f.id).value = x == null ? '' : x; }); }
  function fmt(v, t) {
    if (t === 'text') return String(v); if (typeof v === 'string') return v; if (!isFinite(v)) return '–';
    if (t === 'money') return NT.money(v); if (t === 'int') return Math.round(v).toLocaleString('en-US'); if (t === 'pct') return (Math.round(v * 10) / 10) + '%';
    return Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  var names = F.map(function (f) { return f.id; }), fn = {};
  function calc() {
    var vals = {}, outs = [], rows = '', ok = true; F.forEach(function (f) { vals[f.id] = raw(f); });
    O.forEach(function (o) {
      var v; try {
        var ids = Object.keys(vals); if (!fn[o.id] || fn[o.id].k !== ids.join()) fn[o.id] = { k: ids.join(), f: new Function(ids.join(','), 'ceil,floor,round,max,min,pow,abs,sqrt,daysTo', 'return (' + o.expr + ');') };
        v = fn[o.id].f.apply(null, ids.map(function (k) { return vals[k]; }).concat([Math.ceil, Math.floor, Math.round, Math.max, Math.min, Math.pow, Math.abs, Math.sqrt, NT.days]));
      } catch (e) { v = NaN; }
      if (typeof v === 'number' && !isFinite(v)) v = NaN; vals[o.id] = v; if (!o.hide) outs.push([o, v]);
    });
    res.innerHTML = outs.map(function (p) { return '<span class="stat' + (p[0].main ? ' main' : '') + '">' + NT.esc(p[0].label) + ': <strong>' + NT.esc(fmt(p[1], p[0].fmt)) + '</strong></span>'; }).join('');
    var t = cfg.notes && cfg.notes.map(function (n) { if (n.when) { try { if (!new Function(Object.keys(vals).join(','), 'return (' + n.when + ');').apply(null, Object.keys(vals).map(function (k) { return vals[k]; }))) return ''; } catch (e) { return ''; } } return n.text; }).filter(Boolean).join(' ');
    note.hidden = !t; note.textContent = t || '';
    var P = NT.profile.get();
    pr.innerHTML = '<div class="dp-head"><div class="dp-biz">' + NT.esc(P.name || cfg.title) + '</div><div class="dp-sub">' + NT.esc(cfg.title) + ' · ' + NT.esc(NT.longDate(NT.today())) + '</div></div><table class="dp-table"><tbody>' +
      F.map(function (f) { var v = vals[f.id]; return '<tr><td>' + NT.esc(f.label) + '</td><td>' + NT.esc(f.type === 'select' ? $('c-' + f.id).selectedOptions[0].textContent : v) + '</td></tr>'; }).join('') +
      '<tr><td colspan="2"><strong>Result</strong></td></tr>' + outs.map(function (p) { return '<tr><td>' + NT.esc(p[0].label) + '</td><td><strong>' + NT.esc(fmt(p[1], p[0].fmt)) + '</strong></td></tr>'; }).join('') + '</tbody></table>';
    var s = {}; F.forEach(function (f) { s[f.id] = $('c-' + f.id).value; }); NT.store.set(KEY, s);
    return { vals: vals, outs: outs };
  }
  setAll(NT.store.get(KEY, null)); calc();
  form.addEventListener('input', NT.debounce(calc, 60)); form.addEventListener('change', calc);
  document.addEventListener('ntprofile', calc);
  $('c-copy').addEventListener('click', function () { var r = calc(); NT.copy(cfg.title + '\n' + r.outs.map(function (p) { return p[0].label + ': ' + fmt(p[1], p[0].fmt); }).join('\n'), $('c-copy')); });
  $('c-print').addEventListener('click', function () { calc(); window.print(); });
  $('c-reset').addEventListener('click', function () { NT.store.del(KEY); setAll(null); calc(); });
  if (cfg.sample) $('c-sample').addEventListener('click', function () { setAll(cfg.sample); calc(); });
})();
