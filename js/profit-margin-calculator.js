(function () {
  'use strict';
  var $ = NT.$;
  function n(id) { var v = parseFloat($(id).value); return isFinite(v) ? v : 0; }
  function m(v) { return (Math.round(v * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function calc() {
    var mode = $('pm-mode').value, cost = Math.max(0, n('pm-cost')), qty = Math.max(1, n('pm-qty')), price;
    $('pm-price-wrap').hidden = mode !== 'price'; $('pm-target-wrap').hidden = mode !== 'target';
    if (mode === 'price') price = Math.max(0, n('pm-price'));
    else { var t = Math.min(99.9, Math.max(0, n('pm-target'))); price = cost / (1 - t / 100); $('pm-price').value = Math.round(price * 100) / 100; }
    var set = function (k, v) { $('pm-o-' + k).textContent = v; };
    if (!price || !cost && mode === 'price' && !price) { ['price', 'profit', 'margin', 'markup', 'total'].forEach(function (k) { set(k, '–'); }); return; }
    var profit = price - cost;
    set('price', m(price)); set('profit', m(profit)); set('margin', (profit / price * 100).toFixed(1) + '%'); set('markup', cost ? (profit / cost * 100).toFixed(1) + '%' : '–'); set('total', m(profit * qty));
    var d = Math.min(100, Math.max(0, n('pm-disc'))), box = $('pm-disc-box');
    if (d > 0) {
      var np = price * (1 - d / 100), npf = np - cost, cut = profit > 0 ? (1 - npf / profit) * 100 : 0;
      box.textContent = 'With a ' + d + '% discount the price becomes ' + m(np) + ', profit per unit ' + m(npf) + ' and margin ' + (np ? (npf / np * 100).toFixed(1) : '0') + '%. ' + (npf < 0 ? 'You would sell at a loss.' : 'The discount removes ' + cut.toFixed(0) + '% of your profit.');
      box.className = 'msg ' + (npf < 0 ? 'err' : 'info'); box.hidden = false;
    } else box.hidden = true;
  }
  $('pm-title').closest('section').addEventListener('input', NT.debounce(calc, 60));
  $('pm-mode').addEventListener('change', calc);
  $('pm-reset').addEventListener('click', function () { $('pm-mode').value = 'price'; $('pm-cost').value = 800; $('pm-price').value = 1200; $('pm-target').value = 30; $('pm-disc').value = 10; $('pm-qty').value = 1; calc(); });
  $('pm-copy').addEventListener('click', function () { NT.copy('Price: ' + $('pm-o-price').textContent + '\nProfit per unit: ' + $('pm-o-profit').textContent + '\nMargin: ' + $('pm-o-margin').textContent + '\nMarkup: ' + $('pm-o-markup').textContent, $('pm-copy')); });
  calc();
})();
