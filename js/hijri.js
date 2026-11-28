/* Hijri <-> Gregorian converter.
   Uses the browser's Umm al-Qura calendar (Intl) where available, with a tabular
   (civil) algorithm as a fallback. Dates may differ by ±1 day from local moon sighting. */
(function () {
  'use strict';
  var MONTHS = ['Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani", 'Jumada al-Ula', 'Jumada al-Akhirah',
    'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qi'dah", 'Dhu al-Hijjah'];
  var DAY = 86400000;

  var intlOK = false, fmt = null;
  try {
    fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
    intlOK = fmt.resolvedOptions().calendar === 'islamic-umalqura';
  } catch (e) { intlOK = false; }

  // ----- Tabular Islamic (civil) algorithm -----
  function hToJdn(y, m, d) { return d + Math.ceil(29.5 * (m - 1)) + (y - 1) * 354 + Math.floor((3 + 11 * y) / 30) + 1948439; }
  function jdnToH(j) {
    var y = Math.floor((30 * (j - 1948440) + 10646) / 10631);
    var m = Math.min(12, Math.ceil((j - (29 + hToJdn(y, 1, 1))) / 29.5) + 1);
    var d = j - hToJdn(y, m, 1) + 1;
    return { y: y, m: m, d: d };
  }
  function utcToJdn(ms) { return Math.floor(ms / DAY) + 2440588; }
  function jdnToUtc(j) { return (j - 2440588) * DAY; }

  /** Hijri parts for a UTC-midnight timestamp. */
  function toHijri(ms) {
    if (intlOK) {
      var o = {};
      fmt.formatToParts(new Date(ms + DAY / 2)).forEach(function (p) { o[p.type] = p.value; });
      var y = parseInt(o.year || o.relatedYear, 10);
      if (isFinite(y) && o.month && o.day) return { y: y, m: parseInt(o.month, 10), d: parseInt(o.day, 10) };
    }
    return jdnToH(utcToJdn(ms));
  }
  /** Gregorian UTC-midnight timestamp for Hijri y/m/d, or null if the date does not exist. */
  function toGregorian(y, m, d) {
    var est = jdnToUtc(hToJdn(y, m, d));
    for (var k = -3; k <= 3; k++) {
      var t = est + k * DAY, h = toHijri(t);
      if (h.y === y && h.m === m && h.d === d) return t;
    }
    return null;
  }

  function gregLong(ms) {
    return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(ms));
  }
  function hijriText(h) { return h.d + ' ' + MONTHS[h.m - 1] + ' ' + h.y + ' AH'; }
  function arabicText(ms) {
    try {
      return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(ms + DAY / 2));
    } catch (e) { return ''; }
  }

  // ----- Today -----
  var adjEl = document.getElementById('h-adj');
  function renderToday() {
    var n = new Date();
    var ms = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) + parseInt(adjEl.value, 10) * DAY;
    var base = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
    document.getElementById('h-today-g').textContent = gregLong(base);
    document.getElementById('h-today-h').textContent = hijriText(toHijri(ms));
    document.getElementById('h-today-ar').textContent = arabicText(ms);
  }
  adjEl.addEventListener('change', renderToday);
  renderToday();
  // Keep the date correct if the page stays open past midnight.
  var shownDay = new Date().getDate();
  setInterval(function () { var d = new Date().getDate(); if (d !== shownDay) { shownDay = d; renderToday(); } }, 60000);

  // ----- Gregorian -> Hijri -----
  var gIn = document.getElementById('g-date'), gOut = document.getElementById('g-out');
  var t0 = new Date();
  gIn.value = t0.getFullYear() + '-' + String(t0.getMonth() + 1).padStart(2, '0') + '-' + String(t0.getDate()).padStart(2, '0');
  document.getElementById('g2h').addEventListener('submit', function (e) {
    e.preventDefault();
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(gIn.value);
    if (!m) return NT.say(gOut, 'err', 'Please choose a valid Gregorian date.');
    var y = +m[1];
    if (y < 1925 || y > 2174) return NT.say(gOut, 'err', 'Please choose a year between 1925 and 2174 (the range supported by the Umm al-Qura calendar).');
    var ms = Date.UTC(y, +m[2] - 1, +m[3]) + parseInt(document.getElementById('g-adj').value, 10) * DAY;
    gOut.className = 'msg ok'; gOut.hidden = false;
    gOut.innerHTML = '<strong>' + NT.esc(hijriText(toHijri(ms))) + '</strong><br>' + NT.esc(gregLong(Date.UTC(y, +m[2] - 1, +m[3]))) +
      '<br><span class="hint">' + NT.esc(arabicText(ms)) + '</span>';
  });

  // ----- Hijri -> Gregorian -----
  var hm = document.getElementById('h-month');
  MONTHS.forEach(function (name, i) { var o = document.createElement('option'); o.value = i + 1; o.textContent = (i + 1) + ' – ' + name; hm.appendChild(o); });
  var th = toHijri(Date.UTC(t0.getFullYear(), t0.getMonth(), t0.getDate()));
  document.getElementById('h-day').value = th.d; hm.value = th.m; document.getElementById('h-year').value = th.y;
  var hOut = document.getElementById('h-out');
  document.getElementById('h2g').addEventListener('submit', function (e) {
    e.preventDefault();
    var d = parseInt(document.getElementById('h-day').value, 10), m = parseInt(hm.value, 10), y = parseInt(document.getElementById('h-year').value, 10);
    if (!(d >= 1 && d <= 30) || !(y >= 1300 && y <= 1600)) return NT.say(hOut, 'err', 'Enter a day from 1 to 30 and a Hijri year between 1300 and 1600.');
    var ms = toGregorian(y, m, d);
    if (ms === null) return NT.say(hOut, 'err', MONTHS[m - 1] + ' ' + y + ' AH does not have a day ' + d + '. Islamic months have 29 or 30 days.');
    ms -= parseInt(document.getElementById('h-adj2').value, 10) * DAY;
    hOut.className = 'msg ok'; hOut.hidden = false;
    hOut.innerHTML = '<strong>' + NT.esc(gregLong(ms)) + '</strong><br>' + NT.esc(hijriText({ y: y, m: m, d: d }));
  });

  // Show today's conversions straight away and offer one-click reset to today.
  function todayIso() { var n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); }
  document.getElementById('g-today').addEventListener('click', function () { gIn.value = todayIso(); document.getElementById('g-adj').value = '0'; document.getElementById('g2h').dispatchEvent(new Event('submit', { cancelable: true })); });
  document.getElementById('h-todaybtn').addEventListener('click', function () {
    var n = new Date(), t = toHijri(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
    document.getElementById('h-day').value = t.d; hm.value = t.m; document.getElementById('h-year').value = t.y; document.getElementById('h-adj2').value = '0';
    document.getElementById('h2g').dispatchEvent(new Event('submit', { cancelable: true }));
  });
  document.getElementById('g2h').dispatchEvent(new Event('submit', { cancelable: true }));
  document.getElementById('h2g').dispatchEvent(new Event('submit', { cancelable: true }));

  var note = document.getElementById('h-method');
  if (note) note.textContent = intlOK ? 'Calculated with the Umm al-Qura calendar built into your browser.' : 'Your browser does not include the Umm al-Qura calendar, so the tabular Islamic civil calendar is used instead.';
})();
