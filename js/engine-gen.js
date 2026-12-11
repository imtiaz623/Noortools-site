/* Idea and text generator: fills your words into proven templates and lets you regenerate. Runs in your browser; nothing is sent anywhere. */
(function () {
  'use strict';
  var $ = NT.$, cfg = NT.cfg(); if (!cfg) return;
  var root = $('eng'), KEY = 'gen.' + cfg.key, saved = NT.store.get(KEY, null) || {}, F = cfg.fields, last = [];
  var form = document.createElement('div'); form.className = 'form-grid'; root.appendChild(form);
  F.forEach(function (f) {
    var w = document.createElement('div'); w.className = 'field'; if (f.wide) w.style.gridColumn = '1/-1';
    var h = '<label for="g-' + f.id + '">' + NT.esc(f.label) + (f.opt ? ' <span class="hint">(optional)</span>' : '') + '</label>';
    if (f.type === 'select') h += '<select id="g-' + f.id + '">' + f.opts.map(function (o) { return '<option>' + NT.esc(o) + '</option>'; }).join('') + '</select>';
    else if (f.type === 'textarea') h += '<textarea id="g-' + f.id + '" style="min-height:' + (f.h || 90) + 'px" placeholder="' + NT.esc(f.ph || '') + '"></textarea>';
    else h += '<input type="text" id="g-' + f.id + '" autocomplete="off" placeholder="' + NT.esc(f.ph || '') + '">';
    w.innerHTML = h; form.appendChild(w);
  });
  var bar = document.createElement('div'); bar.className = 'btn-row';
  bar.innerHTML = '<button type="button" class="btn" id="g-go">' + NT.esc(cfg.button || 'Generate') + '</button><button type="button" class="btn ghost" id="g-copyall">Copy all</button><button type="button" class="btn ghost" id="g-sample">Fill example</button><button type="button" class="btn ghost" id="g-reset">Clear</button>';
  root.appendChild(bar);
  var st = document.createElement('div'); st.id = 'g-status'; st.hidden = true; root.appendChild(st);
  var out = document.createElement('div'); out.className = 'gen-out'; out.setAttribute('aria-live', 'polite'); root.appendChild(out);
  function V() { var v = {}; F.forEach(function (f) { v[f.id] = $('g-' + f.id).value.trim(); }); return v; }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function derived(v) {
    var d = {}; F.forEach(function (f) { var s = v[f.id] || ''; var m = s.match(/^([\s\S]*?[.!?])(\s+[\s\S]*)?$/); d[f.id] = s; d[f.id + '_first'] = m ? m[1].trim() : s; d[f.id + '_rest'] = m && m[2] ? m[2].trim() : ''; d[f.id + '_upper'] = s.toUpperCase(); d[f.id + '_cap'] = cap(s); d[f.id + '_tag'] = s.split(/\s+/).map(function (w) { return cap(w.replace(/[^\p{L}\p{N}]/gu, '')); }).join(''); }); return d;
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function one(t, d) {
    t = t.replace(/\{([^{}|]*\|[^{}]*)\}/g, function (m, g) { return pick(g.split('|')); });
    t = t.replace(/\[\[([\s\S]*?)\]\]/g, function (m, inner) { var ok = true; inner.replace(/\{(\w+)\}/g, function (x, k) { if (!d[k]) ok = false; }); return ok ? inner : ''; });
    return t.replace(/\{(\w+)\}/g, function (m, k) { return d[k] != null ? d[k] : ''; }).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function gen() {
    var v = V(), miss = F.filter(function (f) { return !f.opt && !v[f.id]; }); if (miss.length) { out.innerHTML = ''; return NT.say(st, 'err', 'Please fill in: ' + miss.map(function (f) { return f.label; }).join(', ') + '.'); } NT.clear(st);
    var pool = Array.isArray(cfg.templates) ? cfg.templates : (cfg.templates[v[cfg.pick]] || cfg.templates[Object.keys(cfg.templates)[0]]), d = derived(v), seen = {}, res = [], n = cfg.count || 10, tries = 0;
    d.n = ''; while (res.length < n && tries++ < 300) { var t = pick(pool), s = one(t, d); if (s && !seen[s]) { seen[s] = 1; res.push(s); } if (res.length >= pool.length * 4) break; }
    last = res; draw(); NT.store.set(KEY, v);
  }
  function draw() { out.innerHTML = last.map(function (s, i) { return '<div class="gen-item"><div class="gen-t">' + NT.esc(s) + '</div><button type="button" class="btn small ghost" data-c="' + i + '">Copy</button></div>'; }).join(''); }
  function setAll(v) { F.forEach(function (f) { $('g-' + f.id).value = v && v[f.id] != null ? v[f.id] : (f.opts ? f.opts[0] : ''); }); }
  setAll(saved); if (saved && Object.keys(saved).length && F.every(function (f) { return f.opt || saved[f.id]; })) gen();
  $('g-go').addEventListener('click', gen);
  $('g-copyall').addEventListener('click', function () { if (!last.length) return NT.say(st, 'warn', 'Generate something first.'); NT.copy(last.join('\n\n'), $('g-copyall')); });
  $('g-sample').addEventListener('click', function () { setAll(cfg.sample); gen(); });
  $('g-reset').addEventListener('click', function () { NT.store.del(KEY); setAll(null); last = []; out.innerHTML = ''; NT.clear(st); });
  out.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) NT.copy(last[+b.getAttribute('data-c')], b); });
})();
