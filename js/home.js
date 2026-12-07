/* Home page: live tool search and category filter. Without JavaScript every tool stays visible. */
(function () {
  'use strict';
  var input = document.getElementById('tool-search'), grid = document.getElementById('tool-grid'), chips = document.getElementById('tool-chips'),
    count = document.getElementById('tool-count'), empty = document.getElementById('tool-empty');
  if (!input || !grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.tcard')), cat = 'all';
  cards.forEach(function (c) { c._t = (c.getAttribute('data-name') + ' ' + c.textContent + ' ' + (c.getAttribute('data-k') || '')).toLowerCase(); });
  function apply() {
    var q = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean), n = 0;
    cards.forEach(function (c) {
      var ok = (cat === 'all' || c.getAttribute('data-cat') === cat) && q.every(function (w) { return c._t.indexOf(w) > -1; });
      c.hidden = !ok; if (ok) n++;
    });
    empty.hidden = n > 0;
    count.textContent = (q.length || cat !== 'all') ? n + (n === 1 ? ' tool' : ' tools') : '';
  }
  input.addEventListener('input', apply);
  chips.addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    cat = b.getAttribute('data-f');
    Array.prototype.forEach.call(chips.children, function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    apply();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) { e.preventDefault(); input.focus(); }
  });
  var m = /[?&]q=([^&]+)/.exec(location.search); if (m) { try { input.value = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (x) {} apply(); }
})();
