(function () {
  'use strict';
  var $ = NT.$, F = ['title', 'desc', 'url', 'img', 'site', 'type', 'card'];
  function v(k) { return $('og-' + k).value.trim(); }
  function e(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function build() {
    var t = v('title'), d = v('desc'), u = v('url'), i = v('img'), s = v('site'), ty = v('type'), c = v('card'), L = [];
    $('og-tc').textContent = t ? '(' + t.length + ' characters; about 60 is ideal)' : ''; $('og-dc').textContent = d ? '(' + d.length + ' characters; about 155 is ideal)' : '';
    function m(a, b, c2) { if (c2) L.push('<meta ' + a + '="' + b + '" content="' + e(c2) + '">'); }
    m('property', 'og:type', ty); m('property', 'og:title', t); m('property', 'og:description', d); m('property', 'og:url', u); m('property', 'og:image', i); m('property', 'og:site_name', s);
    if (t || d || i) { m('name', 'twitter:card', c); m('name', 'twitter:title', t); m('name', 'twitter:description', d); m('name', 'twitter:image', i); }
    $('og-out').value = L.join('\n');
    var host = ''; try { host = u ? new URL(u).hostname : ''; } catch (x) {}
    $('og-prev').innerHTML = (t || d || i) ? '<div class="og-card">' + (i ? '<img src="' + e(i) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">' : '') + '<div class="og-txt"><small>' + e(host || s || 'example.com') + '</small><strong>' + e(t || 'Your page title') + '</strong><span>' + e(d || 'Your description will appear here.') + '</span></div></div>' : '<p class="hint">Fill in the form to see a preview.</p>';
    var warn = []; if (u && !/^https:\/\//i.test(u)) warn.push('The page address should start with https://.'); if (i && !/^https:\/\//i.test(i)) warn.push('The image address should be a full https:// address.');
    if (warn.length) NT.say($('og-status'), 'warn', warn.join(' ')); else NT.clear($('og-status'));
  }
  document.getElementById('og-title').closest('section').addEventListener('input', NT.debounce(build, 100)); document.getElementById('og-title').closest('section').addEventListener('change', build);
  $('og-copy').addEventListener('click', function () { build(); if (!$('og-out').value) return NT.say($('og-status'), 'warn', 'Fill in at least the title first.'); NT.copy($('og-out').value, $('og-copy'), 'Copied!'); });
  $('og-sample').addEventListener('click', function () { $('og-title').value = 'Free Invoice Generator for Small Business'; $('og-desc').value = 'Create a clean PDF invoice in minutes. No sign-up, and your data stays in your browser.'; $('og-url').value = 'https://example.com/invoice-generator'; $('og-img').value = 'https://example.com/images/invoice-preview.jpg'; $('og-site').value = 'Example Tools'; build(); });
  $('og-clear').addEventListener('click', function () { F.forEach(function (k) { if (k !== 'type' && k !== 'card') $('og-' + k).value = ''; }); build(); });
  build();
})();
