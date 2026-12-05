(function () {
  'use strict';
  var $ = NT.$, doc = $('r-doc'), today = new Date();
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function nd(s) { if (!s) return ''; var d = new Date(s + 'T00:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function m(v) { return (Math.round(v * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  var ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function below1000(n) { var s = ''; if (n >= 100) { s += ones[Math.floor(n / 100)] + ' hundred'; n %= 100; if (n) s += ' '; } if (n >= 20) { s += tens[Math.floor(n / 10)] + (n % 10 ? '-' + ones[n % 10] : ''); } else if (n) s += ones[n]; return s; }
  function words(n) {
    n = Math.floor(n); if (!n) return 'zero';
    var parts = [], units = [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];
    units.forEach(function (u) { if (n >= u[0]) { parts.push(below1000(Math.floor(n / u[0])) + ' ' + u[1]); n %= u[0]; } });
    if (n) parts.push(below1000(n)); return parts.join(' ');
  }
  function data() {
    var g = function (id) { return Math.max(0, parseFloat($(id).value) || 0); };
    var total = g('r-total'), prev = g('r-prev'), now = g('r-now'), bal = Math.round((total - prev - now) * 100) / 100;
    return { total: total, prev: prev, now: now, bal: bal, cur: $('r-cur').value.trim() };
  }
  function render() {
    var d = data(), e = NT.esc, c = e(d.cur);
    var status = d.bal <= 0 ? (d.bal < 0 ? 'Overpaid – please check' : 'Paid in full') : 'Balance due';
    var h = '<h4 class="doc-title">PAYMENT RECEIPT</h4><div class="doc-meta"><div><strong>' + (e($('r-from').value) || 'Received by') + '</strong></div><div>No. ' + e($('r-no').value) + '<br>Date: ' + nd($('r-date').value) + '</div></div>';
    h += '<p class="doc-to"><span>Received from</span><br><strong>' + (e($('r-payer').value) || 'Payer name') + '</strong></p>';
    h += '<p>Payment for: <strong>' + (e($('r-for').value) || '—') + '</strong></p>';
    h += '<div class="table-wrap"><table class="data"><tbody><tr><td>Total agreed amount</td><td class="num">' + c + ' ' + m(d.total) + '</td></tr><tr><td>Paid earlier</td><td class="num">' + c + ' ' + m(d.prev) + '</td></tr><tr class="total"><td>Received now (' + e($('r-method').value) + ')</td><td class="num">' + c + ' ' + m(d.now) + '</td></tr><tr><td>' + status + '</td><td class="num">' + c + ' ' + m(Math.abs(d.bal)) + '</td></tr></tbody></table></div>';
    h += '<p class="doc-notes">Amount received in words: <strong>' + e(d.cur) + ' ' + words(d.now) + ' only</strong>.' + ($('r-ref').value.trim() ? '<br>Reference: ' + e($('r-ref').value) : '') + (d.bal > 0 && $('r-due').value ? '<br>Balance due by: ' + nd($('r-due').value) : '') + '</p>';
    doc.innerHTML = h;
  }
  function reset() { ['r-from', 'r-payer', 'r-for', 'r-ref', 'r-due'].forEach(function (i) { $(i).value = ''; }); $('r-total').value = 60000; $('r-prev').value = 0; $('r-now').value = 30000; $('r-date').value = iso(today); $('r-no').value = 'RC-' + iso(today).replace(/-/g, '') + '-001'; render(); }
  $('r-title').closest('section').addEventListener('input', NT.debounce(render, 80));
  $('r-method').addEventListener('change', render);
  $('r-print').addEventListener('click', function () { render(); window.print(); });
  $('r-reset').addEventListener('click', reset);
  $('r-copy').addEventListener('click', function () {
    var d = data(); NT.copy('PAYMENT RECEIPT ' + $('r-no').value + '\nFrom: ' + $('r-payer').value + '\nTo: ' + $('r-from').value + '\nFor: ' + $('r-for').value + '\nReceived now: ' + d.cur + ' ' + m(d.now) + ' (' + $('r-method').value + ')\nBalance: ' + d.cur + ' ' + m(d.bal), $('r-copy'));
  });
  reset();
})();
