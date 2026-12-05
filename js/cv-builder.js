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


  // ---------- Dates, duration and "last updated" ----------
  var MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], NOW = new Date(), NOWM = NOW.getFullYear() * 12 + NOW.getMonth();
  function parseMonth(str, isEnd) {
    var t = String(str || '').trim().toLowerCase(); if (!t) return isEnd ? NOWM : null;
    if (/^(present|current|now|ongoing|today|till date|to date)$/.test(t)) return NOWM;
    var y = (t.match(/(19|20)\d{2}/) || [])[0]; if (!y) return null; y = +y;
    var mi = -1, m = t.match(/[a-z]{3,}/); if (m) mi = MONTHS.indexOf(m[0].slice(0, 3));
    if (mi < 0) { var n = t.match(/(^|\D)(\d{1,2})[\/\-.]\s*(19|20)\d{2}/); if (n && +n[2] >= 1 && +n[2] <= 12) mi = +n[2] - 1; }
    if (mi < 0) mi = isEnd ? 11 : 0;
    return Math.min(y * 12 + mi, NOWM);
  }
  function span(months) { var y = Math.floor(months / 12), m = months % 12, a = []; if (y) a.push(y + (y === 1 ? ' yr' : ' yrs')); if (m) a.push(m + (m === 1 ? ' mo' : ' mos')); return a.join(' ') || '1 mo'; }
  function entryMonths(o) { var a = parseMonth(o.d, false), b = parseMonth(o.e, true); return a != null && b != null && b >= a ? b - a + 1 : 0; }
  function totalExperience(exp) {
    var iv = exp.map(function (o) { var a = parseMonth(o.d, false), b = parseMonth(o.e, true); return a != null && b != null && b >= a ? [a, b] : null; }).filter(Boolean).sort(function (x, y) { return x[0] - y[0]; });
    var tot = 0, cur = null; iv.forEach(function (r) { if (!cur) cur = r.slice(); else if (r[0] <= cur[1] + 1) cur[1] = Math.max(cur[1], r[1]); else { tot += cur[1] - cur[0] + 1; cur = r.slice(); } }); if (cur) tot += cur[1] - cur[0] + 1; return tot;
  }
  function updatedText() { return 'Last updated: ' + NOW.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); }
  function showDur() { return $('cv-dur') && $('cv-dur').checked; }
  function showUpd() { return $('cv-upd') && $('cv-upd').checked; }

  // ---------- Role presets (sample wording; the user edits every line) ----------
  var PRESETS = {
    security: { title: 'Security Supervisor', summary: 'Security and operations professional with experience in site patrols, access control, incident reporting and team supervision. Calm under pressure, careful with records and used to working rotating shifts. Looking for a role where reliability and clear communication keep people and property safe.', skills: 'Access control, Patrol supervision, Incident reporting, CCTV monitoring, Emergency response, First aid, Shift scheduling, Team supervision, Report writing, Customer service', job: 'Security Supervisor', bullets: 'Supervised a team of 12 guards across three shifts and kept the duty roster filled with no uncovered shifts.\nWrote clear incident reports and reduced repeat incidents at the main gate by about 20% through better patrol routes.\nControlled visitor and vehicle access for a site with 300+ staff, keeping accurate entry logs.\nTrained new guards on emergency procedures, fire safety and visitor handling.' },
    design: { title: 'Graphic & Social Media Designer', summary: 'Graphic and social media designer who creates clear, on-brand posts, banners and print material for small businesses. Comfortable taking a brief, presenting options and delivering clean files on time. Strong eye for layout, colour and readable typography.', skills: 'Graphic design, Social media design, Logo design, Adobe Photoshop, Adobe Illustrator, Canva, Typography, Colour theory, Brand consistency, Client communication', job: 'Graphic & Social Media Designer', bullets: 'Designed 25+ social media posts per month for four local businesses, keeping colours and fonts consistent.\nCreated logos, flyers and menu cards from client briefs, delivering within the agreed deadline.\nIncreased engagement on a client page by about 30% in three months with a simple weekly content plan.\nPrepared print-ready and web-ready files and organised them in clearly named folders for easy handover.' },
    web: { title: 'Web & App Developer', summary: 'Web and app developer who builds responsive websites and simple applications with clean, maintainable code. Experienced in turning requirements into working features, fixing bugs and keeping pages fast and accessible. Enjoys learning new tools and working closely with designers and clients.', skills: 'HTML, CSS, JavaScript, React, Responsive design, REST APIs, Git, Debugging, Web performance, Accessibility', job: 'Web Developer', bullets: 'Built and launched 10+ responsive websites for small businesses, each passing basic mobile and accessibility checks.\nImproved page load time by about 40% by optimising images and removing unused scripts.\nIntegrated payment, contact form and map features using third-party APIs.\nUsed Git for version control and wrote short documentation so clients could update content themselves.' },
    data: { title: 'Data Entry & Excel Operator', summary: 'Accurate and organised data entry operator with strong Microsoft Excel skills. Experienced in entering, checking and cleaning large records, preparing simple reports and keeping files well structured. Works carefully, meets deadlines and keeps information confidential.', skills: 'Data entry, Microsoft Excel, VLOOKUP, Pivot tables, Data cleaning, Typing speed 50+ WPM, Microsoft Word, Record keeping, Attention to detail, Confidentiality', job: 'Data Entry Operator', bullets: 'Entered and verified 400+ records per day with an error rate below 1%.\nCleaned duplicate and inconsistent entries in Excel, saving the team several hours each week.\nBuilt pivot tables and simple charts for weekly sales summaries used by management.\nOrganised digital files with a clear naming system so documents could be found in under a minute.' },
    support: { title: 'Customer Support Representative', summary: 'Friendly and patient customer support representative with experience answering questions by phone, chat and email. Skilled at listening, solving problems calmly and following up until the customer is satisfied. Keeps clear notes and works well with sales and technical teams.', skills: 'Customer support, Live chat, Email support, Complaint handling, CRM software, Active listening, Problem solving, Product knowledge, Time management, Teamwork', job: 'Customer Support Representative', bullets: 'Handled 40+ customer chats and calls per day with a 95% satisfaction rating.\nResolved most queries on the first contact and escalated complex issues with clear written notes.\nWrote short help articles for common questions, which reduced repeat enquiries.\nTracked every case in the CRM so colleagues could continue a conversation without asking customers to repeat themselves.' }
  };

  // ---------- Draft auto-save (browser localStorage only; nothing is uploaded) ----------
  var KEY = 'noortools.cv.draft';
  function store() { try { return window.localStorage; } catch (e) { return null; } }
  function rawEntries(container) { return [].map.call(container.querySelectorAll('.cv-entry'), function (b) { var g = function (c) { return b.querySelector('.' + c).value; }; return { a: g('f-a'), b: g('f-b'), c: g('f-c'), d: g('f-d'), e: g('f-e'), f: g('f-f') }; }); }
  function raw() { return { name: $('cv-name').value, title: $('cv-title').value, email: $('cv-email').value, phone: $('cv-phone').value, loc: $('cv-loc').value, links: $('cv-links').value, summary: $('cv-summary').value, skills: $('cv-skills').value, certs: $('cv-certs').value, langs: $('cv-langs').value, exp: rawEntries(expList), edu: rawEntries(eduList), opts: { paper: $('cv-paper').value, size: $('cv-size').value, dur: showDur(), upd: showUpd() }, saved: Date.now() }; }
  function saveDraft() {
    var st = store(); if (!st) return;
    try { var r = raw(), empty = !(r.name || r.summary || r.skills || r.exp.some(function (o) { return o.a || o.f; })); if (empty) { st.removeItem(KEY); $('cv-saved').textContent = ''; return; } if ($('cv-autosave').checked) { st.setItem(KEY, JSON.stringify(r)); $('cv-saved').textContent = 'Draft saved in this browser at ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + '.'; } else { st.removeItem(KEY); $('cv-saved').textContent = 'Auto-save is off. Nothing is stored.'; } } catch (e) { $('cv-saved').textContent = 'This browser blocked saving. Your CV still works; download the PDF before you leave.'; }
  }
  function loadDraft() { var st = store(); if (!st) return null; try { var j = st.getItem(KEY); return j ? JSON.parse(j) : null; } catch (e) { return null; } }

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
  function dateRange(o) { var r = [o.d, o.e].filter(Boolean).join(' – '), m = showDur() ? entryMonths(o) : 0; return m && o.d ? r + ' (' + span(m) + ')' : r; }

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
    if (showUpd()) h += '<p class="cvp-upd">' + e(updatedText()) + '</p>';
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
    var tm = totalExperience(d.exp); $('cv-exp-total').textContent = tm ? 'Total work experience (overlaps counted once): ' + span(tm) + '.' : 'Add dates to your jobs (for example Mar 2022 – Present) to see your total experience.';
    var ul = $('cv-check'); ul.innerHTML = '';
    items.forEach(function (it) { var li = document.createElement('li'); li.className = it.ok ? 'ok' : 'todo'; li.textContent = it.t; ul.appendChild(li); });
  }

  var timer = null;
  function refresh() { clearTimeout(timer); timer = setTimeout(function () { var d = data(); preview(d); checklist(d); saveDraft(); }, 160); }
  document.querySelectorAll('#cv-form > .card-body input, #cv-form > .card-body textarea, #cv-form input[id^="cv-"], #cv-form textarea[id^="cv-"]').forEach(function (el) { el.addEventListener('input', refresh); });

  $('cv-add-exp').addEventListener('click', function () { if (expList.children.length >= MAX_EXP) { NT.say(status, 'warn', 'You can add up to ' + MAX_EXP + ' jobs. Keep the most relevant ones.'); return; } entry('exp'); refresh(); });
  $('cv-add-edu').addEventListener('click', function () { if (eduList.children.length >= MAX_EDU) { NT.say(status, 'warn', 'You can add up to ' + MAX_EDU + ' qualifications.'); return; } entry('edu'); refresh(); });

  function fill(d) {
    $('cv-name').value = d.name; $('cv-title').value = d.title; $('cv-email').value = d.email; $('cv-phone').value = d.phone; $('cv-loc').value = d.loc;
    $('cv-links').value = d.links; $('cv-summary').value = d.summary; $('cv-skills').value = d.skills; $('cv-certs').value = d.certs; $('cv-langs').value = d.langs;
    if (d.opts) { if (d.opts.paper) $('cv-paper').value = d.opts.paper; if (d.opts.size) $('cv-size').value = d.opts.size; $('cv-dur').checked = d.opts.dur !== false; $('cv-upd').checked = d.opts.upd !== false; }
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
    $('cv-preset').value = ''; var st = store(); try { if (st) st.removeItem(KEY); } catch (e) {}
    $('cv-saved').textContent = 'Everything was cleared and the saved draft was deleted from this browser.';
    NT.say(status, 'ok', 'The form was reset and your saved draft was deleted from this browser.');
  });

  // ---------- Presets ----------
  $('cv-preset-apply').addEventListener('click', function () {
    var p = PRESETS[$('cv-preset').value]; if (!p) { NT.say(status, 'warn', 'Choose a role first.'); return; }
    var hasText = $('cv-summary').value.trim() || $('cv-skills').value.trim();
    if (hasText && !window.confirm('This replaces your current job title, summary, skills and the first job\'s title and bullet points with the sample wording. Continue?')) return;
    $('cv-title').value = p.title; $('cv-summary').value = p.summary; $('cv-skills').value = p.skills;
    var first = expList.querySelector('.cv-entry'); if (!first) { entry('exp'); first = expList.querySelector('.cv-entry'); }
    first.querySelector('.f-a').value = p.job; first.querySelector('.f-f').value = p.bullets;
    refresh(); NT.say(status, 'info', 'Sample wording loaded. Please edit every line so it matches your real experience, numbers and skills. Employers expect your own words.');
  });

  // ---------- Auto-clean contact fields ----------
  function tidyName(v) { v = v.replace(/\s+/g, ' ').trim(); return (v === v.toLowerCase() || v === v.toUpperCase()) && /[a-z]/i.test(v) ? v.toLowerCase().replace(/(^|[\s'-])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); }) : v; }
  var clean = {
    'cv-name': tidyName,
    'cv-email': function (v) { return v.replace(/\s+/g, '').toLowerCase(); },
    'cv-phone': function (v) { v = v.replace(/[^\d+()\-\s]/g, '').replace(/\s+/g, ' ').trim(); if (/^00/.test(v)) v = '+' + v.slice(2); return v; },
    'cv-loc': function (v) { return v.replace(/\s+/g, ' ').replace(/\s*,\s*/g, ', ').trim(); },
    'cv-links': function (v) { return v.split(/\r?\n/).map(function (l) { return l.trim().replace(/\s+/g, '').replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, ''); }).filter(Boolean).join('\n'); }
  };
  Object.keys(clean).forEach(function (id) { $(id).addEventListener('blur', function () { var v = clean[id]($(id).value); if (v !== $(id).value) { $(id).value = v; refresh(); } }); });

  // ---------- Options ----------
  ['cv-autosave', 'cv-dur', 'cv-upd', 'cv-paper', 'cv-size'].forEach(function (id) { $(id).addEventListener('change', refresh); });
  $('cv-print').addEventListener('click', function () { var d = data(); preview(d); window.print(); });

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
    if (showUpd()) { y += fs * 0.8; doc.setTextColor(110); para(updatedText(), { size: fs - 2 }); doc.setTextColor(0); }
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

  var draft = loadDraft();
  if (draft && (draft.name || draft.summary || (draft.exp && draft.exp.some(function (o) { return o.a || o.f; })))) {
    fill(draft); $('cv-saved').textContent = 'Your last draft was restored from this browser. Use Reset / Clear all to delete it.';
  } else { entry('exp'); entry('edu'); refresh(); }
})();
