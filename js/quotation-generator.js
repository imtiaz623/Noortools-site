(function () {
  'use strict';
  var $ = NT.$, items = $('q-items'), doc = $('q-doc'), st = $('q-status');
  var today = new Date();
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function money(n) { return (Math.round((n + Number.EPSILON) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function niceDate(s) { if (!s) return ''; var d = new Date(s + 'T00:00:00'); return isNaN(d) ? s : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function addRow(d, q, p) {
    var r = document.createElement('div'); r.className = 'ss-row q-row';
    r.innerHTML = '<input type="text" class="q-d" placeholder="Description" aria-label="Item description"><input type="number" class="q-q" min="0" step="any" value="1" aria-label="Quantity" style="max-width:90px"><input type="number" class="q-p" min="0" step="any" placeholder="Price" aria-label="Unit price"><button type="button" class="btn small ghost" aria-label="Remove item">✕</button>';
    r.querySelector('.q-d').value = d || ''; r.querySelector('.q-q').value = q == null ? 1 : q; r.querySelector('.q-p').value = p == null ? '' : p;
    r.querySelector('button').addEventListener('click', function () { r.remove(); if (!items.children.length) addRow(); render(); });
    items.appendChild(r);
  }
  function data() {
    var rows = [].map.call(items.querySelectorAll('.q-row'), function (r) {
      var q = parseFloat(r.querySelector('.q-q').value) || 0, p = parseFloat(r.querySelector('.q-p').value) || 0;
      return { d: r.querySelector('.q-d').value.trim(), q: q, p: p, t: q * p };
    }).filter(function (r) { return r.d || r.t; });
    var sub = rows.reduce(function (a, r) { return a + r.t; }, 0);
    var dp = Math.min(100, Math.max(0, parseFloat($('q-disc').value) || 0)), tp = Math.max(0, parseFloat($('q-tax').value) || 0);
    var disc = sub * dp / 100, taxable = sub - disc, tax = taxable * tp / 100;
    return { rows: rows, sub: sub, dp: dp, tp: tp, disc: disc, tax: tax, total: taxable + tax };
  }
  function render() {
    var d = data(), c = NT.esc($('q-cur').value.trim() || ''), valid = parseInt($('q-valid').value, 10) || 0;
    var until = ''; if ($('q-date').value && valid) { var dt = new Date($('q-date').value + 'T00:00:00'); dt.setDate(dt.getDate() + valid); until = niceDate(iso(dt)); }
    var h = '<h4 class="doc-title">QUOTATION</h4><div class="doc-meta"><div><strong>' + (NT.esc($('q-from').value) || 'Your name or business') + '</strong></div><div>No. ' + NT.esc($('q-ref').value) + '<br>Date: ' + niceDate($('q-date').value) + (until ? '<br>Valid until: ' + until : '') + '</div></div>';
    h += '<p class="doc-to"><span>Prepared for</span><br><strong>' + (NT.esc($('q-client').value) || 'Client name') + '</strong></p>';
    h += '<div class="table-wrap"><table class="data"><thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Amount</th></tr></thead><tbody>';
    if (!d.rows.length) h += '<tr><td colspan="4">Add an item to see it here.</td></tr>';
    d.rows.forEach(function (r) { h += '<tr><td>' + NT.esc(r.d) + '</td><td class="num">' + r.q + '</td><td class="num">' + c + ' ' + money(r.p) + '</td><td class="num">' + c + ' ' + money(r.t) + '</td></tr>'; });
    h += '<tr><td colspan="3" class="num">Subtotal</td><td class="num">' + c + ' ' + money(d.sub) + '</td></tr>';
    if (d.dp) h += '<tr><td colspan="3" class="num">Discount (' + d.dp + '%)</td><td class="num">− ' + c + ' ' + money(d.disc) + '</td></tr>';
    if (d.tp) h += '<tr><td colspan="3" class="num">Tax (' + d.tp + '%)</td><td class="num">' + c + ' ' + money(d.tax) + '</td></tr>';
    h += '<tr class="total"><td colspan="3" class="num">Total</td><td class="num">' + c + ' ' + money(d.total) + '</td></tr></tbody></table></div>';
    if ($('q-notes').value.trim()) h += '<p class="doc-notes"><strong>Notes</strong><br>' + NT.esc($('q-notes').value).replace(/\n/g, '<br>') + '</p>';
    doc.innerHTML = h;
  }
  function reset() {
    items.innerHTML = ''; addRow('Logo design (3 concepts, 2 revisions)', 1, 15000); addRow('Menu card layout', 2, 4000);
    $('q-from').value = ''; $('q-client').value = ''; $('q-disc').value = 0; $('q-tax').value = 0; $('q-notes').value = '';
    $('q-date').value = iso(today); $('q-valid').value = 14; $('q-ref').value = 'QT-' + iso(today).replace(/-/g, '') + '-001'; render();
  }
  function asText() {
    var d = data(), c = $('q-cur').value.trim(), l = ['QUOTATION ' + $('q-ref').value, 'From: ' + $('q-from').value, 'For: ' + $('q-client').value, 'Date: ' + niceDate($('q-date').value), ''];
    d.rows.forEach(function (r) { l.push(r.d + ' – ' + r.q + ' × ' + c + ' ' + money(r.p) + ' = ' + c + ' ' + money(r.t)); });
    l.push('', 'Subtotal: ' + c + ' ' + money(d.sub)); if (d.dp) l.push('Discount (' + d.dp + '%): -' + c + ' ' + money(d.disc)); if (d.tp) l.push('Tax (' + d.tp + '%): ' + c + ' ' + money(d.tax));
    l.push('TOTAL: ' + c + ' ' + money(d.total)); if ($('q-notes').value.trim()) l.push('', $('q-notes').value.trim()); return l.join('\n');
  }
  $('q-add').addEventListener('click', function () { addRow(); });
  $('q-print').addEventListener('click', function () { render(); window.print(); });
  $('q-copy').addEventListener('click', function () { NT.copy(asText(), $('q-copy')); });
  $('q-reset').addEventListener('click', reset);
  document.getElementById('q-title').closest('section').addEventListener('input', NT.debounce(render, 80));
  reset();
})();
