/* Document maker: letters, certificates and forms from a JSON config. Business details are filled in automatically and records are kept in this browser. */
(function () {
  'use strict';
  var $ = NT.$, cfg = NT.cfg(); if (!cfg) return;
  var root = $('eng'), KEY = cfg.key, vals = {}, F = cfg.fields, BK = cfg.bulk ? cfg.bulk.id : null, FF = F.filter(function (f) { return f.id !== BK; });
  NT.profilePanel(root);
  var form = document.createElement('div'); form.className = 'form-grid'; root.appendChild(form);
  if (BK) { var bw = document.createElement('div'); bw.className = 'field'; bw.style.gridColumn = '1/-1'; bw.innerHTML = '<label for="d-bulk">' + NT.esc(cfg.bulk.label || 'Names') + ' <span class="hint">(one per line, each gets its own page)</span></label><textarea id="d-bulk" style="min-height:110px" placeholder="' + NT.esc(cfg.bulk.ph || '') + '"></textarea>'; form.appendChild(bw); }
  FF.forEach(function (f) {
    var w = document.createElement('div'); w.className = 'field'; if (f.wide) w.style.gridColumn = '1/-1';
    var h = '<label for="d-' + f.id + '">' + NT.esc(f.label) + (f.opt ? ' <span class="hint">(optional)</span>' : '') + '</label>';
    if (f.type === 'lines') h += '<textarea id="d-' + f.id + '" style="min-height:110px" placeholder="' + NT.esc(f.ph || '') + '"></textarea><span class="hint">One per line, parts separated by |  (' + NT.esc((f.cols || []).join(' | ')) + ')</span>';
    else if (f.type === 'textarea') h += '<textarea id="d-' + f.id + '" style="min-height:80px" placeholder="' + NT.esc(f.ph || '') + '"></textarea>';
    else if (f.type === 'select') h += '<select id="d-' + f.id + '">' + f.opts.map(function (o) { return '<option>' + NT.esc(o) + '</option>'; }).join('') + '</select>';
    else h += '<input type="' + (f.type || 'text') + '" id="d-' + f.id + '" autocomplete="off" placeholder="' + NT.esc(f.ph || '') + '"' + (f.type === 'number' ? ' inputmode="decimal" step="any"' : '') + '>';
    w.innerHTML = h; form.appendChild(w);
  });
  var bar = document.createElement('div'); bar.className = 'btn-row';
  bar.innerHTML = '<button type="button" class="btn" id="d-print">Print / Save as PDF</button><button type="button" class="btn ghost" id="d-copy">Copy text</button><button type="button" class="btn ghost" id="d-save">Save to history</button>' +
    (cfg.sample ? '<button type="button" class="btn ghost" id="d-sample">Fill example</button>' : '') + '<button type="button" class="btn ghost" id="d-reset">Clear form</button>';
  root.appendChild(bar);
  var st = document.createElement('div'); st.id = 'd-status'; st.hidden = true; root.appendChild(st);
  var hist = document.createElement('details'); hist.className = 'profile-box'; hist.innerHTML = '<summary>Saved history <span class="hint" id="d-hn"></span></summary><div id="d-hl"></div>'; root.appendChild(hist);
  var h3 = document.createElement('h3'); h3.style.margin = '22px 0 8px'; h3.textContent = 'Preview'; root.appendChild(h3);
  var out = document.createElement('div'); out.className = 'print-area doc-preview ' + (cfg.kind === 'cert' && !cfg.bulk ? 'is-cert' : ''); out.id = 'd-out'; out.setAttribute('aria-live', 'polite'); root.appendChild(out);

  function el(id) { return $('d-' + id); }
  function read() { FF.forEach(function (f) { vals[f.id] = el(f.id).value.trim(); }); if (BK) vals.__bulk = $('d-bulk').value; }
  function prof() { var p = NT.profile.get(); return { biz: p.name || '', owner: p.owner || '', bizaddr: p.address || '', bizphone: p.phone || '', bizemail: p.email || '', bizreg: p.reg || '', today: NT.longDate(NT.today()) }; }
  function fld(k) { return F.filter(function (x) { return x.id === k; })[0]; }
  function pl(k) { var f = fld(k), r = (vals[k] || '').split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { return l.split('|').map(function (x) { return x.trim(); }); }); return { f: f, rows: r }; }
  function sumc(rows, i) { return rows.reduce(function (a, r) { return a + (parseFloat(String(r[i] || '').replace(/,/g, '')) || 0); }, 0); }
  function derive(k, plain) {
    var m = k.match(/^(\w+?)_(amt|c2|c3|pct|n)$/), f = m && fld(m[1]); if (!f || f.type !== 'lines') { f = fld(k); if (!f || f.type !== 'lines') return null; m = null; }
    var d = pl(m ? m[1] : k), rows = d.rows, cols = f.cols || [];
    if (m) { var c2 = sumc(rows, 1), c3 = sumc(rows, 2); if (!rows.length) return ''; var amt = rows.reduce(function (a, r) { return a + (parseFloat(r[1]) || 0) * (parseFloat(r[2]) || 0); }, 0);
      return m[2] === 'amt' ? NT.money(amt) : m[2] === 'c2' ? String(Math.round(c2 * 100) / 100) : m[2] === 'c3' ? String(Math.round(c3 * 100) / 100) : m[2] === 'n' ? String(rows.length) : (c2 ? (Math.round(c3 / c2 * 1000) / 10) + '%' : ''); }
    if (!rows.length) return '';
    if (plain) return rows.map(function (r) { return '  - ' + r.join(' | '); }).join('\n');
    var h = '<table class="dp-table"><thead><tr><th>#</th>' + cols.map(function (c) { return '<th>' + NT.esc(c) + '</th>'; }).join('') + (f.amount ? '<th>Amount</th>' : '') + '</tr></thead><tbody>';
    rows.forEach(function (r, i) { h += '<tr><td>' + (i + 1) + '</td>' + cols.map(function (c, j) { return '<td>' + NT.esc(r[j] || '') + '</td>'; }).join('') + (f.amount ? '<td>' + NT.esc(NT.money((parseFloat(r[1]) || 0) * (parseFloat(r[2]) || 0))) + '</td>' : '') + '</tr>'; });
    return { html: h + '</tbody></table>' };
  }
  function numv(k) { var f = fld(k); if (f && f.type === 'lines') return 0; return parseFloat(String(vals[k] || '').replace(/,/g, '')) || 0; }
  function calcv(k) {
    var env = {}; F.forEach(function (f) { if (f.type === 'lines') { var rows = pl(f.id).rows; env[f.id + '_amt'] = rows.reduce(function (a, r) { return a + (parseFloat(r[1]) || 0) * (parseFloat(r[2]) || 0); }, 0); env[f.id + '_c2'] = sumc(rows, 1); env[f.id + '_c3'] = sumc(rows, 2); } else env[f.id] = numv(f.id); });
    try { var r = new Function('e', 'with(e){return (' + cfg.calc[k] + ');}')(env); return isFinite(r) ? NT.money(r) : ''; } catch (e) { return ''; }
  }
  function val(k, plain, P) {
    if (cfg.calc && k in cfg.calc) return calcv(k);
    if (k in P) return P[k]; var d = derive(k, plain); if (d != null) return d; return k in vals ? fmt(k) : '';
  }
  function fill(t, plain) {
    var P = prof();
    t = t.replace(/\[\[([\s\S]*?)\]\]/g, function (m, inner) { var ok = true; inner.replace(/\{(\w+)\}/g, function (x, k) { var v = val(k, plain, P); if (!v) ok = false; }); return ok ? inner : ''; });
    return t.replace(/\{(\w+)\}/g, function (m, k) { var v = val(k, plain, P); if (v && v.html) return v.html; return v ? (plain ? v : '<span class="v">' + NT.esc(v) + '</span>') : (plain ? '________' : '<span class="blank">________</span>'); });
  }
  function fmt(k) { var f = fld(k), v = vals[k]; return f && f.type === 'date' ? NT.longDate(v) : v; }
  function build(plain) {
    var P = prof(), L = [], inList = false, html = '';
    (cfg.body || []).forEach(function (line) {
      var t = fill(line, plain);
      if (line.indexOf('- ') === 0) { L.push({ li: t.slice(2) }); } else L.push({ t: t, raw: line });
    });
    if (plain) {
      var s = [];
      if (P.biz) s.push(P.biz.toUpperCase() + (P.bizaddr ? '\n' + P.bizaddr : '') + (P.bizphone ? '\nPhone: ' + P.bizphone : ''));
      s.push((cfg.dateLine === false ? '' : 'Date: ' + P.today) + '\n'); s.push(fill(cfg.title, true).toUpperCase() + '\n');
      L.forEach(function (x) { s.push(x.li != null ? '  - ' + x.li : (x.raw.indexOf('# ') === 0 ? '\n' + x.t.slice(2).toUpperCase() : x.t + '\n')); });
      s.push('\n' + (cfg.sign || ['Authorised signatory']).map(function (x) { return fill(x, true); }).join('                    '));
      return s.join('\n');
    }
    html += '<div class="dp-head">' + (P.biz ? '<div class="dp-biz">' + NT.esc(P.biz) + '</div>' : '<div class="dp-biz blank">Your business name</div>') +
      '<div class="dp-sub">' + [P.bizaddr, P.bizphone && 'Phone: ' + P.bizphone, P.bizemail, P.bizreg && 'Reg: ' + P.bizreg].filter(Boolean).map(NT.esc).join(' · ') + '</div></div>';
    if (cfg.kind !== 'cert' && cfg.dateLine !== false) html += '<p class="dp-date">Date: ' + NT.esc(P.today) + '</p>';
    html += '<h4 class="dp-title">' + fill(cfg.title) + '</h4>';
    L.forEach(function (x) {
      if (x.li != null) { if (!inList) { html += '<ul>'; inList = true; } html += '<li>' + x.li + '</li>'; return; }
      if (inList) { html += '</ul>'; inList = false; }
      html += x.raw.indexOf('# ') === 0 ? '<h5>' + x.t.slice(2) + '</h5>' : '<p>' + x.t + '</p>';
    });
    if (inList) html += '</ul>';
    html += '<div class="dp-sign">' + (cfg.sign || ['Authorised signatory']).map(function (s) { return '<div><span></span>' + fill(s) + '</div>'; }).join('') + '</div>';
    return html;
  }
  function names() { return BK ? vals.__bulk.split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean) : null; }
  function buildAll(plain) { if (!BK) return build(plain); var n = names(); if (!n.length) n = ['']; var keep = vals[BK]; var r = n.map(function (x) { vals[BK] = x; return plain ? build(true) : '<div class="doc-pg' + (cfg.kind === 'cert' ? ' is-cert' : '') + '">' + build(false) + '</div>'; }); vals[BK] = keep; return r.join(plain ? '\n\n----------------------------------------\n\n' : ''); }
  function render() { read(); out.innerHTML = buildAll(false); NT.store.set('draft.' + KEY, vals); }
  function histList() { return NT.store.get('hist.' + KEY, []) || []; }
  function drawHist() {
    var l = histList(), box = $('d-hl'); $('d-hn').textContent = l.length ? '(' + l.length + ' saved)' : '(nothing yet)';
    box.innerHTML = l.length ? l.map(function (h, i) { return '<div class="hrow"><span>' + NT.esc(h.label) + ' <small>' + NT.esc(h.when) + '</small></span><span><button type="button" class="btn small ghost" data-l="' + i + '">Open</button> <button type="button" class="btn small ghost" data-x="' + i + '">Delete</button></span></div>'; }).join('') : '<p class="hint">Documents you print, copy or save appear here so you can reuse them later.</p>';
  }
  function saveHist(quiet) {
    read(); var lab = BK ? cfg.title.replace(/\{\w+\}/g, '').trim() + ' (' + (names().length || 0) + ' names)' : (cfg.label || '').replace(/\{(\w+)\}/g, function (m, k) { return vals[k] || ''; }).trim() || cfg.title.replace(/\{\w+\}/g, '').trim();
    var l = histList().filter(function (h) { return h.label !== lab; }); l.unshift({ label: lab, when: new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }), vals: JSON.parse(JSON.stringify(vals)) }); NT.store.set('hist.' + KEY, l.slice(0, 25)); drawHist();
    if (!quiet) NT.say(st, 'ok', 'Saved in this browser. Open it later from "Saved history".');
  }
  function setVals(v) { if (BK) $('d-bulk').value = v.__bulk || ''; FF.forEach(function (f) { el(f.id).value = v[f.id] != null ? v[f.id] : (f.def === 'today' ? NT.today() : (f.def || '')); }); render(); }
  function autoProfile() { var P = prof(); FF.forEach(function (f) { if (f.profile && !el(f.id).value && P[f.profile]) el(f.id).value = P[f.profile]; }); }
  setVals(NT.store.get('draft.' + KEY, {})); autoProfile(); render(); drawHist();
  form.addEventListener('input', NT.debounce(render, 80)); form.addEventListener('change', render);
  document.addEventListener('ntprofile', function () { autoProfile(); render(); });
  $('d-print').addEventListener('click', function () { render(); saveHist(true); window.print(); });
  $('d-copy').addEventListener('click', function () { render(); saveHist(true); NT.copy(buildAll(true), $('d-copy')); });
  $('d-save').addEventListener('click', function () { render(); saveHist(); });
  $('d-reset').addEventListener('click', function () { NT.store.del('draft.' + KEY); setVals({}); autoProfile(); render(); NT.clear(st); });
  if (cfg.sample) $('d-sample').addEventListener('click', function () { setVals(cfg.sample); });
  $('d-hl').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var l = histList();
    if (b.hasAttribute('data-l')) { setVals(l[+b.getAttribute('data-l')].vals); window.scrollTo({ top: root.offsetTop, behavior: 'smooth' }); }
    if (b.hasAttribute('data-x')) { l.splice(+b.getAttribute('data-x'), 1); NT.store.set('hist.' + KEY, l); drawHist(); }
  });
})();
