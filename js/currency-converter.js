(function () {
  'use strict';
  var $ = NT.$;
  var REF = { USD: 1, EUR: 0.92, GBP: 0.79, AED: 3.6725, SAR: 3.75, CAD: 1.37, AUD: 1.52, INR: 84, PKR: 280 };
  var rates = REF, src = 'built-in reference', manual = false;
  var codes = Object.keys(REF);
  [$('cc-from'), $('cc-to')].forEach(function (s, i) {
    s.innerHTML = codes.map(function (c) { return '<option>' + c + '</option>'; }).join('');
    s.value = i ? 'PKR' : 'USD';
  });
  function pair() { return rates[$('cc-to').value] / rates[$('cc-from').value]; }
  function fmt(n, c) { return NT.fmt ? c + ' ' + n.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 }) : c + ' ' + n.toFixed(2); }
  function setRate() { if (!manual) $('cc-rate').value = +pair().toPrecision(6); }
  function calc() {
    var a = Math.max(0, parseFloat($('cc-amt').value) || 0), r = parseFloat($('cc-rate').value) || 0;
    var f = Math.min(50, Math.max(0, parseFloat($('cc-fee').value) || 0)) / 100, flat = Math.max(0, parseFloat($('cc-flat').value) || 0);
    var t = $('cc-to').value, fr = $('cc-from').value;
    var gross = a * r, fee = a * r * f + flat * r, net = Math.max(0, gross - fee);
    $('cc-o-gross').textContent = fmt(gross, t); $('cc-o-fee').textContent = fmt(fee, t); $('cc-o-net').textContent = fmt(net, t);
    $('cc-o-src').textContent = manual ? 'your rate' : src;
    var amts = [1, 10, 100, 1000, 10000];
    $('cc-table').innerHTML = amts.map(function (x) { return '<div>' + NT.esc(x.toLocaleString('en-US') + ' ' + fr) + ' = <strong>' + NT.esc(fmt(x * r, t)) + '</strong></div>'; }).join('');
  }
  function onPair() { manual = false; setRate(); calc(); }
  $('cc-from').addEventListener('change', onPair); $('cc-to').addEventListener('change', onPair);
  $('cc-rate').addEventListener('input', function () { manual = true; calc(); });
  ['amt', 'fee', 'flat'].forEach(function (k) { $('cc-' + k).addEventListener('input', NT.debounce(calc, 60)); });
  $('cc-swap').addEventListener('click', function () { var a = $('cc-from').value; $('cc-from').value = $('cc-to').value; $('cc-to').value = a; onPair(); });
  $('cc-live').addEventListener('click', function () {
    var b = $('cc-live'); b.disabled = true; b.textContent = 'Loading…';
    var ctl = ('AbortController' in window) ? new AbortController() : null, tm = ctl && setTimeout(function () { ctl.abort(); }, 8000);
    fetch('https://open.er-api.com/v6/latest/USD', ctl ? { signal: ctl.signal } : {}).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.rates) throw 0;
      var n = {}; codes.forEach(function (c) { if (!d.rates[c]) throw 0; n[c] = d.rates[c]; });
      rates = n; manual = false;
      src = 'live' + (d.time_last_update_utc ? ' (' + d.time_last_update_utc.slice(5, 16) + ')' : '');
      setRate(); calc(); NT.say($('cc-status'), 'ok', 'Live mid-market rate loaded. Your bank may give a slightly different rate.');
    }).catch(function () {
      NT.say($('cc-status'), 'warn', 'Could not load the live rate (you may be offline). Using built-in reference rates, which can be out of date. Type your bank\'s rate for anything important.');
    }).then(function () { if (tm) clearTimeout(tm); b.disabled = false; b.textContent = 'Get live rate'; });
  });
  $('cc-copy').addEventListener('click', function () {
    var t = $('cc-to').value, fr = $('cc-from').value;
    NT.copy($('cc-amt').value + ' ' + fr + ' at ' + $('cc-rate').value + ' = ' + $('cc-o-gross').textContent + '\nFees: ' + $('cc-o-fee').textContent + '\nYou receive: ' + $('cc-o-net').textContent + '\nRate source: ' + $('cc-o-src').textContent, $('cc-copy'));
  });
  setRate(); calc();
  NT.say($('cc-status'), 'info', 'Showing built-in reference rates. Press "Get live rate" for today\'s rate.');
})();
