(function () {
  'use strict';
  var $ = NT.$, SAMPLES = {
    'json-pretty': '{"name":"Ali","skills":["design","excel"],"active":true}', 'json-min': '{\n  "name": "Ali",\n  "skills": ["design", "excel"]\n}',
    csv2json: 'name,price,stock\nBlue Shirt,1200,15\n"Cap, black",450,40', json2csv: '[{"name":"Blue Shirt","price":1200},{"name":"Cap","price":450,"stock":40}]',
    'list-clean': ' banana\napple\n\nbanana \ncherry', list2csv: 'red\ngreen\nblue', csv2list: 'red, green, blue'
  }, ext = 'txt';
  function csvParse(s) {
    var rows = [], row = [], f = '', q = false, i, c;
    for (i = 0; i < s.length; i++) { c = s[i];
      if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += c; }
    if (q) throw new Error('A quoted field is not closed. Check for a missing closing quote.');
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ''; }); });
  }
  function csvCell(v) { if (v == null) return ''; if (typeof v === 'object') v = JSON.stringify(v); v = String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function indent() { var v = $('df-indent').value; return v === 'tab' ? '\t' : +v; }
  function jsonErr(e, s) { var m = /position (\d+)/.exec(e.message); if (m) { var p = +m[1], line = s.slice(0, p).split('\n').length; return 'Invalid JSON: ' + e.message.replace(/ in JSON at position.*/, '') + ' (around line ' + line + ', character ' + p + ').'; } return 'Invalid JSON: ' + e.message; }
  function run() {
    var s = $('df-in').value, mode = $('df-mode').value, out = '';
    if (!s.trim()) throw new Error('Paste some data into the Input box first.');
    if (mode === 'json-pretty' || mode === 'json-min') { var o; try { o = JSON.parse(s); } catch (e) { throw new Error(jsonErr(e, s)); } out = mode === 'json-min' ? JSON.stringify(o) : JSON.stringify(o, null, indent()); ext = 'json'; }
    else if (mode === 'csv2json') { var r = csvParse(s); if (r.length < 2) throw new Error('Add a header row and at least one data row.'); var h = r[0].map(function (x) { return x.trim(); }); out = JSON.stringify(r.slice(1).map(function (row) { var o = {}; h.forEach(function (k, i) { var v = row[i] == null ? '' : row[i]; o[k] = v.trim() !== '' && isFinite(v) && !/^0\d/.test(v.trim()) ? Number(v) : v; }); return o; }), null, indent()); ext = 'json'; }
    else if (mode === 'json2csv') { var a; try { a = JSON.parse(s); } catch (e) { throw new Error(jsonErr(e, s)); } if (!Array.isArray(a)) a = [a]; if (!a.every(function (x) { return x && typeof x === 'object' && !Array.isArray(x); })) throw new Error('Use a JSON list of objects, for example [{"a":1},{"a":2}].'); var keys = []; a.forEach(function (x) { Object.keys(x).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); }); }); out = [keys.map(csvCell).join(',')].concat(a.map(function (x) { return keys.map(function (k) { return csvCell(x[k]); }).join(','); })).join('\n'); ext = 'csv'; }
    else if (mode === 'list-clean') { var seen = {}; out = s.split('\n').map(function (l) { return l.trim(); }).filter(function (l) { if (!l || seen[l]) return false; seen[l] = 1; return true; }).sort(function (a, b) { return a.localeCompare(b, undefined, { sensitivity: 'base' }); }).join('\n'); ext = 'txt'; }
    else if (mode === 'list2csv') { out = s.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).join(', '); ext = 'txt'; }
    else { out = s.split(/[,\n]/).map(function (l) { return l.trim(); }).filter(Boolean).join('\n'); ext = 'txt'; }
    return out;
  }
  $('df-go').addEventListener('click', function () { try { var o = run(); $('df-out').value = o; NT.say($('df-status'), 'ok', 'Done. ' + o.split('\n').length + ' lines in the result.'); } catch (e) { $('df-out').value = ''; NT.say($('df-status'), 'err', e.message); } });
  $('df-sample').addEventListener('click', function () { $('df-in').value = SAMPLES[$('df-mode').value]; NT.clear($('df-status')); });
  $('df-clear').addEventListener('click', function () { $('df-in').value = ''; $('df-out').value = ''; NT.clear($('df-status')); });
  $('df-copy').addEventListener('click', function () { if ($('df-out').value) NT.copy($('df-out').value, $('df-copy')); });
  $('df-dl').addEventListener('click', function () { var v = $('df-out').value; if (v) NT.download(new Blob([v], { type: 'text/plain;charset=utf-8' }), 'noortools-result.' + ext); });
})();
