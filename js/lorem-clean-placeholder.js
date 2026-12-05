(function () {
  'use strict';
  var $ = NT.$, W = {
    latin: 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum curabitur pretium tincidunt lacus nunc porta vitae vehicula suscipit vulputate mauris blandit aliquet egestas neque risus tellus'.split(' '),
    en: 'the quick design team met on monday to review a simple plan for the new page each section needs clear headings short paragraphs and enough space so readers can follow along good layouts help people find what they need without effort a clean list a helpful photo and a friendly button make a page easier to use before we add the final words this sample text shows how lines wrap and how columns look on a small phone screen or a wide desktop monitor please replace it with real content once the structure feels right'.split(' ')
  }, START = { latin: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit', en: 'This is sample text to show how your layout will look' };
  function rnd(n) { return Math.floor(Math.random() * n); }
  function words(n, lang) { var a = [], p = W[lang], last = -1; while (a.length < n) { var i = rnd(p.length); if (i === last) continue; last = i; a.push(p[i]); } return a; }
  function sentence(lang, min, max) { var n = min + rnd(max - min + 1), w = words(n, lang); if (n > 8 && Math.random() < .5) { var at = 3 + rnd(n - 6); w[at] += ','; } var s = w.join(' '); return s.charAt(0).toUpperCase() + s.slice(1) + '.'; }
  function generate() {
    var unit = $('lp-unit').value, n = Math.max(1, Math.min(200, parseInt($('lp-n').value, 10) || 1)), lang = $('lp-lang').value, start = $('lp-start').checked, out = [];
    if (unit === 'w') { var w = words(n, lang); if (start) { var st = START[lang].toLowerCase().split(' '); w = st.concat(w).slice(0, n); } var s = w.join(' '); out = [s.charAt(0).toUpperCase() + s.slice(1) + '.']; }
    else if (unit === 's') { for (var i = 0; i < n; i++) out.push(i === 0 && start ? START[lang] + '.' : sentence(lang, 6, 14)); out = [out.join(' ')]; }
    else if (unit === 'l') { for (var j = 0; j < n; j++) { var x = words(2 + rnd(4), lang).join(' '); out.push(x.charAt(0).toUpperCase() + x.slice(1)); } }
    else { for (var k = 0; k < n; k++) { var cnt = 3 + rnd(4), ss = []; for (var m = 0; m < cnt; m++) ss.push(k === 0 && m === 0 && start ? START[lang] + '.' : sentence(lang, 6, 15)); out.push(ss.join(' ')); } }
    var res = $('lp-fmt').value === 'html' ? (unit === 'l' ? '<ul>\n' + out.map(function (x) { return '  <li>' + x + '</li>'; }).join('\n') + '\n</ul>' : out.map(function (x) { return '<p>' + x + '</p>'; }).join('\n')) : (unit === 'l' ? out.map(function (x) { return '• ' + x; }).join('\n') : out.join('\n\n'));
    $('lp-out').value = res; var wc = res.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length; $('lp-info').textContent = wc + ' words · ' + res.length + ' characters.';
  }
  $('lp-go').addEventListener('click', generate);
  $('lp-copy').addEventListener('click', function () { if ($('lp-out').value) NT.copy($('lp-out').value, $('lp-copy')); });
  ['lp-unit', 'lp-lang', 'lp-fmt', 'lp-start'].forEach(function (i) { $(i).addEventListener('change', generate); }); $('lp-n').addEventListener('input', NT.debounce(generate, 200));
  generate();
})();
