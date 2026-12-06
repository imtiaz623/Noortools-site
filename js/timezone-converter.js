(function () {
  'use strict';
  var $ = NT.$, C = [['Pakistan (Karachi / Lahore / Islamabad)', 'Asia/Karachi'], ['London (UK)', 'Europe/London'], ['Dubai (UAE)', 'Asia/Dubai'], ['Riyadh (Saudi Arabia)', 'Asia/Riyadh'], ['Doha (Qatar)', 'Asia/Qatar'], ['New York (US East)', 'America/New_York'], ['Chicago (US Central)', 'America/Chicago'], ['Los Angeles (US West)', 'America/Los_Angeles'], ['Toronto (Canada)', 'America/Toronto'], ['Paris / Berlin / Rome (Europe)', 'Europe/Paris'], ['Istanbul (Turkey)', 'Europe/Istanbul'], ['India (Delhi / Mumbai)', 'Asia/Kolkata'], ['Dhaka (Bangladesh)', 'Asia/Dhaka'], ['Singapore / Kuala Lumpur', 'Asia/Singapore'], ['Sydney (Australia)', 'Australia/Sydney']], def = ['Europe/London', 'Asia/Dubai', 'America/New_York'];
  function off(ts, tz) { var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date(ts)).forEach(function (x) { p[x.type] = +x.value; }); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ts / 1000) * 1000; }
  function toUtc(y, mo, d, h, mi, tz) { var g = Date.UTC(y, mo - 1, d, h, mi), u = g - off(g, tz); u = g - off(u, tz); return u; }
  function fmt(ts, tz) { return new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ts)); }
  function hourIn(ts, tz) { return +new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(new Date(ts)); }
  function abbr(ts, tz) { var p = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' }).formatToParts(new Date(ts)).filter(function (x) { return x.type === 'timeZoneName'; })[0]; var v = p ? p.value : ''; var M = { 'Asia/Karachi': 'PKT', 'Asia/Dubai': 'GST', 'Asia/Riyadh': 'AST', 'Asia/Qatar': 'AST', 'Asia/Kolkata': 'IST', 'Asia/Dhaka': 'BST', 'Asia/Singapore': 'SGT' }; return /^GMT[+-]/.test(v) && M[tz] ? M[tz] : v; }
  var from = $('tz-from'), box = $('tz-cities');
  C.forEach(function (c) { var o = document.createElement('option'); o.value = c[1]; o.textContent = c[0]; from.appendChild(o);
    if (c[1] !== 'Asia/Karachi') { var l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.value = c[1]; i.checked = def.indexOf(c[1]) > -1; i.addEventListener('change', calc); l.appendChild(i); l.appendChild(document.createTextNode(' ' + c[0])); box.appendChild(l); } });
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function nowInZone() { var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: from.value, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; }); $('tz-date').value = p.year + '-' + p.month + '-' + p.day; $('tz-time').value = p.hour + ':' + p.minute; }
  var rows = [];
  function calc() {
    var d = $('tz-date').value.split('-').map(Number), t = $('tz-time').value.split(':').map(Number), tb = document.querySelector('#tz-table tbody'); rows = [];
    if (d.length < 3 || !d[0] || t.length < 2 || isNaN(t[0])) { tb.innerHTML = '<tr><td colspan="3">Choose a date and time.</td></tr>'; return; }
    var u = toUtc(d[0], d[1], d[2], t[0], t[1], from.value), zones = [from.value].concat([].filter.call(box.querySelectorAll('input:checked'), function (x) { return x.value !== from.value; }).map(function (x) { return x.value; })), html = '';
    zones.forEach(function (z, i) { var name = (C.filter(function (c) { return c[1] === z; })[0] || [z])[0], h = hourIn(u, z), cls = h >= 9 && h < 18 ? 'tz-ok' : (h >= 7 && h < 22) ? 'tz-mid' : 'tz-no', lab = cls === 'tz-ok' ? '● Working hours' : cls === 'tz-mid' ? '● Early / late' : '● Night';
      rows.push(name + ': ' + fmt(u, z) + ' (' + abbr(u, z) + ')'); html += '<tr><td>' + NT.esc(name) + (i === 0 ? ' <span class="hint">(you)</span>' : '') + '</td><td>' + NT.esc(fmt(u, z)) + ' <span class="hint">' + NT.esc(abbr(u, z)) + '</span></td><td class="' + cls + '">' + lab + '</td></tr>'; });
    tb.innerHTML = html;
  }
  $('tz-title').closest('section').addEventListener('input', calc); from.addEventListener('change', calc);
  $('tz-now').addEventListener('click', function () { nowInZone(); calc(); });
  $('tz-copy').addEventListener('click', function () { NT.copy('Meeting time:\n' + rows.join('\n'), $('tz-copy')); });
  from.value = 'Asia/Karachi'; nowInZone(); $('tz-time').value = '15:00'; calc();
})();
