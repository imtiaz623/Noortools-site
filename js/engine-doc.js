/* Document maker: letters, certificates and forms from a JSON config. Business details are filled in automatically and records are kept in this browser. */
(function () {
  'use strict';
  var $ = NT.$, cfg = NT.cfg(); if (!cfg) return;
  var root = $('eng'), KEY = cfg.key, vals = {}, F = cfg.fields;
  NT.profilePanel(root);
  var form = document.createElement('div'); form.className = 'form-grid'; root.appendChild(form);
  F.forEach(function (f) {
    var w = document.createElement('div'); w.className = 'field'; if (f.wide) w.style.gridColumn = '1/-1';
    var h = '<label for="d-' + f.id + '">' + NT.esc(f.label) + (f.opt ? ' <span class="hint">(optional)</span>' : '') + '</label>';
    if (f.type === 'textarea') h += '<textarea id="d-' + f.id + '" style="min-height:80px" placeholder="' + NT.esc(f.ph || '') + '"></textarea>';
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
  var out = document.createElement('div'); out.className = 'print-area doc-preview ' + (cfg.kind === 'cert' ? 'is-cert' : ''); out.id = 'd-out'; out.setAttribute('aria-live', 'polite'); root.appendChild(out);

  function el(id) { return $('d-' + id); }
  function read() { F.forEach(function (f) { vals[f.id] = el(f.id).value.trim(); }); }
  function prof() { var p = NT.profile.get(); return { biz: p.name || '', owner: p.owner || '', bizaddr: p.address || '', bizphone: p.phone || '', bizemail: p.email || '', bizreg: p.reg || '', today: NT.longDate(NT.today()) }; }
  function fill(t, plain) {
    var P = prof();
    t = t.replace(/\[\[([\s\S]*?)\]\]/g, function (m, inner) { var ok = true; inner.replace(/\{(\w+)\}/g, function (x, k) { var v = (k in P) ? P[k] : (k in vals ? fmt(k) : ''); if (!v) ok = false; }); return ok ? inner : ''; });
    return t.replace(/\{(\w+)\}/g, function (m, k) { var v = (k in P) ? P[k] : (k in vals ? fmt(k) : ''); return v ? (plain ? v : '<span class="v">' + NT.esc(v) + '</span>') : (plain ? '________' : '<span class="blank">________</span>'); });
  }
  function fmt(k) { var f = F.filter(function (x) { return x.id === k; })[0], v = vals[k]; return f && f.type === 'date' ? NT.longDate(v) : v; }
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
  function render() { read(); out.innerHTML = build(false); NT.store.set('draft.' + KEY, vals); }
  function histList() { return NT.store.get('hist.' + KEY, []) || []; }
  function drawHist() {
    var l = histList(), box = $('d-hl'); $('d-hn').textContent = l.length ? '(' + l.length + ' saved)' : '(nothing yet)';
    box.innerHTML = l.length ? l.map(function (h, i) { return '<div class="hrow"><span>' + NT.esc(h.label) + ' <small>' + NT.esc(h.when) + '</small></span><span><button type="button" class="btn small ghost" data-l="' + i + '">Open</button> <button type="button" class="btn small ghost" data-x="' + i + '">Delete</button></span></div>'; }).join('') : '<p class="hint">Documents you print, copy or save appear here so you can reuse them later.</p>';
  }
  function saveHist(quiet) {
    read(); var lab = (cfg.label || '').replace(/\{(\w+)\}/g, function (m, k) { return vals[k] || ''; }).trim() || cfg.title.replace(/\{\w+\}/g, '').trim();
    var l = histList().filter(function (h) { return h.label !== lab; }); l.unshift({ label: lab, when: new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }), vals: JSON.parse(JSON.stringify(vals)) }); NT.store.set('hist.' + KEY, l.slice(0, 25)); drawHist();
    if (!quiet) NT.say(st, 'ok', 'Saved in this browser. Open it later from "Saved history".');
  }
  function setVals(v) { F.forEach(function (f) { el(f.id).value = v[f.id] != null ? v[f.id] : (f.def === 'today' ? NT.today() : (f.def || '')); }); render(); }
  function autoProfile() { var P = prof(); F.forEach(function (f) { if (f.profile && !el(f.id).value && P[f.profile]) el(f.id).value = P[f.profile]; }); }
  setVals(NT.store.get('draft.' + KEY, {})); autoProfile(); render(); drawHist();
  form.addEventListener('input', NT.debounce(render, 80)); form.addEventListener('change', render);
  document.addEventListener('ntprofile', function () { autoProfile(); render(); });
  $('d-print').addEventListener('click', function () { render(); saveHist(true); window.print(); });
  $('d-copy').addEventListener('click', function () { render(); saveHist(true); NT.copy(build(true), $('d-copy')); });
  $('d-save').addEventListener('click', function () { render(); saveHist(); });
  $('d-reset').addEventListener('click', function () { NT.store.del('draft.' + KEY); setVals({}); autoProfile(); render(); NT.clear(st); });
  if (cfg.sample) $('d-sample').addEventListener('click', function () { setVals(cfg.sample); });
  $('d-hl').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var l = histList();
    if (b.hasAttribute('data-l')) { setVals(l[+b.getAttribute('data-l')].vals); window.scrollTo({ top: root.offsetTop, behavior: 'smooth' }); }
    if (b.hasAttribute('data-x')) { l.splice(+b.getAttribute('data-x'), 1); NT.store.set('hist.' + KEY, l); drawHist(); }
  });
})();
