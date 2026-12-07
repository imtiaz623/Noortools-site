/* Shared helpers for the business tools: business profile and local records. Everything stays in this browser (localStorage, keys start with "noortools."). */
(function () {
  'use strict';
  var PRE = 'noortools.';
  NT.store = {
    get: function (k, def) { try { var v = localStorage.getItem(PRE + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
    set: function (k, v) { try { localStorage.setItem(PRE + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(PRE + k); } catch (e) {} }
  };
  var FIELDS = [['name', 'Business / shop name', 'e.g. Al-Noor Medical Store'], ['owner', 'Owner / manager', 'e.g. Imtiaz Ali'], ['address', 'Address', 'Shop address, city'],
    ['phone', 'Phone / WhatsApp', '03XX-XXXXXXX'], ['email', 'Email (optional)', 'name@example.com'], ['reg', 'Licence / NTN / reg. no. (optional)', '']];
  NT.profile = {
    get: function () { return NT.store.get('profile', {}) || {}; },
    set: function (o) { NT.store.set('profile', o); document.dispatchEvent(new CustomEvent('ntprofile')); },
    cur: function () { return NT.store.get('currency', 'Rs'); }
  };
  /** Adds a collapsible "Your business details" box (saved in this browser) at the start of `root`. */
  NT.profilePanel = function (root) {
    var p = NT.profile.get(), d = document.createElement('details'); d.className = 'profile-box'; if (!p.name) d.open = true;
    var h = '<summary>Your business details <span class="hint">(saved in this browser, filled in automatically)</span></summary><div class="form-grid">';
    FIELDS.forEach(function (f) { h += '<div class="field"><label for="pf-' + f[0] + '">' + f[1] + '</label><input type="text" id="pf-' + f[0] + '" autocomplete="off" placeholder="' + f[2] + '" value="' + NT.esc(p[f[0]] || '') + '"></div>'; });
    h += '<div class="field"><label for="pf-cur">Currency label</label><input type="text" id="pf-cur" maxlength="6" value="' + NT.esc(NT.profile.cur()) + '"></div></div>' +
      '<p class="hint" style="margin:6px 0 0">Stored only on this device. You can clear it any time from the Privacy page or with the button here. <button type="button" class="btn small ghost" id="pf-clear">Clear details</button></p>';
    d.innerHTML = h; root.insertBefore(d, root.firstChild);
    var save = NT.debounce(function () {
      var o = {}; FIELDS.forEach(function (f) { o[f[0]] = document.getElementById('pf-' + f[0]).value.trim(); });
      NT.store.set('currency', document.getElementById('pf-cur').value.trim() || 'Rs'); NT.profile.set(o);
    }, 300);
    d.addEventListener('input', save);
    d.querySelector('#pf-clear').addEventListener('click', function () { NT.store.del('profile'); FIELDS.forEach(function (f) { document.getElementById('pf-' + f[0]).value = ''; }); document.dispatchEvent(new CustomEvent('ntprofile')); });
    return d;
  };
  NT.cfg = function () { var e = document.getElementById('cfg'); try { return JSON.parse(e.textContent); } catch (x) { return null; } };
  NT.today = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  NT.longDate = function (iso) { if (!iso) return ''; var d = new Date(iso + 'T00:00:00'); return isNaN(d) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
  NT.days = function (iso) { var d = new Date(iso + 'T00:00:00'), n = new Date(); n.setHours(0, 0, 0, 0); return isNaN(d) ? NaN : Math.round((d - n) / 864e5); };
  NT.money = function (n, c) { if (!isFinite(n)) return '–'; return (c == null ? NT.profile.cur() : c) + ' ' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }); };
  NT.csv = function (rows) { return rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n'); };
})();
