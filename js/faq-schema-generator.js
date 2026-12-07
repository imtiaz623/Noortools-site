(function () {
  'use strict';
  var $ = NT.$, SAMPLE = 'Q: How long does delivery take?\nA: Orders usually arrive in 3 to 5 working days.\n\nQ: Can I return a product?\nA: Yes. You can return an unused product within 7 days.';
  function parse(t) {
    var pairs = [], q = null, a = [], mode = '';
    function flush() { if (q && a.join(' ').trim()) pairs.push({ q: q.trim(), a: a.join(' ').replace(/\s+/g, ' ').trim() }); q = null; a = []; }
    t.split(/\r?\n/).forEach(function (line) {
      var l = line.trim(), m;
      if ((m = /^q\s*[:：.\-)]\s*(.*)$/i.exec(l))) { flush(); q = m[1]; mode = 'q'; }
      else if ((m = /^a\s*[:：.\-)]\s*(.*)$/i.exec(l))) { mode = 'a'; a.push(m[1]); }
      else if (l) { if (mode === 'a') a.push(l); else if (mode === 'q') q += ' ' + l; else { q = l; mode = 'q'; } }
      else if (!l && mode === 'a') { /* blank line ends pair on next Q */ }
    });
    flush(); return pairs;
  }
  function build() {
    var p = parse($('fq-in').value); $('fq-n').textContent = p.length;
    if (!p.length) { $('fq-out').value = ''; return p; }
    var o = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.map(function (x) { return { '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } }; }) };
    $('fq-out').value = '<script type="application/ld+json">\n' + JSON.stringify(o, null, 2).replace(/</g, '\\u003c') + '\n<\/script>';
    return p;
  }
  $('fq-in').addEventListener('input', NT.debounce(build, 120));
  $('fq-copy').addEventListener('click', function () { if (!build().length) return NT.say($('fq-status'), 'warn', 'Add at least one question and answer first.'); NT.clear($('fq-status')); NT.copy($('fq-out').value, $('fq-copy'), 'Copied!'); });
  $('fq-sample').addEventListener('click', function () { $('fq-in').value = SAMPLE; build(); });
  $('fq-clear').addEventListener('click', function () { $('fq-in').value = ''; build(); NT.clear($('fq-status')); });
  build();
})();
