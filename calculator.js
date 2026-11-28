/* Scientific & financial calculator. Uses a custom expression parser (no eval). */
(function () {
  'use strict';

  // ---------- Expression parser ----------
  var FUNCS = {
    sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1, log: 1, ln: 1, sqrt: 1, cbrt: 1, abs: 1, exp: 1
  };
  var state = { deg: true, ans: 0 };

  function tokenize(src) {
    var s = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt');
    var toks = [], i = 0, m;
    while (i < s.length) {
      var c = s[i];
      if (c === ' ') { i++; continue; }
      if ((m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)))) {
        toks.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue;
      }
      if ((m = /^[a-z]+/i.exec(s.slice(i)))) {
        var w = m[0].toLowerCase();
        if (FUNCS[w]) toks.push({ t: 'fn', v: w });
        else if (w === 'pi') toks.push({ t: 'num', v: Math.PI });
        else if (w === 'e') toks.push({ t: 'num', v: Math.E });
        else if (w === 'ans') toks.push({ t: 'num', v: state.ans });
        else throw new Error('Unknown name "' + w + '"');
        i += m[0].length; continue;
      }
      if ('+-*/^()!%'.indexOf(c) >= 0) { toks.push({ t: c }); i++; continue; }
      throw new Error('Unexpected "' + c + '"');
    }
    return toks;
  }

  function evaluate(src) {
    var toks = tokenize(src), p = 0, open = 0;
    toks.forEach(function (t) { if (t.t === '(') open++; else if (t.t === ')') open--; });
    while (open-- > 0) toks.push({ t: ')' }); // auto-close any unclosed brackets
    function peek() { return toks[p]; }
    function startsFactor(t) { return t && (t.t === 'num' || t.t === 'fn' || t.t === '('); }

    function expr() {
      var l = term();
      while (peek() && (peek().t === '+' || peek().t === '-')) {
        var op = toks[p++].t, r = term();
        var rv = r.pct ? l.v * r.v : r.v; // 200 + 10%  => 220
        l = { v: op === '+' ? l.v + rv : l.v - rv, pct: false };
      }
      return l;
    }
    function term() {
      var l = unary();
      while (peek() && (peek().t === '*' || peek().t === '/' || startsFactor(peek()))) {
        var op = '*';
        if (peek().t === '*' || peek().t === '/') op = toks[p++].t;
        var r = unary();
        l = { v: op === '*' ? l.v * r.v : l.v / r.v, pct: false };
      }
      return l;
    }
    function unary() {
      if (peek() && peek().t === '-') { p++; var u = unary(); return { v: -u.v, pct: u.pct }; }
      if (peek() && peek().t === '+') { p++; return unary(); }
      return power();
    }
    function power() {
      var b = postfix();
      if (peek() && peek().t === '^') { p++; var e = unary(); return { v: Math.pow(b.v, e.v), pct: false }; }
      return b;
    }
    function postfix() {
      var x = primary();
      while (peek() && (peek().t === '!' || peek().t === '%')) {
        var t = toks[p++].t;
        if (t === '!') x = { v: fact(x.v), pct: false };
        else x = { v: x.v / 100, pct: true };
      }
      return x;
    }
    function primary() {
      var t = toks[p++];
      if (!t) throw new Error('Incomplete expression');
      if (t.t === 'num') return { v: t.v, pct: false };
      if (t.t === '(') {
        var inner = expr();
        if (!peek() || peek().t !== ')') throw new Error('Missing )');
        p++;
        return { v: inner.v, pct: false };
      }
      if (t.t === 'fn') {
        var arg;
        if (peek() && peek().t === '(') {
          p++; arg = expr();
          if (!peek() || peek().t !== ')') throw new Error('Missing )');
          p++;
        } else { arg = unary(); }
        return { v: applyFn(t.v, arg.v), pct: false };
      }
      throw new Error('Unexpected symbol');
    }
    var res = expr();
    if (p < toks.length) throw new Error('Unexpected symbol');
    return res.v;
  }

  function fact(n) {
    if (n < 0 || Math.floor(n) !== n) throw new Error('Factorial needs a whole number ≥ 0');
    if (n > 170) return Infinity;
    var r = 1; for (var i = 2; i <= n; i++) r *= i; return r;
  }
  function toRad(x) { return state.deg ? x * Math.PI / 180 : x; }
  function fromRad(x) { return state.deg ? x * 180 / Math.PI : x; }
  function clean(x) { return Math.abs(x) < 1e-12 ? 0 : x; }
  function applyFn(f, x) {
    switch (f) {
      case 'sin': return clean(Math.sin(toRad(x)));
      case 'cos': return clean(Math.cos(toRad(x)));
      case 'tan':
        if (state.deg && Math.abs(((x % 180) + 180) % 180 - 90) < 1e-9) throw new Error('tan undefined here');
        return clean(Math.tan(toRad(x)));
      case 'asin': return fromRad(Math.asin(x));
      case 'acos': return fromRad(Math.acos(x));
      case 'atan': return fromRad(Math.atan(x));
      case 'log': return Math.log10(x);
      case 'ln': return Math.log(x);
      case 'sqrt': return Math.sqrt(x);
      case 'cbrt': return Math.cbrt(x);
      case 'abs': return Math.abs(x);
      case 'exp': return Math.exp(x);
    }
    throw new Error('Unknown function');
  }

  function show(v) {
    if (!isFinite(v)) throw new Error(isNaN(v) ? 'Not a number' : 'Cannot divide by zero / overflow');
    var r = parseFloat(v.toPrecision(12));
    return String(r);
  }

  // ---------- Calculator UI ----------
  var exprEl = document.getElementById('c-expr');
  var resEl = document.getElementById('c-res');
  var memEl = document.getElementById('c-mem');
  var modeEl = document.getElementById('c-mode');
  var histEl = document.getElementById('c-history');
  var expr = '', memory = 0, history = [], justEvaluated = false;

  function refresh() {
    exprEl.textContent = expr || ' ';
    memEl.textContent = memory !== 0 ? 'M = ' + show(memory) : '';
    modeEl.textContent = state.deg ? 'DEG' : 'RAD';
  }
  function liveResult() {
    if (!expr) { resEl.textContent = '0'; return; }
    try { resEl.textContent = show(evaluate(expr)); } catch (e) { /* keep previous while typing */ }
  }
  function append(t) {
    if (justEvaluated) {
      // Start fresh after a result unless an operator continues the calculation.
      if (/^[+\-×÷^%!]$/.test(t)) expr = 'Ans';
      else expr = '';
      justEvaluated = false;
    }
    expr += t; refresh(); liveResult();
  }
  function equals() {
    if (!expr) return;
    try {
      var v = evaluate(expr), s = show(v);
      history.unshift({ e: expr, r: s });
      if (history.length > 50) history.pop();
      state.ans = parseFloat(s);
      resEl.textContent = s;
      justEvaluated = true;
      renderHistory(); refresh();
    } catch (err) {
      resEl.textContent = 'Error';
      exprEl.textContent = err.message;
      justEvaluated = false;
    }
  }
  function currentValue() {
    try { return expr ? evaluate(expr) : state.ans; } catch (e) { return null; }
  }
  function renderHistory() {
    histEl.innerHTML = '';
    if (!history.length) {
      var li = document.createElement('li'); li.textContent = 'No calculations yet.'; li.style.cursor = 'default'; histEl.appendChild(li); return;
    }
    history.forEach(function (h) {
      var li = document.createElement('li'); li.tabIndex = 0;
      var a = document.createElement('span'); a.className = 'e'; a.textContent = h.e + ' =';
      var b = document.createElement('span'); b.className = 'r'; b.textContent = h.r;
      li.appendChild(a); li.appendChild(b);
      var recall = function () { expr = h.r; justEvaluated = false; refresh(); liveResult(); };
      li.addEventListener('click', recall);
      li.addEventListener('keydown', function (e) { if (e.key === 'Enter') recall(); });
      histEl.appendChild(li);
    });
  }

  document.getElementById('c-keys').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var k = b.getAttribute('data-k'), a = b.getAttribute('data-a');
    if (k) { append(k); return; }
    switch (a) {
      case 'eq': equals(); break;
      case 'ac': expr = ''; justEvaluated = false; resEl.textContent = '0'; refresh(); break;
      case 'del': if (justEvaluated) { expr = ''; justEvaluated = false; } expr = expr.replace(/(sqrt\(|asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|log\(|ln\(|cbrt\(|abs\(|exp\(|Ans|.)$/, ''); refresh(); liveResult(); break;
      case 'deg': state.deg = !state.deg; refresh(); liveResult(); break;
      case 'mc': memory = 0; refresh(); break;
      case 'mr': append(show(memory)); break;
      case 'mplus': var v1 = currentValue(); if (v1 !== null && isFinite(v1)) { memory += v1; refresh(); } break;
      case 'mminus': var v2 = currentValue(); if (v2 !== null && isFinite(v2)) { memory -= v2; refresh(); } break;
      case 'sign': var v3 = currentValue(); if (v3 !== null && isFinite(v3)) { expr = show(-v3); justEvaluated = false; refresh(); liveResult(); } break;
    }
  });
  document.getElementById('c-clear-hist').addEventListener('click', function () { history = []; renderHistory(); });

  // Keyboard support (only when not typing in a form field).
  document.addEventListener('keydown', function (e) {
    var t = e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var panel = document.getElementById('panel-sci');
    if (panel.hidden) return;
    var k = e.key, inKeys = e.target.closest && e.target.closest('#c-keys');
    if (t === 'BUTTON' && !inKeys) return; // let other buttons (tabs, history clear) behave normally
    if (/^[0-9.()^!%]$/.test(k)) { append(k); e.preventDefault(); }
    else if (k === '+' || k === '-') { append(k); e.preventDefault(); }
    else if (k === '*') { append('×'); e.preventDefault(); }
    else if (k === '/') { append('÷'); e.preventDefault(); }
    else if (k === 'Enter' || k === '=') { equals(); e.preventDefault(); }
    else if (k === 'Backspace') { document.querySelector('[data-a="del"]').click(); e.preventDefault(); }
    else if (k === 'Escape') { document.querySelector('[data-a="ac"]').click(); }
  });
  refresh(); renderHistory();

  // ---------- Tabs ----------
  var tabs = document.querySelectorAll('.tab');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (x) {
        var on = x === tab;
        x.setAttribute('aria-selected', String(on));
        document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
      });
    });
  });

  // ---------- Financial tools ----------
  function money(n) { return NT.fmt(n, 2); }
  function bindForm(id, fn) {
    var f = document.getElementById(id), o = document.getElementById(id + '-out');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      try { o.className = 'msg ok'; o.innerHTML = fn(); o.hidden = false; }
      catch (err) { NT.say(o, 'err', err.message); }
    });
  }
  bindForm('f-emi', function () {
    var P = NT.num(document.getElementById('f-emi-p')), r = NT.num(document.getElementById('f-emi-r')),
      n = NT.num(document.getElementById('f-emi-n'));
    if (P <= 0 || n <= 0 || r < 0) throw new Error('Enter a loan amount, a non-negative rate and a tenure greater than zero.');
    var unit = document.getElementById('f-emi-u').value; if (unit === 'y') n *= 12;
    n = Math.round(n);
    var i = r / 1200, emi = i === 0 ? P / n : P * i * Math.pow(1 + i, n) / (Math.pow(1 + i, n) - 1);
    var total = emi * n;
    return '<strong>Monthly instalment (EMI): ' + money(emi) + '</strong><br>Total repayment: ' + money(total) + '<br>Total interest: ' + money(total - P);
  });
  bindForm('f-ci', function () {
    var P = NT.num(document.getElementById('f-ci-p')), r = NT.num(document.getElementById('f-ci-r')) / 100,
      y = NT.num(document.getElementById('f-ci-y')), m = parseInt(document.getElementById('f-ci-m').value, 10),
      pmt = NT.num(document.getElementById('f-ci-c'));
    if (P < 0 || y <= 0 || r < 0) throw new Error('Enter a non-negative amount and rate, and a period greater than zero.');
    var n = y * m, i = r / m, fv = P * Math.pow(1 + i, n);
    if (pmt > 0) fv += i === 0 ? pmt * n : pmt * (Math.pow(1 + i, n) - 1) / i; // contribution each compounding period
    var put = P + pmt * n;
    return '<strong>Future value: ' + money(fv) + '</strong><br>Total contributed: ' + money(put) + '<br>Interest earned: ' + money(fv - put);
  });
  bindForm('f-tax', function () {
    var a = NT.num(document.getElementById('f-tax-a')), t = NT.num(document.getElementById('f-tax-t')),
      d = NT.num(document.getElementById('f-tax-d')), mode = document.getElementById('f-tax-m').value;
    if (a < 0 || t < 0 || d < 0 || d > 100) throw new Error('Enter a positive amount, tax rate, and a discount between 0 and 100.');
    if (mode === 'add') {
      var disc = a * d / 100, net = a - disc, tax = net * t / 100;
      return 'Discount: ' + money(disc) + '<br>Price after discount: ' + money(net) + '<br>Tax: ' + money(tax) + '<br><strong>Total: ' + money(net + tax) + '</strong>';
    }
    var base = a / (1 + t / 100);
    return 'Amount includes tax. Price before tax: <strong>' + money(base) + '</strong><br>Tax portion: ' + money(a - base);
  });
})();
