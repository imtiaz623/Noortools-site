(function () {
  'use strict';
  var $ = NT.$, ids = ['mode', 'plat', 'amt', 'plat-fee', 'wd', 'fx', 'flat', 'rate'], defs = {};
  ids.forEach(function (k) { defs[k] = $('pf-' + k).value; });
  function g(k) { return Math.max(0, parseFloat($('pf-' + k).value) || 0); }
  function m(n) { return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function calc() {
    var gross, net, p = Math.min(80, g('plat-fee')) / 100, w = Math.min(30, g('wd')) / 100, x = Math.min(20, g('fx')) / 100, flat = g('flat'), a = g('amt'), rate = g('rate');
    var k = (1 - p) * (1 - w) * (1 - x), reverse = $('pf-mode').value === 'gross';
    $('pf-amt-l').textContent = reverse ? 'Amount I want to keep' : 'Order amount';
    if (reverse) { gross = (a + flat) / k; net = a; } else { gross = a; net = Math.max(0, a * k - flat); }
    var plat = gross * p, wd = gross * (1 - p) * w + gross * (1 - p) * (1 - w) * x + flat;
    $('pf-o-gross').textContent = m(gross); $('pf-o-plat').textContent = m(plat); $('pf-o-wd').textContent = m(wd); $('pf-o-net').textContent = m(net);
    $('pf-o-pct').textContent = gross ? ((gross - net) / gross * 100).toFixed(1) + '%' : '–';
    $('pf-o-local').textContent = rate ? m(net * rate) : '–';
    if (p >= 0.8 || (k <= 0)) NT.say($('pf-status'), 'warn', 'These fees leave almost nothing. Check the percentages.'); else NT.clear($('pf-status'));
  }
  $('pf-plat').addEventListener('change', function () { if ($('pf-plat').value !== '') $('pf-plat-fee').value = $('pf-plat').value; calc(); });
  $('pf-plat-fee').addEventListener('input', function () {
    var o = Array.prototype.some.call($('pf-plat').options, function (op) { return op.value !== '' && op.value === $('pf-plat-fee').value; });
    if (!o) $('pf-plat').value = '';
  });
  document.querySelector('#pf-title').closest('section').addEventListener('input', NT.debounce(calc, 60));
  document.querySelector('#pf-title').closest('section').addEventListener('change', calc);
  $('pf-reset').addEventListener('click', function () { ids.forEach(function (k) { $('pf-' + k).value = defs[k]; }); calc(); });
  $('pf-copy').addEventListener('click', function () {
    NT.copy('You charge: ' + $('pf-o-gross').textContent + '\nPlatform keeps: ' + $('pf-o-plat').textContent + '\nPayout costs: ' + $('pf-o-wd').textContent + '\nYou keep: ' + $('pf-o-net').textContent + '\nTotal fees: ' + $('pf-o-pct').textContent, $('pf-copy'));
  });
  calc();
})();
