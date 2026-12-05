(function () {
  'use strict';
  var $ = NT.$, ids = ['stage', 'client', 'me', 'inv', 'amt', 'due', 'job', 'how', 'by'], defs = {};
  ids.forEach(function (k) { defs[k] = $('lr-' + k).value; });
  function v(k) { return $('lr-' + k).value.trim(); }
  function pd(s) { if (!s) return ''; var d = new Date(s + 'T00:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function days() {
    var s = v('due'); if (!s) return null;
    var d = new Date(s + 'T00:00:00'), n = new Date(); n.setHours(0, 0, 0, 0);
    return Math.max(0, Math.round((n - d) / 864e5));
  }
  function build() {
    var st = v('stage'), c = v('client') || 'there', me = v('me') || '[Your name]', inv = v('inv') || 'the invoice', amt = v('amt') || 'the amount due';
    var due = pd(v('due')), n = days(), job = v('job'), how = v('how'), by = pd(v('by'));
    var ref = 'invoice ' + inv + (job ? ' for ' + job : '') + ' (' + amt + ')';
    var duePart = due ? ' was due on ' + due : ' is now due';
    var late = n ? ' It is now ' + n + ' day' + (n === 1 ? '' : 's') + ' overdue.' : '';
    var pay = how ? ' You can pay by ' + how + '.' : '';
    var e = [], w;
    if (st === '1') {
      e = ['Subject: Friendly reminder – ' + inv, '', 'Hi ' + c + ',', '', 'I hope you are well. This is a friendly reminder that ' + ref + duePart + '.' + late + pay,
        '', 'If you have already paid, please ignore this message and accept my thanks. If not, could you let me know when I can expect the payment?', '', 'The invoice is attached again for your convenience.', '', 'Thank you,', me];
      w = 'Hi ' + c + ', a friendly reminder that ' + ref + duePart + '.' + late + ' Could you please confirm when it will be paid? Thank you. – ' + me;
    } else if (st === '2') {
      e = ['Subject: Payment overdue – ' + inv, '', 'Hi ' + c + ',', '', 'I am following up on ' + ref + ', which' + duePart + '.' + late + ' I have not yet received payment or a reply to my earlier message.' + pay,
        '', by ? 'Please arrange payment by ' + by + ', or let me know if there is a problem so we can find a solution.' : 'Please arrange payment this week, or let me know if there is a problem so we can find a solution.',
        '', 'The invoice is attached again.', '', 'Regards,', me];
      w = 'Hi ' + c + ', following up on ' + ref + '.' + late + ' Please pay ' + (by ? 'by ' + by : 'this week') + ' or tell me if there is a problem. – ' + me;
    } else {
      e = ['Subject: Final notice – ' + inv, '', 'Dear ' + c + ',', '', 'This is a final reminder about ' + ref + ', which' + duePart + '.' + late + ' Despite my earlier messages, the payment is still outstanding.' + pay,
        '', by ? 'If payment is not received by ' + by + ', I will have to pause further work and delivery until the balance is settled.' : 'If payment is not received soon, I will have to pause further work and delivery until the balance is settled.',
        '', 'I would much prefer to resolve this directly. Please reply today to confirm the payment date.', '', 'Sincerely,', me];
      w = 'Dear ' + c + ', final reminder: ' + ref + '.' + late + ' ' + (by ? 'Without payment by ' + by + ', I will have to pause work.' : 'Without payment I will have to pause work.') + ' Please reply today with the payment date. – ' + me;
    }
    return { e: e.join('\n').replace(/\s+\./g, '.'), w: w.replace(/\s+\./g, '.') };
  }
  function refresh() {
    var o = build(), n = days();
    $('lr-email').value = o.e; $('lr-wa').value = o.w; $('lr-days').textContent = n == null ? '–' : n;
  }
  document.querySelector('#lr-title').closest('section').addEventListener('input', NT.debounce(function (e) { if (e.target.tagName !== 'TEXTAREA') refresh(); }, 80));
  $('lr-copy-email').addEventListener('click', function () { NT.copy($('lr-email').value, $('lr-copy-email'), 'Copied!'); });
  $('lr-copy-wa').addEventListener('click', function () { NT.copy($('lr-wa').value, $('lr-copy-wa'), 'Copied!'); });
  $('lr-reset').addEventListener('click', function () { ids.forEach(function (k) { $('lr-' + k).value = defs[k]; }); refresh(); });
  refresh();
})();
