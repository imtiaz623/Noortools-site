/* NoorTools – "Clear saved data" control on the Privacy Policy page. Removes only keys that start with "noortools." */
(function () {
  'use strict';
  var btn = document.getElementById('clear-saved'), out = document.getElementById('clear-status');
  if (!btn) return;
  btn.addEventListener('click', function () {
    var n = 0;
    try {
      var keys = [];
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('noortools.') === 0) keys.push(k); }
      keys.forEach(function (k) { localStorage.removeItem(k); n++; });
      out.textContent = n ? 'Done. Removed ' + n + ' saved item' + (n === 1 ? '' : 's') + ' from this browser.' : 'Nothing was saved by NoorTools in this browser.';
    } catch (e) {
      out.textContent = 'Your browser blocked access to site data, so nothing is stored by NoorTools here.';
    }
  });
})();
