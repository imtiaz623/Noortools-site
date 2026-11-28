/* Zakat & Sadaqah eligibility calculator. All maths runs locally in the browser. */
(function () {
  'use strict';
  var GOLD_NISAB_G = 87.48;    // 7.5 tola of gold
  var SILVER_NISAB_G = 612.36; // 52.5 tola of silver
  var RATE = 0.025;            // 2.5 %

  var form = document.getElementById('zakat-form');
  var out = document.getElementById('zakat-result');
  var errBox = document.getElementById('zakat-error');
  var calculated = false;

  function val(id) { return Math.max(0, NT.num(document.getElementById(id))); }

  function compute(e) {
    if (e) e.preventDefault();
    NT.clear(errBox);
    var cur = (document.getElementById('z-cur').value || '').trim() || 'Currency';
    var std = form.querySelector('input[name="z-std"]:checked').value;

    var cash = val('z-cash'), biz = val('z-biz'), inv = val('z-inv'), liab = val('z-liab');
    var goldG = val('z-goldg'), goldR = val('z-goldr'), silG = val('z-silg'), silR = val('z-silr');

    // Validate that rates exist when they are needed.
    if (goldG > 0 && goldR <= 0) return fail('You entered a gold weight – please also enter the current gold rate per gram.');
    if (silG > 0 && silR <= 0) return fail('You entered a silver weight – please also enter the current silver rate per gram.');
    if (std === 'gold' && goldR <= 0) return fail('The gold Nisab standard needs the current gold price per gram. Please enter it, or switch to the silver standard.');
    if (std === 'silver' && silR <= 0) return fail('The silver Nisab standard needs the current silver price per gram. Please enter it, or switch to the gold standard.');

    var goldVal = goldG * goldR, silVal = silG * silR;
    var assets = cash + goldVal + silVal + biz + inv;
    var net = assets - liab;
    var nisabG = std === 'gold' ? GOLD_NISAB_G : SILVER_NISAB_G;
    var nisabVal = nisabG * (std === 'gold' ? goldR : silR);
    var due = net >= nisabVal && net > 0;
    var zakat = due ? net * RATE : 0;
    var f = function (n) { return NT.esc(cur) + ' ' + NT.fmt(n); };

    var rows = [
      ['Cash in hand and bank', cash],
      ['Gold (' + NT.fmt(goldG, 2) + ' g × rate)', goldVal],
      ['Silver (' + NT.fmt(silG, 2) + ' g × rate)', silVal],
      ['Business goods / stock', biz],
      ['Investments & money owed to you', inv]
    ];
    var html = '<div class="verdict ' + (due ? 'yes' : 'no') + '" role="status">';
    if (due) {
      html += 'Zakat is <strong>obligatory (Farz / Wajib)</strong> on you, provided this wealth has been held for one full lunar year (Hawl).' +
        '<div class="big-number">' + f(zakat) + '</div><span>Payable Zakat (2.5% of net wealth)</span>';
    } else {
      html += 'Zakat is <strong>not obligatory</strong> on you at this time, because your net wealth is below the Nisab threshold.' +
        '<div style="margin-top:6px;font-weight:500">Shortfall to Nisab: ' + f(Math.max(0, nisabVal - net)) + '. Voluntary Sadaqah is still always encouraged.</div>';
    }
    html += '</div><div class="table-wrap" style="margin-top:16px"><table class="data"><caption class="sr-only">Zakat calculation breakdown</caption><thead><tr><th>Item</th><th class="num">Amount</th></tr></thead><tbody>';
    rows.forEach(function (r) { html += '<tr><td>' + NT.esc(r[0]) + '</td><td class="num">' + f(r[1]) + '</td></tr>'; });
    html += '<tr><td><strong>Total zakatable assets</strong></td><td class="num"><strong>' + f(assets) + '</strong></td></tr>' +
      '<tr><td>Less: liabilities and debts due now</td><td class="num">− ' + f(liab) + '</td></tr>' +
      '<tr class="total"><td>Total net wealth</td><td class="num">' + f(net) + '</td></tr>' +
      '<tr><td>Nisab (' + (std === 'gold' ? 'gold: ' + NT.fmt(GOLD_NISAB_G) + ' g' : 'silver: ' + NT.fmt(SILVER_NISAB_G) + ' g') + ')</td><td class="num">' + f(nisabVal) + '</td></tr>' +
      '<tr><td>Net wealth compared with Nisab</td><td class="num">' + (net >= nisabVal ? 'At or above Nisab' : 'Below Nisab') + '</td></tr>' +
      '<tr class="total"><td>Zakat payable (2.5%)</td><td class="num">' + f(zakat) + '</td></tr>' +
      '</tbody></table></div>';
    html += '<p class="hint" style="margin-top:12px">This is an estimate for education. Rulings can differ by school of thought and personal circumstance – please confirm with a qualified Mufti or Alim.</p>';
    out.innerHTML = html;
    out.hidden = false;
    calculated = true;
    if (e) out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function fail(text) {
    out.hidden = true; out.innerHTML = '';
    NT.say(errBox, 'err', text);
  }

  form.addEventListener('submit', compute);
  form.addEventListener('input', function () { if (calculated) compute(); });
  form.addEventListener('reset', function () {
    calculated = false; out.hidden = true; out.innerHTML = ''; NT.clear(errBox);
  });
})();
