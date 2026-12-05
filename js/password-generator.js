(function () {
  'use strict';
  var $ = NT.$, WORDS = 'able acid aged also area army away baby back ball band bank base bath bear beat bell belt bike bird blue boat body bone book boom born both bowl brave bread brick bridge bright brown build bulb burn cabin cake calm camel candle canoe card carry castle cedar chair chalk charm chess chief clay clear clever cliff clock cloud clover coast coin cold comet cook copper coral corn cotton couch crane creek crisp crown daily dance dawn deer delta desert diamond dinner dolphin dragon dream drift drum dusk eagle earth echo elbow ember engine fabric falcon field finch flame flint flower forest fox frost garden gentle ginger glass globe gold grape grass green gulf harbor hazel heart honey horse house ice island ivory jacket jelly jungle kettle kind kite ladder lake lamp lantern leaf lemon light lily lion lunar maple marble meadow melon mirror moon moss mountain nest noble north oak ocean olive orange otter owl paint palm paper pearl pepper piano pine planet plum pocket pond quiet rabbit rain raven reef river robin rocket rose sail salt sand shadow silver sky snow solid spark spoon spring star stone storm sugar summer sun swift table tiger timber tower trail tulip valley velvet violet water wave wheat willow wind winter wolf yellow zebra'.split(' ');
  var SETS = { lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digit: '0123456789', sym: '!@#$%^&*()-_=+[]{};:,.?' }, AMB = 'O0Il1|';
  function rnd(n) { var a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n; do { crypto.getRandomValues(a); } while (a[0] >= lim); return a[0] % n; }
  function pick(s) { return s.charAt(rnd(s.length)); }
  function sync() { var k = $('pw-kind').value, r = $('pw-len'); if (k === 'phrase') { r.min = 3; r.max = 10; if (+r.value > 10 || +r.value < 3) r.value = 5; $('pw-len').previousElementSibling.firstChild.textContent = 'Words: '; } else { r.min = 8; r.max = 64; if (+r.value < 8) r.value = 16; r.previousElementSibling.firstChild.textContent = 'Length: '; } $('pw-len-v').textContent = r.value; $('pw-opts').hidden = k !== 'pass'; }
  function gen() {
    var k = $('pw-kind').value, n = +$('pw-len').value, out = '', bits = 0, pool = '';
    NT.clear($('pw-status'));
    if (k === 'phrase') { var w = []; for (var i = 0; i < n; i++) w.push(WORDS[rnd(WORDS.length)]); out = w.join('-'); bits = n * Math.log2(WORDS.length); }
    else if (k === 'hex') { pool = '0123456789abcdef'; }
    else if (k === 'key') { pool = SETS.lower + SETS.upper + SETS.digit; }
    else { var sets = ['lower', 'upper', 'digit', 'sym'].filter(function (x) { return $('pw-' + x).checked; }).map(function (x) { return SETS[x]; });
      if (!sets.length) { NT.say($('pw-status'), 'warn', 'Tick at least one character type.'); $('pw-out').textContent = '–'; return; }
      if ($('pw-amb').checked) sets = sets.map(function (s) { return s.split('').filter(function (c) { return AMB.indexOf(c) < 0; }).join(''); });
      pool = sets.join(''); var chars = sets.map(pick); while (chars.length < n) chars.push(pick(pool)); chars = chars.slice(0, Math.max(n, sets.length));
      for (var j = chars.length - 1; j > 0; j--) { var r = rnd(j + 1), t = chars[j]; chars[j] = chars[r]; chars[r] = t; } out = chars.join(''); }
    if (pool && !out) { for (var m = 0; m < n; m++) out += pick(pool); }
    if (pool) bits = n * Math.log2(pool.length);
    $('pw-out').textContent = out; var pct = Math.min(100, bits / 128 * 100), lab = bits < 50 ? 'Weak' : bits < 70 ? 'Fair' : bits < 90 ? 'Strong' : 'Very strong';
    $('pw-bar').style.width = pct + '%'; $('pw-bar').style.background = bits < 50 ? '#c62828' : bits < 70 ? '#e69500' : '#0b6e4f';
    $('pw-strength').textContent = lab + ' – about ' + Math.round(bits) + ' bits of randomness.';
  }
  $('pw-kind').addEventListener('change', function () { sync(); gen(); });
  $('pw-len').addEventListener('input', function () { $('pw-len-v').textContent = $('pw-len').value; gen(); });
  ['lower', 'upper', 'digit', 'sym', 'amb'].forEach(function (i) { $('pw-' + i).addEventListener('change', gen); });
  $('pw-go').addEventListener('click', gen); $('pw-copy').addEventListener('click', function () { var v = $('pw-out').textContent; if (v && v !== '–') NT.copy(v, $('pw-copy')); });
  sync(); gen();
})();
