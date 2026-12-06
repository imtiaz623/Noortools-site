(function () {
  'use strict';
  var $ = NT.$, stop = 'a an and are as at be but by for from has have he her his i if in is it its me my of on or our she so that the their them they this to was we were what when which who will with you your not no do does did been being than then there these those can could should would also into about more most some such just very'.split(' ');
  function dur(sec) { if (sec < 60) return Math.round(sec) + ' sec'; var m = Math.floor(sec / 60), s = Math.round(sec % 60); return m + ' min' + (s ? ' ' + s + ' sec' : ''); }
  function calc() {
    var t = $('wc-text').value, words = t.trim() ? t.trim().split(/\s+/) : [];
    var sentences = (t.match(/[^.!?؟۔\n]+[.!?؟۔]+|[^.!?؟۔\n]+$/gm) || []).filter(function (s) { return /\S/.test(s); }).length;
    var paras = t.split(/\n\s*\n/).filter(function (p) { return p.trim(); }).length;
    $('wc-o-w').textContent = words.length.toLocaleString('en-US'); $('wc-o-c').textContent = t.length.toLocaleString('en-US'); $('wc-o-cn').textContent = t.replace(/\s/g, '').length.toLocaleString('en-US');
    $('wc-o-s').textContent = sentences; $('wc-o-p').textContent = paras; $('wc-o-r').textContent = dur(words.length / 200 * 60); $('wc-o-sp').textContent = dur(words.length / 130 * 60);
    var lim = +$('wc-limit').value, lt = $('wc-limit-t');
    if (!lim) lt.textContent = 'No limit chosen.'; else { var left = lim - t.length; lt.textContent = left >= 0 ? left + ' characters left of ' + lim + '.' : (-left) + ' characters over the ' + lim + ' limit.'; lt.style.color = left >= 0 ? 'var(--emerald-dark)' : '#b3261e'; }
    var freq = {}; words.forEach(function (w) { w = w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''); if (w.length > 2 && stop.indexOf(w) < 0 && !/^\d+$/.test(w)) freq[w] = (freq[w] || 0) + 1; });
    var top = Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a] || a.localeCompare(b); }).slice(0, 8).filter(function (k) { return freq[k] > 1 || words.length < 60; });
    $('wc-top').innerHTML = top.length ? top.map(function (k) { return '<span class="chip">' + NT.esc(k) + ' <b>' + freq[k] + '</b></span>'; }).join('') : '<span class="hint">Add some text to see this list.</span>';
  }
  $('wc-text').addEventListener('input', NT.debounce(calc, 50)); $('wc-limit').addEventListener('change', calc);
  $('wc-copy').addEventListener('click', function () { NT.copy($('wc-text').value, $('wc-copy')); });
  $('wc-clear').addEventListener('click', function () { $('wc-text').value = ''; calc(); $('wc-text').focus(); });
  calc();
})();
