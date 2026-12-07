(function () {
  'use strict';
  var $ = NT.$, STOP = 'a an the and or but if of to in on at by for with from as is are was were be been being it its this that these those i you he she we they my your our their his her them me us not no so than then too very can will just do does did have has had into about over also more most such'.split(' ');
  var SAMPLE = 'An invoice generator helps small businesses create clean invoices quickly. A good invoice shows the client details, each item, the tax and the total. When you use an invoice generator, you can save the invoice as a PDF and send it by email or WhatsApp. Clear invoices help clients pay on time.';
  function words(t) { return (t.toLowerCase().match(/[\p{L}\p{N}'’-]+/gu) || []).map(function (w) { return w.replace(/^['’-]+|['’-]+$/g, ''); }).filter(Boolean); }
  function top(map, n) { return Object.keys(map).map(function (k) { return [k, map[k]]; }).sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); }).slice(0, n); }
  function list(a, total) { return a.length ? '<ol class="kd-list">' + a.map(function (x) { return '<li><span>' + NT.esc(x[0]) + '</span><b>' + x[1] + ' · ' + (total ? (x[1] / total * 100).toFixed(1) : 0) + '%</b></li>'; }).join('') + '</ol>' : '<p class="hint">Nothing to show yet.</p>'; }
  function run() {
    var t = $('kd-text').value, w = words(t), n = w.length, skip = $('kd-stop').checked, one = {}, two = {};
    w.forEach(function (x, i) { if (!(skip && (STOP.indexOf(x) > -1 || x.length < 2))) one[x] = (one[x] || 0) + 1; if (i < n - 1) { var y = w[i + 1]; if (!(skip && (STOP.indexOf(x) > -1 || STOP.indexOf(y) > -1))) { var p = x + ' ' + y; two[p] = (two[p] || 0) + 1; } } });
    $('kd-w').textContent = n.toLocaleString('en-US'); $('kd-r').textContent = n ? Math.max(1, Math.round(n / 220)) + ' min' : '–';
    var k = $('kd-key').value.trim().toLowerCase(), msg = $('kd-msg');
    if (k && n) {
      var kw = words(k), c = 0; if (kw.length) for (var i = 0; i <= n - kw.length; i++) { var ok = true; for (var j = 0; j < kw.length; j++) if (w[i + j] !== kw[j]) { ok = false; break; } if (ok) c++; }
      var d = c * kw.length / n * 100; $('kd-k').textContent = c; $('kd-d').textContent = d.toFixed(2) + '%';
      msg.hidden = false; msg.textContent = d > 3 ? 'This keyword makes up more than 3% of your words. Readers and search engines may see this as over-use. Try synonyms and rephrase some sentences.' : c === 0 ? 'The keyword does not appear in the text yet.' : 'The keyword use looks natural. Read the text aloud to be sure.';
    } else { $('kd-k').textContent = '–'; $('kd-d').textContent = '–'; msg.hidden = true; }
    $('kd-one').innerHTML = list(top(one, 10), n); $('kd-two').innerHTML = list(top(two, 10).filter(function (x) { return x[1] > 1; }), n);
  }
  document.getElementById('kd-text').closest('section').addEventListener('input', NT.debounce(run, 150)); document.getElementById('kd-stop').addEventListener('change', run);
  $('kd-sample').addEventListener('click', function () { $('kd-text').value = SAMPLE; $('kd-key').value = 'invoice generator'; run(); });
  $('kd-clear').addEventListener('click', function () { $('kd-text').value = ''; $('kd-key').value = ''; run(); });
  run();
})();
