/* Zakat & Sadaqah eligibility calculator with live gold/silver rates.
   Calculation runs locally. The page only requests public price data; it never sends your figures. */
(function () {
  'use strict';
  var GOLD_NISAB_G = 87.48, SILVER_NISAB_G = 612.36, TOLA = 11.664, OZ = 31.1034768, RATE = 0.025;
  var CACHE_KEY = 'noortools.rates.v1';
  var $ = function (id) { return document.getElementById(id); };

  var form = $('zakat-form'), out = $('zakat-result'), errBox = $('zakat-error'), statusEl = $('z-rate-status');
  var curEl = $('z-cur'), unitEl = $('z-unit'), purityEl = $('z-purity');
  var goldR = $('z-goldr'), silR = $('z-silr'), goldG = $('z-goldg'), silG = $('z-silg');
  var calculated = false, prevUnit = 'g';
  var data = null; // { goldUsdOz, silverUsdOz, fx: {PKR: 280...}, ts }

  var HM = ['Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani", 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qi'dah", 'Dhu al-Hijjah'];
  // ---------- Today ----------
  function renderDates() {
    var n = new Date(), ms = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
    $('z-date-g').textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(ms));
    var h = '';
    try {
      var o = {};
      new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' })
        .formatToParts(new Date(ms + 43200000)).forEach(function (p) { o[p.type] = p.value; });
      h = o.day + ' ' + HM[parseInt(o.month, 10) - 1] + ' ' + (o.year || o.relatedYear) + ' AH';
    } catch (e) { h = ''; }
    $('z-date-h').textContent = h || 'See the Hijri converter';
  }
  renderDates();

  // ---------- Units ----------
  function unitFactor() { return unitEl.value === 'tola' ? TOLA : 1; }
  function setUnitLabels() {
    var t = unitEl.value === 'tola' ? 'tola' : (unitEl.value === 'g' ? 'gram' : 'gram');
    document.querySelectorAll('.z-unit-label').forEach(function (e) { e.textContent = unitEl.value === 'tola' ? 'tola' : 'gram'; });
    document.querySelectorAll('.z-unit-label-s').forEach(function (e) { e.textContent = t; });
  }
  function round(n, d) { var f = Math.pow(10, d); return Math.round(n * f) / f; }
  function convertField(el, factor, dec) {
    if (el.value === '') return;
    var v = parseFloat(el.value); if (isFinite(v)) el.value = round(v * factor, dec);
  }

  // ---------- Live rates ----------
  function timeoutFetch(url, ms) {
    var ctl = 'AbortController' in window ? new AbortController() : null, t;
    var p = fetch(url, ctl ? { signal: ctl.signal, cache: 'no-store' } : { cache: 'no-store' });
    var timer = new Promise(function (_, rej) { t = setTimeout(function () { if (ctl) ctl.abort(); rej(new Error('timeout')); }, ms); });
    return Promise.race([p, timer]).then(function (r) { clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function metal(sym) {
    return timeoutFetch('https://api.gold-api.com/price/' + sym, 8000).then(function (j) {
      var p = parseFloat(j && j.price); if (!(p > 0)) throw new Error('bad price'); return p;
    });
  }
  function fx() {
    return timeoutFetch('https://open.er-api.com/v6/latest/USD', 8000).then(function (j) {
      if (!j || j.result !== 'success' || !j.rates) throw new Error('bad fx'); return j.rates;
    });
  }
  function readCache() {
    try { var c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); return c && c.goldUsdOz && c.silverUsdOz && c.fx ? c : null; } catch (e) { return null; }
  }
  function writeCache(d) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(d)); } catch (e) { /* ignore */ } }

  function say(kind, text) { statusEl.className = 'rate-status ' + kind; statusEl.textContent = text; }
  function fmtTime(ts) {
    var d = new Date(ts);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }

  /** Fill the rate inputs from `data` for the chosen currency and unit. Returns true when filled. */
  function fillRates(force) {
    if (!data) return false;
    var cur = curEl.value, r = cur === 'USD' ? 1 : data.fx[cur];
    if (!(r > 0)) return false;
    var f = unitFactor();
    if (force || goldR.dataset.manual !== '1') { goldR.value = round(data.goldUsdOz / OZ * r * f, 2); goldR.dataset.manual = ''; }
    if (force || silR.dataset.manual !== '1') { silR.value = round(data.silverUsdOz / OZ * r * f, 2); silR.dataset.manual = ''; }
    return true;
  }
  function loadRates(showBusy) {
    if (showBusy) say('', 'Loading today\'s gold and silver rates…');
    return Promise.all([metal('XAU').catch(function () { return null; }), metal('XAG').catch(function () { return null; }), fx().catch(function () { return null; })])
      .then(function (res) {
        var cache = readCache();
        var fresh = res[0] && res[1] && res[2];
        if (fresh) {
          data = { goldUsdOz: res[0], silverUsdOz: res[1], fx: res[2], ts: Date.now() };
          writeCache(data);
        } else if (cache) {
          // Merge anything we did get with the last saved values.
          data = { goldUsdOz: res[0] || cache.goldUsdOz, silverUsdOz: res[1] || cache.silverUsdOz, fx: res[2] || cache.fx, ts: cache.ts };
        } else data = null;

        if (data && fillRates(!!showBusy)) {
          if (fresh) say('ok', '✔ Live rates loaded ' + fmtTime(data.ts) + ' (international spot price in ' + curEl.value + '). Edit the rates if your local market price is different.');
          else say('warn', 'Live rates could not be fully loaded, so the last saved rates from ' + fmtTime(data.ts) + ' are shown. Please check them and edit if needed.');
        } else if (data) {
          say('warn', 'No exchange rate is available for ' + curEl.value + ' right now. Please enter the gold and silver rates manually.');
        } else {
          say('warn', 'Live rates are unavailable at the moment (no connection or the price service is down). Please enter today\'s gold and silver rates manually – the calculator works the same.');
        }
        if (calculated) compute();
      });
  }

  // ---------- Calculation ----------
  function val(id) { return Math.max(0, NT.num($(id))); }
  function fail(text) { out.hidden = true; out.innerHTML = ''; NT.say(errBox, 'err', text); }

  function compute(e) {
    if (e) e.preventDefault();
    NT.clear(errBox);
    var cur = curEl.value, std = form.querySelector('input[name="z-std"]:checked').value, f = unitFactor();
    var purity = parseInt(purityEl.value, 10) / 24;

    var cash = val('z-cash'), biz = val('z-biz'), inv = val('z-inv'), liab = val('z-liab'), paid = val('z-paid');
    var goldGrams = val('z-goldg') * f * purity, silGrams = val('z-silg') * f;
    var goldPerG = val('z-goldr') / f, silPerG = val('z-silr') / f;

    if (goldGrams > 0 && goldPerG <= 0) return fail('You entered a gold weight – please also enter the current gold rate.');
    if (silGrams > 0 && silPerG <= 0) return fail('You entered a silver weight – please also enter the current silver rate.');
    if (std === 'gold' && goldPerG <= 0) return fail('The gold Nisab standard needs the current gold rate. Enter it, or switch to the silver standard.');
    if (std === 'silver' && silPerG <= 0) return fail('The silver Nisab standard needs the current silver rate. Enter it, or switch to the gold standard.');

    var goldVal = goldGrams * goldPerG, silVal = silGrams * silPerG;
    var assets = cash + goldVal + silVal + biz + inv, net = assets - liab;
    var nisabG = std === 'gold' ? GOLD_NISAB_G : SILVER_NISAB_G;
    var nisabVal = nisabG * (std === 'gold' ? goldPerG : silPerG);
    var due = net >= nisabVal && net > 0, zakat = due ? net * RATE : 0, remaining = Math.max(0, zakat - paid);
    var money = function (n) { return cur + ' ' + NT.fmt(n); };
    var tolaTxt = function (g) { return NT.fmt(g, 2) + ' g (' + NT.fmt(g / TOLA, 2) + ' tola)'; };

    var h = '<div class="verdict ' + (due ? 'yes' : 'no') + '" role="status">';
    if (due) {
      h += 'Zakat is <strong>obligatory (Farz / Wajib)</strong> on you, provided this wealth has been held for one full lunar year (Hawl).' +
        '<div class="big-number">' + NT.esc(money(zakat)) + '</div><span>Zakat payable (2.5% of net wealth)</span>';
      if (paid > 0) h += '<div style="margin-top:8px;font-weight:600">Already paid: ' + NT.esc(money(paid)) + ' · Remaining: ' + NT.esc(money(remaining)) + '</div>';
    } else {
      h += 'Zakat is <strong>not obligatory</strong> on you at this time, because your net wealth is below the Nisab.' +
        '<div style="margin-top:6px;font-weight:500">Shortfall to Nisab: ' + NT.esc(money(Math.max(0, nisabVal - net))) + '.</div>';
    }
    h += '</div>';
    h += '<div class="sadaqah"><strong>Sadaqah (voluntary charity):</strong> ' + (due
      ? 'Your Zakat is the obligatory minimum. Any additional Sadaqah – of any amount, at any time – is rewarded on top of it.'
      : 'Sadaqah has no Nisab and no waiting period, so you can give any amount whenever you are able, even though Zakat is not due on you now.') + '</div>';

    h += '<div class="table-wrap" style="margin-top:16px"><table class="data"><caption class="sr-only">Zakat calculation breakdown</caption><thead><tr><th>Item</th><th class="num">Amount</th></tr></thead><tbody>';
    [['Cash in hand and bank', cash],
     ['Gold (' + NT.fmt(goldGrams, 2) + ' g pure gold × rate)', goldVal],
     ['Silver (' + NT.fmt(silGrams, 2) + ' g × rate)', silVal],
     ['Business goods / stock', biz],
     ['Investments & money owed to you', inv]].forEach(function (r) { h += '<tr><td>' + NT.esc(r[0]) + '</td><td class="num">' + NT.esc(money(r[1])) + '</td></tr>'; });
    h += '<tr><td><strong>Total zakatable assets</strong></td><td class="num"><strong>' + NT.esc(money(assets)) + '</strong></td></tr>' +
      '<tr><td>Less: liabilities and debts due now</td><td class="num">− ' + NT.esc(money(liab)) + '</td></tr>' +
      '<tr class="total"><td>Total net wealth</td><td class="num">' + NT.esc(money(net)) + '</td></tr>' +
      '<tr><td>Nisab – ' + (std === 'gold' ? 'gold standard: ' : 'silver standard: ') + NT.esc(tolaTxt(nisabG)) + '</td><td class="num">' + NT.esc(money(nisabVal)) + '</td></tr>' +
      '<tr><td>Net wealth compared with Nisab</td><td class="num">' + (net >= nisabVal ? 'At or above Nisab' : 'Below Nisab') + '</td></tr>' +
      '<tr class="total"><td>Zakat payable (2.5%)</td><td class="num">' + NT.esc(money(zakat)) + '</td></tr></tbody></table></div>';

    // Show the other standard for comparison when its rate is known.
    var oStd = std === 'gold' ? 'silver' : 'gold', oPer = oStd === 'gold' ? goldPerG : silPerG;
    if (oPer > 0) {
      var oNis = (oStd === 'gold' ? GOLD_NISAB_G : SILVER_NISAB_G) * oPer;
      h += '<p class="hint" style="margin-top:12px">For comparison, under the ' + oStd + ' standard the Nisab is ' + NT.esc(money(oNis)) + ' – your net wealth is ' + (net >= oNis ? 'at or above' : 'below') + ' it.</p>';
    }
    h += '<p class="hint">This is an estimate for education. Rulings can differ by school of thought and personal circumstance – please confirm with a qualified Mufti or Alim.</p>';
    out.innerHTML = h; out.hidden = false; calculated = true;
    if (e) out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // ---------- Events ----------
  form.addEventListener('submit', compute);
  form.addEventListener('input', function (e) {
    if (e.target === goldR || e.target === silR) e.target.dataset.manual = '1';
    if (calculated) compute();
  });
  curEl.addEventListener('change', function () { if (!fillRates(true)) say('warn', data ? 'No exchange rate is available for ' + curEl.value + '. Please enter the rates manually.' : 'Enter the gold and silver rates manually.'); else if (data) say('ok', 'Rates converted to ' + curEl.value + ' (international spot price, last updated ' + fmtTime(data.ts) + ').'); if (calculated) compute(); });
  unitEl.addEventListener('change', function () {
    var from = prevUnit === 'tola' ? TOLA : 1, to = unitEl.value === 'tola' ? TOLA : 1, k = from / to; // weight multiplier
    convertField(goldG, k, 4); convertField(silG, k, 4);
    var manual = goldR.dataset.manual || silR.dataset.manual;
    if (data && !manual) fillRates(true); else { convertField(goldR, 1 / k, 2); convertField(silR, 1 / k, 2); }
    prevUnit = unitEl.value; setUnitLabels(); if (calculated) compute();
  });
  purityEl.addEventListener('change', function () { if (calculated) compute(); });
  $('z-refresh').addEventListener('click', function () { loadRates(true); });
  form.addEventListener('reset', function () {
    calculated = false; out.hidden = true; out.innerHTML = ''; NT.clear(errBox);
    setTimeout(function () { prevUnit = unitEl.value; setUnitLabels(); if (data) fillRates(true); }, 0);
  });

  setUnitLabels();
  // Show cached rates instantly, then refresh from the network.
  data = readCache(); if (data) fillRates();
  loadRates(false);
})();
