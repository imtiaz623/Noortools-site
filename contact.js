/* Contact form: client-side validation, then opens the visitor's email app with the message prefilled.
   (A static site has no server, so nothing is stored or sent from here.) */
(function () {
  'use strict';
  var form = document.getElementById('contact-form');
  var confirmBox = document.getElementById('contact-confirm');
  var SUPPORT = form.getAttribute('data-email');

  var rules = {
    name: function (v) { return v.trim().length >= 2 ? '' : 'Please enter your name (at least 2 characters).'; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Please enter a valid email address.'; },
    subject: function (v) { return v.trim().length >= 3 ? '' : 'Please add a short subject (at least 3 characters).'; },
    message: function (v) { return v.trim().length >= 20 ? '' : 'Please write a message of at least 20 characters so we can help properly.'; }
  };
  function check(field) {
    var el = form.elements[field], msg = rules[field](el.value);
    document.getElementById('err-' + field).textContent = msg;
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  Object.keys(rules).forEach(function (f) {
    form.elements[f].addEventListener('blur', function () { check(f); });
    form.elements[f].addEventListener('input', function () { if (form.elements[f].getAttribute('aria-invalid') === 'true') check(f); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    confirmBox.hidden = true;
    if (form.elements.website && form.elements.website.value) return; // honeypot for bots
    var ok = Object.keys(rules).map(check).every(Boolean);
    if (!ok) { var bad = form.querySelector('[aria-invalid="true"]'); if (bad) bad.focus(); return; }
    var n = form.elements.name.value.trim(), em = form.elements.email.value.trim(),
      s = form.elements.subject.value.trim(), m = form.elements.message.value.trim();
    var body = m + '\n\n— ' + n + ' (' + em + ')';
    var href = 'mailto:' + SUPPORT + '?subject=' + encodeURIComponent(s) + '&body=' + encodeURIComponent(body);
    confirmBox.className = 'msg ok';
    confirmBox.textContent = 'Thank you, ' + n + '. Your message is ready – your email app should open now with everything filled in; just press Send. ' +
      'If nothing opens, please email us directly at ' + SUPPORT + '. We reply within 2 business days.';
    confirmBox.hidden = false;
    confirmBox.setAttribute('role', 'status');
    confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    window.location.href = href;
    form.reset();
  });
})();
