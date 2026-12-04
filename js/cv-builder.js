/* ATS CV Builder – single-column, text-based CV with live preview, a health checklist and PDF export (jsPDF). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var status = $('cv-status'), expList = $('cv-exp'), eduList = $('cv-edu');
  var MAX_EXP = 6, MAX_EDU = 4;

  function lines(s) {
    return String(s || '').split(/\r?\n/).map(function (l) { return l.replace(/^[\s\-•*]+/, '').trim(); }).filter(Boolean);
  }
  function list(s) {
    return String(s || '').split(/[\n,;]+/).map(function (l) { return l.trim(); }).filter(Boolean);
  }

  // ---------- Dynamic entries ----------
  function entry(kind, v) {
    v = v || {};
    var box = document.createElement('div');
    box.className = 'cv-entry';
    var isExp = kind === 'exp';
    box.innerHTML =
      '<div class="form-grid">' +
      '<div class="field"><label>' + (isExp ? 'Job title' : 'Degree / qualification') + '<input type="text" class="f-a" maxlength="90"></label></div>' +
      '<div class="field"><label>' + (isExp ? 'Company' : 'Institution') + '<input type="text" class="f-b" maxlength="90"></label></div>' +
      '<div class="field"><label>Location <span class="hint">(optional)</span><input type="text" class="f-c" maxlength="60"></label></div>' +
      '<div class="field"><label>Start <span class="hint">(e.g. Jan 2022)</span><input type="text" class="f-d" maxlength="20"></label></div>' +
      '<div class="field"><label>End <span class="hint">(e.g. Present)</span><input type="text" class="f-e" maxlength="20"></label></div></div>' +
      '<div class="field" style="margin-top:10px"><label>' + (isExp ? 'Achievements and responsibilities <span class="hint">(one per line)</span>' : 'Details <span class="hint">(optional, one per line: grade, thesis, honours)</span>') + '<textarea class="f-f" style="min-height:' + (isExp ? 110 : 60) + 'px"></textarea></label></div>' +
      '<div class="btn-row"><button type="button" class="btn small ghost">Remove this ' + (isExp ? 'job' : 'qualification') + '</button></div>';
    var map = { 'f-a': v.a, 'f-b': v.b, 'f-c': v.c, 'f-d': v.d, 'f-e': v.e, 'f-f': v.f };
    Object.keys(map).forEach(function (k) { box.querySelector('.' + k).value = map[k] || ''; });
    box.querySelector('button').addEventListener('click', function () { box.remove(); refresh(); });
    box.addEventListener('input', refresh);
    (isExp ? expList : eduList).appendChild(box);
  }
  function readEntries(container) {
    var out = [];
    container.querySelectorAll('.cv-entry').forEach(function (b) {
      var g = function (c) { return b.querySelector('.' + c).value.trim(); };
      var o = { a: g('f-a'), b: g('f-b'), c: g('f-c'), d: g('f-d'), e: g('f-e'), f: lines(b.querySelector('.f-f').value) };
      if (o.a || o.b || o.f.length) out.push(o);
    });
    return out;
  }

  function data() {
    return {
      name: $('cv-name').value.trim(), title: $('cv-title').value.trim(), email: $('cv-email').value.trim(), phone: $('cv-phone').value.trim(),
      loc: $('cv-loc').value.trim(), links: lines($('cv-links').value).slice(0, 3), summary: $('cv-summary').value.trim(),
      exp: readEntries(expList), edu: readEntries(eduList), skills: list($('cv-skills').value), certs: lines($('cv-certs').value), langs: list($('cv-langs').value)
    };
  }
  function contactParts(d) { return [d.email, d.phone, d.loc].concat(d.links).filter(Boolean); }
  function dateRange(o) { return [o.d, o.e].filter(Boolean).join(' – '); }

  // ---------- Live preview ----------
  function preview(d) {
    var e = NT.esc, h = '';
    if (!d.name && !d.summary && !d.exp.length && !d.edu.length && !d.skills.length) { $('cv-preview').innerHTML = '<p class="hint" style="text-align:center;margin:40px 0">Your CV preview appears here as you type.</p>'; return; }
    h += '<h3 class="cvp-name">' + e(d.name || 'Your Name') + '</h3>';
    if (d.title) h += '<p class="cvp-title">' + e(d.title) + '</p>';
    var cp = contactParts(d); if (cp.length) h += '<p class="cvp-contact">' + cp.map(e).join(' | ') + '</p>';
    if (d.summary) h += '<h4>Professional Summary</h4><p>' + e(d.summary) + '</p>';
    if (d.exp.length) {
      h += '<h4>Work Experience</h4>';
      d.exp.forEach(function (o) {
        h += '<div class="cvp-row"><strong>' + e(o.a) + '</strong><span>' + e(dateRange(o)) + '</span></div>';
        var sub = [o.b, o.c].filter(Boolean).join(', '); if (sub) h += '<p class="cvp-sub">' + e(sub) + '</p>';
        if (o.f.length) h += '<ul>' + o.f.map(function (b) { return '<li>' + e(b) + '</li>'; }).join('') + '</ul>';
      });
    }
    if (d.edu.length) {
      h += '<h4>Education</h4>';
      d.edu.forEach(function (o) {
        h += '<div class="cvp-row"><strong>' + e(o.a) + '</strong><span>' + e(dateRange(o)) + '</span></div>';
        var sub = [o.b, o.c].filter(Boolean).join(', '); if (sub) h += '<p class="cvp-sub">' + e(sub) + '</p>';
        if (o.f.length) h += '<ul>' + o.f.map(function (b) { return '<li>' + e(b) + '</li>'; }).join('') + '</ul>';
      });
    }
    if (d.skills.length) h += '<h4>Skills</h4><p>' + d.skills.map(e).join(', ') + '</p>';
    if (d.certs.length) h += '<h4>Certifications</h4><ul>' + d.certs.map(function (c) { return '<li>' + e(c) + '</li>'; }).join('') + '</ul>';
    if (d.langs.length) h += '<h4>Languages</h4><p>' + d.langs.map(e).join(', ') + '</p>';
    $('cv-preview').innerHTML = h;
  }

  // ---------- Health checklist (guidance only) ----------
  function words(s) { return (String(s).match(/\S+/g) || []).length; }
  function checklist(d) {
    var items = [];
    var add = function (ok, good, bad) { items.push({ ok: ok, t: ok ? good : bad }); };
    add(!!d.name && !!d.title, 'Name and target job title are present.', 'Add your name and a target job title (for example "Accountant").');
    add(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email), 'Email address looks valid.', 'Add a valid email address.');
    add(d.phone.replace(/\D/g, '').length >= 7, 'Phone number is present.', 'Add a phone number with the country code.');
    var sw = words(d.summary);
    add(sw >= 25 && sw <= 90, 'Summary length is good (' + sw + ' words).', 'Write a summary of about 3 to 4 lines (25–90 words)' + (sw ? ' – yours is ' + sw + ' words.' : '.'));
    var bullets = d.exp.reduce(function (s, o) { return s.concat(o.f); }, []);
    add(d.exp.length > 0 && d.exp.every(function (o) { return o.f.length >= 2; }), 'Each job has at least two bullet points.', 'Add at least two bullet points to every job.');
    var withNum = bullets.filter(function (b) { return /\d/.test(b); }).length;
    add(withNum >= 2, 'Some bullet points include numbers or results (' + withNum + ').', 'Add numbers to at least two bullets (percentages, amounts, team size, time saved).');
    add(d.skills.length >= 6, 'Skills list has ' + d.skills.length + ' items.', 'List at least 6 relevant skills, using the same wording as the job advert.');
    add(d.edu.length > 0, 'Education section is present.', 'Add your education or training.');
    var wc = words([d.summary, bullets.join(' '), d.skills.join(' '), d.certs.join(' ')].join(' '));
    add(wc <= 750, 'Length is reasonable (about ' + wc + ' words of content).', 'Your CV is long (about ' + wc + ' words). Most CVs fit on one or two pages.');
    var ul = $('cv-check'); ul.innerHTML = '';
    items.forEach(function (it) { var li = document.createElement('li'); li.className = it.ok ? 'ok' : 'todo'; li.textContent = it.t; ul.appendChild(li); });
  }

  var timer = null;
  function refresh() { clearTimeout(timer); timer = setTimeout(function () { var d = data(); preview(d); checklist(d); }, 120); }
  document.querySelectorAll('#cv-form > .card-body input, #cv-form > .card-body textarea, #cv-form input[id^="cv-"], #cv-form textarea[id^="cv-"]').forEach(function (el) { el.addEventListener('input', refresh); });

  $('cv-add-exp').addEventListener('click', function () { if (expList.children.length >= MAX_EXP) { NT.say(status, 'warn', 'You can add up to ' + MAX_EXP + ' jobs. Keep the most relevant ones.'); return; } entry('exp'); refresh(); });
  $('cv-add-edu').addEventListener('click', function () { if (eduList.children.length >= MAX_EDU) { NT.say(status, 'warn', 'You can add up to ' + MAX_EDU + ' qualifications.'); return; } entry('edu'); refresh(); });

  function fill(d) {
    $('cv-name').value = d.name; $('cv-title').value = d.title; $('cv-email').value = d.email; $('cv-phone').value = d.phone; $('cv-loc').value = d.loc;
    $('cv-links').value = d.links; $('cv-summary').value = d.summary; $('cv-skills').value = d.skills; $('cv-certs').value = d.certs; $('cv-langs').value = d.langs;
    expList.innerHTML = ''; eduList.innerHTML = '';
    d.exp.forEach(function (o) { entry('exp', o); }); d.edu.forEach(function (o) { entry('edu', o); });
    refresh();
  }
  $('cv-sample').addEventListener('click', function () {
    fill({
      name: 'Alex Morgan', title: 'Customer Support Specialist', email: 'alex.morgan@example.com', phone: '+1 555 010 0199', loc: 'Austin, Texas, USA',
      links: 'linkedin.com/in/alex-morgan-sample', summary: 'Customer support specialist with 5 years of experience resolving technical and billing questions for online shoppers. Known for fast, friendly answers and for turning repeated questions into clear help articles. Comfortable with live chat, email and phone support.',
      skills: 'Customer support, Live chat, Zendesk, Troubleshooting, Knowledge base writing, Conflict resolution, Microsoft Excel',
      certs: 'Customer Service Fundamentals (online course), 2023', langs: 'English (native), Spanish (conversational)',
      exp: [{ a: 'Customer Support Specialist', b: 'Brightmart Online Store', c: 'Austin, TX', d: 'Mar 2022', e: 'Present', f: 'Resolved an average of 45 tickets per day with a 96% customer satisfaction score.\nWrote 30 help-centre articles that reduced repeat questions by 18%.\nTrained 6 new team members on the ticketing system and escalation process.' },
        { a: 'Support Agent', b: 'ClearPath Telecom', c: 'Austin, TX', d: 'Jun 2020', e: 'Feb 2022', f: 'Handled 60+ calls and chats per day while keeping average response time under 2 minutes.\nIdentified a billing error pattern that saved the company about $12,000 in refunds.' }],
      edu: [{ a: 'Bachelor of Business Administration', b: 'State University', c: '', d: '2016', e: '2020', f: '' }]
    });
    NT.say(status, 'info', 'Sample data loaded. Replace it with your own details, or press "Clear form" to start empty.');
  });
  $('cv-clear').addEventListener('click', function () {
    fill({ name: '', title: '', email: '', phone: '', loc: '', links: '', summary: '', skills: '', certs: '', langs: '', exp: [{}], edu: [{}] });
    NT.clear(status);
  });

  // ---------- PDF ----------
  function buildPDF(d, opt) {
    var jsPDF = window.jspdf.jsPDF, doc = new jsPDF({ unit: 'pt', format: opt.paper });
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 46, y = M, fs = opt.size, lh = fs * 1.32, S = NT.pdfSafe;
    var maxW = W - 2 * M;
    function need(h) { if (y + h > H - M + 4) { doc.addPage(); y = M; } }
    function para(text, o) {
      o = o || {};
      doc.setFont('helvetica', o.style || 'normal'); doc.setFontSize(o.size || fs);
      var x = M + (o.indent || 0), ls = doc.splitTextToSize(S(text), maxW - (o.indent || 0)), step = (o.size || fs) * 1.32;
      ls.forEach(function (l) { need(step); doc.text(l, x, y + (o.size || fs) * 0.9, o.align ? { align: o.align, maxWidth: maxW } : undefined); y += step; });
    }
    function heading(t) {
      need(fs * 3); y += fs * 0.5;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(fs + 1); doc.setTextColor(0);
      doc.text(S(t.toUpperCase()), M, y + fs); y += fs * 1.4;
      doc.setDrawColor(90); doc.setLineWidth(0.6); doc.line(M, y, W - M, y); y += fs * 0.6;
    }
    function row(left, right) {
      need(lh);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(fs);
      var rt = S(right || ''), rw = rt ? doc.getTextWidth(rt) + 8 : 0;
      var ll = doc.splitTextToSize(S(left), maxW - rw);
      doc.text(ll[0] || '', M, y + fs * 0.9);
      if (rt) { doc.setFont('helvetica', 'normal'); doc.text(rt, W - M, y + fs * 0.9, { align: 'right' }); }
      y += lh;
      for (var i = 1; i < ll.length; i++) { need(lh); doc.setFont('helvetica', 'bold'); doc.text(ll[i], M, y + fs * 0.9); y += lh; }
    }
    function bullets(arr) {
      arr.forEach(function (b) {
        doc.setFont('helvetica', 'normal'); doc.setFontSize(fs);
        var ls = doc.splitTextToSize(S(b), maxW - 14);
        ls.forEach(function (l, i) { need(lh); if (i === 0) doc.text('•', M + 3, y + fs * 0.9); doc.text(l, M + 14, y + fs * 0.9); y += lh; });
      });
    }
    doc.setTextColor(0);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(fs + 11);
    doc.text(S(d.name || 'Your Name'), M, y + fs + 8); y += fs + 16;
    if (d.title) { para(d.title, { style: 'bold', size: fs + 1.5 }); }
    var cp = contactParts(d); if (cp.length) para(cp.join(' | '), { size: fs - 0.5 });
    y += 2;
    if (d.summary) { heading('Professional Summary'); para(d.summary); }
    if (d.exp.length) {
      heading('Work Experience');
      d.exp.forEach(function (o) {
        row(o.a || o.b, dateRange(o));
        var sub = [o.a ? o.b : '', o.c].filter(Boolean).join(', '); if (sub) para(sub, { style: 'italic' });
        bullets(o.f); y += fs * 0.5;
      });
    }
    if (d.edu.length) {
      heading('Education');
      d.edu.forEach(function (o) {
        row(o.a || o.b, dateRange(o));
        var sub = [o.a ? o.b : '', o.c].filter(Boolean).join(', '); if (sub) para(sub, { style: 'italic' });
        bullets(o.f); y += fs * 0.4;
      });
    }
    if (d.skills.length) { heading('Skills'); para(d.skills.join(', ')); }
    if (d.certs.length) { heading('Certifications'); bullets(d.certs); }
    if (d.langs.length) { heading('Languages'); para(d.langs.join(', ')); }
    return doc;
  }

  $('cv-make').addEventListener('click', function () {
    NT.clear(status);
    if (!NT.needLib(window.jspdf && window.jspdf.jsPDF, status, 'jsPDF')) return;
    var d = data();
    if (!d.name) { NT.say(status, 'err', 'Please enter your full name first.'); $('cv-name').focus(); return; }
    if (!d.exp.length && !d.edu.length && !d.summary) { NT.say(status, 'err', 'Add at least a summary, one job or one qualification.'); return; }
    NT.lost = 0;
    var doc = buildPDF(d, { paper: $('cv-paper').value, size: parseFloat($('cv-size').value) });
    var pages = doc.getNumberOfPages();
    var fname = (d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my') + '-cv.pdf';
    NT.download(doc.output('blob'), fname);
    var msg = 'Your CV has been created (' + pages + ' page' + (pages > 1 ? 's' : '') + ') and downloaded.';
    if (pages > 2) msg += ' It is longer than two pages. Consider shortening older jobs.';
    if (NT.lost) msg += ' Some characters outside the standard PDF font were replaced with "?". Use English letters for the best ATS result.';
    NT.say(status, NT.lost || pages > 2 ? 'warn' : 'ok', msg);
  });

  entry('exp'); entry('edu'); refresh();
})();
