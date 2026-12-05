(function () {
  'use strict';
  var $ = NT.$, ids = ['income', 'costs', 'tax', 'hours', 'weeks', 'proj', 'buf', 'cur'], defs = {};
  ids.forEach(function (k) { defs[k] = $('h-' + k).value; });
  function f(n) { return $('h-cur').value.trim() + ' ' + Math.round(n).toLocaleString('en-US'); }
  function calc() {
    var g = function (k) { return Math.max(0, parseFloat($('h-' + k).value) || 0); };
    var tax = Math.min(g('tax'), 80) / 100, hrs = g('hours'), wk = Math.min(52, g('weeks'));
    var rev = (g('income') + g('costs')) / (1 - tax), mh = hrs * (52 - wk) / 12;
    var out = ['hour', 'day', 'proj', 'mh', 'rev'];
    if (!mh || !hrs) { out.forEach(function (k) { $('h-o-' + k).textContent = '–'; }); NT.say($('h-status'), 'warn', 'Enter at least one billable hour per week.'); return null; }
    NT.clear($('h-status'));
    var rate = rev / mh;
    $('h-o-hour').textContent = f(rate); $('h-o-day').textContent = f(rate * 8); $('h-o-proj').textContent = f(rate * g('proj') * (1 + g('buf') / 100));
    $('h-o-mh').textContent = mh.toFixed(1); $('h-o-rev').textContent = f(rev);
    return rate;
  }
  $('h-title').closest('section').addEventListener('input', NT.debounce(calc, 60));
  $('h-reset').addEventListener('click', function () { ids.forEach(function (k) { $('h-' + k).value = defs[k]; }); calc(); });
  $('h-copy').addEventListener('click', function () {
    var r = calc(); if (r == null) return;
    NT.copy('Hourly rate: ' + $('h-o-hour').textContent + '\nDaily rate (8 h): ' + $('h-o-day').textContent + '\nProject price: ' + $('h-o-proj').textContent + '\nRevenue needed per month: ' + $('h-o-rev').textContent, $('h-copy'));
  });
  calc();
})();
