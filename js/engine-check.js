/* Checklist engine: tick items, see a score, add notes, print or copy. Progress is saved in this browser. */
(function () {
  'use strict';
  var $ = NT.$, cfg = NT.cfg(); if (!cfg) return;
  var root = $('eng'), KEY = 'chk.' + cfg.key, S = NT.store.get(KEY, null) || { c: {}, f: {}, n: '' }, total = 0;
  if (cfg.profile) NT.profilePanel(root);
  if (cfg.fields) { var fg = document.createElement('div'); fg.className = 'form-grid'; root.appendChild(fg); cfg.fields.forEach(function (f) { var w = document.createElement('div'); w.className = 'field'; w.innerHTML = '<label for="ck-' + f.id + '">' + NT.esc(f.label) + '</label><input type="text" id="ck-' + f.id + '" autocomplete="off" placeholder="' + NT.esc(f.ph || '') + '" value="' + NT.esc(S.f[f.id] || '') + '">'; fg.appendChild(w); }); }
  var sc = document.createElement('div'); sc.className = 'stats'; sc.setAttribute('aria-live', 'polite'); root.appendChild(sc);
  var pb = document.createElement('div'); pb.className = 'ck-bar'; pb.innerHTML = '<span></span>'; root.appendChild(pb);
  var area = document.createElement('div'); area.className = 'print-area ck-area'; root.appendChild(area);
  var nw = document.createElement('div'); nw.className = 'field'; nw.innerHTML = '<label for="ck-notes">Notes</label><textarea id="ck-notes" style="min-height:70px" placeholder="Anything to follow up"></textarea>'; root.appendChild(nw); $('ck-notes').value = S.n || '';
  var bar = document.createElement('div'); bar.className = 'btn-row'; bar.innerHTML = '<button type="button" class="btn" id="ck-print">Print / Save as PDF</button><button type="button" class="btn ghost" id="ck-copy">Copy as text</button><button type="button" class="btn ghost" id="ck-all">Tick all</button><button type="button" class="btn ghost" id="ck-reset">Reset</button>'; root.appendChild(bar);
  var id = 0, html = '';
  cfg.groups.forEach(function (g, gi) { html += '<h3 class="ck-h">' + NT.esc(g.h) + '</h3><ul class="ck-list">'; g.items.forEach(function (it) { var t = typeof it === 'string' ? it : it[0], tip = typeof it === 'string' ? '' : it[1], k = 'i' + (++id); total++; html += '<li><label><input type="checkbox" data-k="' + k + '"' + (S.c[k] ? ' checked' : '') + '><span><b>' + NT.esc(t) + '</b>' + (tip ? '<small>' + NT.esc(tip) + '</small>' : '') + '</span></label></li>'; }); html += '</ul>'; });
  area.innerHTML = '<div class="dp-head print-only"><div class="dp-biz">' + NT.esc(cfg.title) + '</div><div class="dp-sub" id="ck-sub"></div></div>' + html;
  function done() { return Object.keys(S.c).filter(function (k) { return S.c[k]; }).length; }
  function upd() {
    var d = done(), p = total ? Math.round(d / total * 100) : 0; sc.innerHTML = '<span class="stat main">Done: <strong>' + d + ' of ' + total + '</strong></span><span class="stat">Score: <strong>' + p + '%</strong></span><span class="stat ' + (p >= 80 ? '' : p >= 50 ? 'amb' : 'red') + '">' + NT.esc(p >= 80 ? (cfg.good || 'Looking good') : p >= 50 ? (cfg.mid || 'Getting there') : (cfg.low || 'Needs work')) + '</span>';
    pb.firstChild.style.width = p + '%'; var sub = cfg.fields ? cfg.fields.map(function (f) { return $('ck-' + f.id).value; }).filter(Boolean).join(' · ') : ''; $('ck-sub').textContent = (sub ? sub + ' · ' : '') + d + ' of ' + total + ' done · ' + NT.longDate(NT.today());
    S.f = {}; if (cfg.fields) cfg.fields.forEach(function (f) { S.f[f.id] = $('ck-' + f.id).value; }); S.n = $('ck-notes').value; NT.store.set(KEY, S);
  }
  area.addEventListener('change', function (e) { var k = e.target.getAttribute('data-k'); if (k) { S.c[k] = e.target.checked; upd(); } });
  root.addEventListener('input', NT.debounce(upd, 150));
  $('ck-print').addEventListener('click', function () { upd(); window.print(); });
  $('ck-all').addEventListener('click', function () { area.querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = true; S.c[c.getAttribute('data-k')] = true; }); upd(); });
  $('ck-reset').addEventListener('click', function () { S = { c: {}, f: {}, n: '' }; NT.store.del(KEY); area.querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = false; }); if (cfg.fields) cfg.fields.forEach(function (f) { $('ck-' + f.id).value = ''; }); $('ck-notes').value = ''; upd(); });
  $('ck-copy').addEventListener('click', function () { upd(); var t = cfg.title + '\n' + $('ck-sub').textContent + '\n'; area.querySelectorAll('li').forEach(function (li) { t += '\n' + (li.querySelector('input').checked ? '[x] ' : '[ ] ') + li.querySelector('b').textContent; }); if ($('ck-notes').value) t += '\n\nNotes: ' + $('ck-notes').value; NT.copy(t, $('ck-copy')); });
  upd();
})();
