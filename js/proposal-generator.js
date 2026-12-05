(function () {
  'use strict';
  var $ = NT.$, ids = ['where', 'style', 'client', 'me', 'job', 'exp', 'proof', 'time', 'price', 'q'], defs = {}, edited = false;
  ids.forEach(function (k) { defs[k] = $('pg-' + k).value; });
  function v(k) { return $('pg-' + k).value.trim(); }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function dot(s) { return s && !/[.!?]$/.test(s) ? s + '.' : s; }
  function build() {
    var c = v('client'), me = v('me'), job = v('job'), exp = v('exp'), proof = v('proof'), time = v('time'), price = v('price'), q = v('q');
    var where = v('where'), style = v('style');
    var hi = style === 'pro' ? ('Dear ' + (c || 'Hiring Manager') + ',') : ('Hi ' + (c || 'there') + ',');
    var L = [];
    if (where === 'email') L.push('Subject: Proposal – ' + (job || 'your project'));
    if (where === 'email') L.push('');
    L.push(hi, '');
    var hook = job ? (style === 'pro' ? 'Thank you for sharing the details of your project: ' + job + '. I would be glad to help.' :
      'I read your post about ' + job + ', and it is the kind of work I enjoy.') : 'Thank you for your post. I would be glad to help.';
    if (style === 'short') hook = job ? 'I can help with ' + job + '.' : 'I can help with your project.';
    L.push(hook);
    if (exp) { L.push(''); L.push(style === 'short' ? dot(cap(exp)) : dot(cap(exp)) + (proof ? ' For example: ' + dot(proof) : '')); }
    else if (proof) { L.push(''); L.push('For example: ' + dot(proof)); }
    if (style !== 'short') {
      L.push(''); L.push('How I would work:');
      L.push('1. A quick chat to confirm what you need and what success looks like.');
      L.push('2. A first version for your feedback.');
      L.push('3. Changes based on your comments, then final delivery.');
    } else if (exp && proof) L.push(dot(proof));
    var tp = [];
    if (time) tp.push('delivery in ' + time);
    if (price) tp.push('a price of ' + price);
    if (tp.length) { L.push(''); L.push(cap('I can offer ' + tp.join(' and ') + '.')); }
    if (q) { L.push(''); L.push(/\?$/.test(q) ? q : q + '?'); }
    L.push('');
    L.push(style === 'pro' ? 'I look forward to hearing from you.' : 'Looking forward to hearing from you.');
    L.push(''); L.push(style === 'pro' ? 'Kind regards,' : 'Best,'); L.push(me || '[Your name]');
    var t = L.join('\n');
    if (where === 'fiverr' && t.length > 2500) t = t.slice(0, 2500);
    return t;
  }
  function count() {
    var w = ($('pg-out').value.trim().match(/\S+/g) || []).length;
    $('pg-count').textContent = w + ' words' + (w > 220 ? ' – consider trimming; short proposals get read.' : '.');
  }
  function refresh() { $('pg-out').value = build(); edited = false; count(); }
  document.querySelector('#pg-title').closest('section').addEventListener('input', NT.debounce(function (e) {
    if (e.target.id === 'pg-out') { count(); return; }
    refresh();
  }, 80));
  $('pg-copy').addEventListener('click', function () { NT.copy($('pg-out').value, $('pg-copy'), 'Copied!'); });
  $('pg-reset').addEventListener('click', function () { ids.forEach(function (k) { $('pg-' + k).value = defs[k]; }); refresh(); });
  refresh();
})();
