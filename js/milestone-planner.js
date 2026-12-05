(function () {
  'use strict';
  var $ = NT.$, rows = $('mp-rows'), tb = document.querySelector('#mp-doc tbody'), plan = [];
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function nd(d) { return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); }
  function addRow(n, d, p) {
    var r = document.createElement('div'); r.className = 'mp-row';
    r.innerHTML = '<input type="text" class="mp-n" placeholder="Milestone name" aria-label="Milestone name"><input type="number" class="mp-d" min="1" step="1" aria-label="Working days" placeholder="Days"><input type="number" class="mp-p" min="0" max="100" aria-label="Payment percent" placeholder="Pay %"><button type="button" class="btn small ghost" aria-label="Remove milestone">✕</button>';
    r.querySelector('.mp-n').value = n || ''; r.querySelector('.mp-d').value = d || ''; r.querySelector('.mp-p').value = p == null ? '' : p;
    r.querySelector('button').addEventListener('click', function () { r.remove(); calc(); }); rows.appendChild(r);
  }
  function calc() {
    var sv = $('mp-start').value; if (!sv) { tb.innerHTML = '<tr><td colspan="6">Choose a start date.</td></tr>'; $('mp-sum').textContent = ''; return; }
    var wk = $('mp-weekend').value ? $('mp-weekend').value.split(',').map(Number) : [], hol = {}; $('mp-hol').value.split(/[,\s]+/).forEach(function (x) { if (/^\d{4}-\d{2}-\d{2}$/.test(x)) hol[x] = 1; });
    function off(d) { return wk.indexOf(d.getDay()) > -1 || hol[iso(d)]; }
    var cur = new Date(sv + 'T00:00:00'), html = '', total = 0, pay = 0, any = false, safety = 0; plan = [];
    while (off(cur) && safety++ < 400) cur.setDate(cur.getDate() + 1);
    [].forEach.call(rows.querySelectorAll('.mp-row'), function (r, i) {
      var days = parseInt(r.querySelector('.mp-d').value, 10), name = r.querySelector('.mp-n').value.trim() || 'Milestone ' + (i + 1), p = parseFloat(r.querySelector('.mp-p').value) || 0; if (!(days > 0)) return;
      any = true; var s = new Date(cur), e = new Date(cur), left = days - 1; safety = 0;
      while (left > 0 && safety++ < 4000) { e.setDate(e.getDate() + 1); if (!off(e)) left--; }
      plan.push({ n: name, d: days, s: nd(s), e: nd(e), p: p }); total += days; pay += p;
      html += '<tr><td>' + (plan.length) + '</td><td>' + NT.esc(name) + '</td><td class="num">' + days + '</td><td>' + nd(s) + '</td><td>' + nd(e) + '</td><td class="num">' + (p ? p + '%' : '–') + '</td></tr>';
      cur = new Date(e); safety = 0; do { cur.setDate(cur.getDate() + 1); } while (off(cur) && safety++ < 400);
    });
    tb.innerHTML = any ? html : '<tr><td colspan="6">Add a milestone with a number of days.</td></tr>';
    $('mp-sum').textContent = any ? 'Total: ' + total + ' working days. Final delivery: ' + plan[plan.length - 1].e + '.' + (pay && pay !== 100 ? ' Payments add up to ' + pay + '%, not 100%.' : '') : '';
  }
  function reset() { rows.innerHTML = ''; $('mp-name').value = ''; $('mp-hol').value = ''; var t = new Date(); t.setDate(t.getDate() + ((8 - t.getDay()) % 7 || 7)); $('mp-start').value = iso(t); $('mp-weekend').value = '0,6';
    addRow('Discovery and sitemap', 3, 20); addRow('Design mock-ups', 5, 30); addRow('Build and content', 8, 30); addRow('Testing and fixes', 3, 10); addRow('Launch and handover', 1, 10); calc(); }
  $('mp-add').addEventListener('click', function () { addRow(); }); $('mp-title').closest('section').addEventListener('input', NT.debounce(calc, 60)); $('mp-weekend').addEventListener('change', calc);
  $('mp-copy').addEventListener('click', function () { NT.copy('Project schedule' + ($('mp-name').value ? ': ' + $('mp-name').value : '') + '\n' + plan.map(function (x, i) { return (i + 1) + '. ' + x.n + ' – ' + x.d + ' days, ' + x.s + ' to ' + x.e + (x.p ? ' (' + x.p + '% payment)' : ''); }).join('\n') + '\n' + $('mp-sum').textContent, $('mp-copy')); });
  $('mp-print').addEventListener('click', function () { window.print(); }); $('mp-reset').addEventListener('click', reset); reset();
})();
