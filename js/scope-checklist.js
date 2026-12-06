(function () {
  'use strict';
  var $ = NT.$, EX = {
    logo: { inc: '3 initial logo concepts\nOne chosen concept refined\nFinal files in PNG, SVG and PDF\nA simple colour and font note', out: 'Business cards, letterheads or packaging\nFull brand guidelines document\nExtra concepts after one is chosen\nTrademark search or registration', cl: 'Business name and tagline\nColour preferences and examples they like\nFeedback within 3 working days', acc: 'The client approves the final files by email.' },
    web: { inc: 'Up to 5 pages: Home, About, Services, Gallery, Contact\nMobile-friendly layout\nContact form connected to the client email\nBasic on-page titles and descriptions\nOne short training call', out: 'Writing all page text and taking photos\nOnline shop or payments\nHosting and domain fees\nOngoing maintenance after launch', cl: 'All text and images before the build starts\nAccess to domain and hosting\nOne person who gives final feedback', acc: 'The client checks the live site and confirms by email within 5 working days.' },
    social: { inc: '12 designed posts per month\nCaption suggestions for each post\nOne content calendar at the start of the month\nFinal files in the correct sizes', out: 'Posting and replying to comments\nPaid advertising and budgets\nPhotography or video shooting\nMore than 12 posts per month', cl: 'Product photos and offers by the 25th of each month\nApproval of the calendar within 2 working days', acc: 'Posts are approved by message. Silence for 3 days counts as approval.' },
    video: { inc: 'Edit of up to 3 minutes from supplied footage\nColour correction and basic sound clean-up\nSubtitles in one language\nOne export for web and one for mobile', out: 'Filming or travel\nMotion graphics and animation\nMusic licensing\nSubtitles in extra languages', cl: 'All footage and logos in one shared folder\nAny music or style references', acc: 'The client signs off the final video by email.' }
  };
  function lines(v) { return v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function ul(a) { return a.length ? '<ul>' + a.map(function (x) { return '<li>' + NT.esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="hint">Nothing listed yet.</p>'; }
  function render() {
    var h = '<h4 class="doc-title">PROJECT SCOPE</h4><p><strong>' + (NT.esc($('sc-name').value) || 'Project name') + '</strong>' + ($('sc-client').value ? ' for ' + NT.esc($('sc-client').value) : '') + '</p>';
    h += '<h5>Included deliverables</h5>' + ul(lines($('sc-in').value)) + '<h5>Not included</h5>' + ul(lines($('sc-out').value));
    h += '<h5>Revisions</h5><p>' + (+$('sc-rev').value || 0) + ' round' + ((+$('sc-rev').value) === 1 ? '' : 's') + ' of revisions are included. A round is one consolidated set of feedback. Changes after approval, or requests outside this scope, are quoted separately.</p>';
    if (lines($('sc-client-do').value).length) h += '<h5>What we need from the client</h5>' + ul(lines($('sc-client-do').value));
    if ($('sc-accept').value.trim()) h += '<h5>Acceptance</h5><p>' + NT.esc($('sc-accept').value) + '</p>'; $('sc-doc').innerHTML = h;
  }
  function text() { var l = ['PROJECT SCOPE – ' + ($('sc-name').value || 'Project') + ($('sc-client').value ? ' (' + $('sc-client').value + ')' : ''), '', 'INCLUDED']; lines($('sc-in').value).forEach(function (x) { l.push('- ' + x); }); l.push('', 'NOT INCLUDED'); lines($('sc-out').value).forEach(function (x) { l.push('- ' + x); }); l.push('', 'REVISIONS: ' + $('sc-rev').value + ' round(s) included.'); if (lines($('sc-client-do').value).length) { l.push('', 'CLIENT PROVIDES'); lines($('sc-client-do').value).forEach(function (x) { l.push('- ' + x); }); } if ($('sc-accept').value.trim()) l.push('', 'ACCEPTANCE: ' + $('sc-accept').value.trim()); return l.join('\n'); }
  $('sc-example').addEventListener('change', function () { var e = EX[$('sc-example').value]; if (e) { $('sc-in').value = e.inc; $('sc-out').value = e.out; $('sc-client-do').value = e.cl; $('sc-accept').value = e.acc; } render(); });
  $('sc-title').closest('section').addEventListener('input', NT.debounce(render, 60));
  $('sc-copy').addEventListener('click', function () { NT.copy(text(), $('sc-copy')); }); $('sc-print').addEventListener('click', function () { render(); window.print(); });
  $('sc-reset').addEventListener('click', function () { ['sc-name', 'sc-client', 'sc-in', 'sc-out', 'sc-client-do', 'sc-accept'].forEach(function (i) { $(i).value = ''; }); $('sc-example').value = ''; $('sc-rev').value = 2; render(); });
  render();
})();
