(function () {
  'use strict';
  var $ = NT.$, rev = $('cb-rev');
  function addRow(t, s) {
    var r = document.createElement('div'); r.className = 'rev-row';
    r.innerHTML = '<b class="rev-n"></b><input type="text" class="rev-t" placeholder="e.g. Make the logo larger on the cover" aria-label="Revision note"><select class="rev-s" aria-label="Status"><option>Open</option><option>Done</option><option>Declined</option><option>Quote separately</option></select><button type="button" class="btn small ghost" aria-label="Remove note">✕</button>';
    r.querySelector('.rev-t').value = t || ''; if (s) r.querySelector('.rev-s').value = s; r.querySelector('button').addEventListener('click', function () { r.remove(); num(); render(); }); rev.appendChild(r); num();
  }
  function num() { [].forEach.call(rev.querySelectorAll('.rev-row'), function (r, i) { r.querySelector('.rev-n').textContent = (i + 1) + '.'; }); }
  function revs() { return [].map.call(rev.querySelectorAll('.rev-row'), function (r) { return { t: r.querySelector('.rev-t').value.trim(), s: r.querySelector('.rev-s').value }; }).filter(function (x) { return x.t; }); }
  function nd(v) { if (!v) return ''; var d = new Date(v + 'T00:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  var F = [['Goal', 'cb-goal'], ['Audience', 'cb-aud'], ['Style and tone', 'cb-style'], ['Must include / must avoid', 'cb-must']];
  function render() {
    var h = '<h4 class="doc-title">CLIENT BRIEF</h4><p><strong>' + (NT.esc($('cb-project').value) || 'Project name') + '</strong>' + ($('cb-client').value ? '<br>Client: ' + NT.esc($('cb-client').value) : '') + ($('cb-deadline').value ? '<br>Deadline: ' + nd($('cb-deadline').value) : '') + ($('cb-budget').value ? '<br>Budget: ' + NT.esc($('cb-budget').value) : '') + '</p>';
    F.forEach(function (f) { var v = $(f[1]).value.trim(); if (v) h += '<h5>' + f[0] + '</h5><p>' + NT.esc(v).replace(/\n/g, '<br>') + '</p>'; });
    var r = revs(); if (r.length) h += '<h5>Revision notes</h5><ol>' + r.map(function (x) { return '<li>' + NT.esc(x.t) + ' <em>(' + x.s + ')</em></li>'; }).join('') + '</ol>'; $('cb-doc').innerHTML = h;
  }
  function text() { var l = ['CLIENT BRIEF – ' + ($('cb-project').value || 'Project')]; if ($('cb-client').value) l.push('Client: ' + $('cb-client').value); if ($('cb-deadline').value) l.push('Deadline: ' + nd($('cb-deadline').value)); if ($('cb-budget').value) l.push('Budget: ' + $('cb-budget').value);
    F.forEach(function (f) { var v = $(f[1]).value.trim(); if (v) l.push('', f[0].toUpperCase(), v); }); var r = revs(); if (r.length) { l.push('', 'REVISION NOTES'); r.forEach(function (x, i) { l.push((i + 1) + '. ' + x.t + ' [' + x.s + ']'); }); } return l.join('\n'); }
  $('cb-add').addEventListener('click', function () { addRow(); }); $('cb-title').closest('section').addEventListener('input', NT.debounce(render, 60)); $('cb-title').closest('section').addEventListener('change', render);
  $('cb-copy').addEventListener('click', function () { NT.copy(text(), $('cb-copy')); }); $('cb-print').addEventListener('click', function () { render(); window.print(); });
  $('cb-reset').addEventListener('click', function () { ['cb-project', 'cb-client', 'cb-deadline', 'cb-budget', 'cb-goal', 'cb-aud', 'cb-style', 'cb-must'].forEach(function (i) { $(i).value = ''; }); rev.innerHTML = ''; addRow(); render(); });
  addRow(); render();
})();
