/* Text, SEO and social utilities. The page config selects the mode. Everything runs in the browser. */
(function () {
  'use strict';
  var cfg = NT.cfg(); if (!cfg) return; var U = NT.ui, esc = NT.esc, M = {};
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function glen(s) { return Array.from(String(s || '')).length; }
  function cap(w) { return w ? w.charAt(0).toUpperCase() + w.slice(1) : w; }
  function tagify(s) { return String(s).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean).map(cap).join(''); }

  M.hashtags = function () {
    return U.tool({ key: 'hashtags', button: 'Build hashtag sets', mono: false,
      inputs: [{ id: 'kw', label: 'Keywords (one per line or separated by commas)', type: 'textarea', ph: 'fruit cake\nhome bakery\nbirthday cake', h: 110 }, { id: 'place', label: 'City or area (optional)', opt: true, ph: 'e.g. Lahore' }, { id: 'brand', label: 'Brand name (optional)', opt: true, ph: 'e.g. SweetBites' }, { id: 'max', label: 'Maximum tags per set', type: 'select', opts: ['5', '10', '15', '30'], def: '10' }],
      sample: { kw: 'fruit cake\nhome bakery\nbirthday cake', place: 'Lahore', brand: 'SweetBites', max: '10' },
      run: function (v) {
        var kws = String(v.kw).split(/[\n,]+/).map(function (x) { return x.trim(); }).filter(Boolean); if (!kws.length) return { msg: ['info', 'Type at least one keyword.'] };
        var max = +v.max, place = tagify(v.place), brand = tagify(v.brand), seen = {};
        function uniq(a) { return a.filter(function (t) { var k = t.toLowerCase(); if (seen[k] || t.length < 3 || t.length > 40) return false; seen[k] = 1; return true; }).slice(0, max); }
        var one = kws.map(function (k) { return '#' + tagify(k); });
        var niche = [], broad = [], local = [];
        kws.forEach(function (k) { var t = tagify(k); niche.push('#' + t); niche.push('#' + t + 'Lover'); niche.push('#' + t + 'Ideas'); niche.push('#Best' + t); });
        kws.forEach(function (k) { k.split(/\s+/).forEach(function (w) { if (w.length > 3) broad.push('#' + tagify(w)); }); });
        if (place) kws.forEach(function (k) { local.push('#' + tagify(k) + place); local.push('#' + place + tagify(k)); }); if (place) local.push('#' + place, '#' + place + 'Food', '#' + place + 'Shopping');
        if (brand) niche.unshift('#' + brand);
        var A = uniq(niche), B = uniq(broad), C = uniq(local), all = A.concat(B, C);
        var t = 'NICHE SET\n' + A.join(' ') + '\n\nBROAD SET\n' + B.join(' ') + (C.length ? '\n\nLOCAL SET\n' + C.join(' ') : '');
        return { text: t, rows: 220, copy: t, stats: [['Tags', all.length], ['Niche', A.length], ['Broad', B.length], ['Local', C.length]], msg: all.length > 30 ? ['warn', 'Use fewer than 30 hashtags on one post. Pick the most relevant.'] : ['ok', 'Built from your own words. Check each tag in the app to see if it fits before you use it.'] };
      } });
  };

  M.bio = function () {
    var LIM = { 'Instagram bio (150)': 150, 'TikTok bio (80)': 80, 'X / Twitter bio (160)': 160, 'Facebook intro (101)': 101, 'LinkedIn headline (220)': 220, 'WhatsApp Business about (139)': 139, 'YouTube channel description (1000)': 1000 };
    return U.tool({ key: 'bio', button: 'Format bio', mono: false,
      inputs: [{ id: 'plat', label: 'Platform', type: 'select', opts: Object.keys(LIM), def: 'Instagram bio (150)' }, { id: 'txt', label: 'Bio lines (one idea per line)', type: 'textarea', ph: 'Home bakery in Lahore\nFresh cakes every day\nOrders on WhatsApp', h: 110 }, { id: 'sep', label: 'Join lines with', type: 'select', opts: [['\n', 'New lines'], [' | ', 'Vertical bar |'], [' • ', 'Bullet •'], [' · ', 'Middle dot ·']], def: '\n' }, { id: 'pre', label: 'Start each line with', type: 'select', opts: [['', 'Nothing'], ['✔ ', '✔ tick'], ['📍 ', '📍 pin'], ['📞 ', '📞 phone'], ['➤ ', '➤ arrow']], def: '' }],
      sample: { plat: 'Instagram bio (150)', txt: 'Home bakery in Lahore\nFresh cakes every day\nOrders on WhatsApp 0300-1234567', sep: '\n', pre: '' },
      run: function (v) {
        var L = lines(v.txt); if (!L.length) return { msg: ['info', 'Type your bio lines above.'] };
        var out = L.map(function (l) { return v.pre + l; }).join(v.sep), n = glen(out), lim = LIM[v.plat], over = n - lim;
        return { text: out, rows: 130, copy: out, stats: [['Characters', n + ' / ' + lim, over > 0 ? 'red' : 'main'], ['Left', Math.max(0, -over)]], msg: over > 0 ? ['warn', 'Over the limit by ' + over + ' characters. Shorten a line or use a separator instead of new lines.'] : ['ok', 'Fits the limit. Platform limits can change, so check in the app.'] };
      } });
  };

  M.ytags = function () {
    var STOP = 'a an the and or of for to in on at with is are how what why your my our you i it this that from by as be can will do does'.split(' ');
    return U.tool({ key: 'ytags', button: 'Make tags', mono: false,
      inputs: [{ id: 'title', label: 'Video title', ph: 'e.g. How to bake a fruit cake at home', wide: true }, { id: 'kw', label: 'Extra keywords (one per line or comma separated)', type: 'textarea', ph: 'fruit cake recipe\nhome baking', h: 90, opt: true }, { id: 'year', label: 'Add the current year to some tags', type: 'checkbox', def: true }],
      sample: { title: 'How to bake a fruit cake at home', kw: 'fruit cake recipe\nhome baking\neasy cake', year: true },
      run: function (v) {
        var title = v.title.trim(); if (!title) return { msg: ['info', 'Type your video title.'] };
        var words = title.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean), key = words.filter(function (w) { return STOP.indexOf(w) < 0; }), yr = new Date().getFullYear();
        var c = [title.toLowerCase(), key.join(' ')]; for (var i = 0; i + 1 < key.length; i++) { c.push(key[i] + ' ' + key[i + 1]); if (i + 2 < key.length) c.push(key[i] + ' ' + key[i + 1] + ' ' + key[i + 2]); }
        String(v.kw).split(/[\n,]+/).map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean).forEach(function (k) { c.push(k); c.push('how to ' + k); c.push(k + ' tutorial'); c.push(k + ' for beginners'); if (v.year) c.push(k + ' ' + yr); });
        key.slice(0, 3).forEach(function (k) { c.push(k); });
        if (v.year) c.push(key.join(' ') + ' ' + yr);
        var seen = {}, tags = [], total = 0;
        c.forEach(function (t) { t = t.trim(); if (!t || t.length < 3 || seen[t]) return; var add = t.length + (tags.length ? 1 : 0); if (total + add > 500) return; seen[t] = 1; tags.push(t); total += add; });
        var s = tags.join(', ');
        return { text: s, rows: 150, copy: s, stats: [['Tags', tags.length], ['Characters', total + ' / 500', total >= 480 ? 'amb' : 'main']], msg: ['ok', 'Put your most important tag first. Tags help only a little; the title, thumbnail and description matter more.'] };
      } });
  };

  function parseTime(s) { var m = String(s).match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/); if (!m) return null; return (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]); }
  function fmtTime(sec, long) { var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (h || long ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  M.chapters = function () {
    return U.tool({ key: 'chapters', button: 'Format chapters', mono: true,
      inputs: [{ id: 'txt', label: 'Chapters (time then title, one per line)', type: 'textarea', ph: '0:00 Introduction\n1:30 Ingredients\n4:10 Baking', h: 160 }, { id: 'shift', label: 'Shift all times by (seconds, optional)', type: 'number', def: 0, opt: true }],
      sample: { txt: '0:00 Introduction\n1:30 Ingredients\n04:10 - Mixing the batter\n9:45 | Baking and timing\n12:20 Decorating', shift: 0 },
      run: function (v) {
        var L = lines(v.txt), rows = [], bad = [];
        L.forEach(function (l, i) { var m = l.match(/^(\d+(?::\d{1,2}){1,2})\s*[-–|:.)]*\s*(.+)$/); var t = m ? parseTime(m[1].length <= 5 && m[1].split(':').length === 2 ? m[1] : m[1]) : null; if (!m || t == null) { bad.push('Line ' + (i + 1)); return; } rows.push({ t: t + (+v.shift || 0), title: m[2].trim() }); });
        if (!rows.length) return { msg: ['err', 'No chapters found. Start each line with a time like 0:00.'] };
        rows.sort(function (a, b) { return a.t - b.t; }); rows = rows.map(function (r) { return { t: Math.max(0, r.t), title: r.title }; });
        var long = rows.some(function (r) { return r.t >= 3600; }), problems = [];
        if (rows[0].t !== 0) problems.push('The first chapter should start at 0:00.'); if (rows.length < 3) problems.push('YouTube needs at least 3 chapters.');
        for (var i = 1; i < rows.length; i++) if (rows[i].t - rows[i - 1].t < 10) problems.push('Chapters at ' + fmtTime(rows[i - 1].t, long) + ' and ' + fmtTime(rows[i].t, long) + ' are less than 10 seconds apart.');
        if (bad.length) problems.push(bad.join(', ') + ' did not start with a time and were skipped.');
        var t = rows.map(function (r) { return fmtTime(r.t, long) + ' ' + r.title; }).join('\n');
        return { text: t, rows: 160, copy: t, stats: [['Chapters', rows.length, rows.length >= 3 ? 'main' : 'red'], ['Starts at 0:00', rows[0].t === 0 ? 'Yes' : 'No', rows[0].t === 0 ? '' : 'red']], msg: problems.length ? ['warn', problems.join(' ')] : ['ok', 'Paste this into your video description. Chapters work when the list starts at 0:00, has three or more entries, and each lasts at least 10 seconds.'] };
      } });
  };

  function parseCues(s) {
    var txt = String(s).replace(/\r/g, '').replace(/^﻿/, '').replace(/^WEBVTT[^\n]*\n+/, ''), cues = [];
    txt.split(/\n{2,}/).forEach(function (b) { var l = b.split('\n').filter(function (x) { return x.length; }); var i = l.findIndex(function (x) { return /-->/.test(x); }); if (i < 0) return; var m = l[i].match(/(\d+:)?(\d+):(\d+)[.,](\d+)\s*-->\s*(\d+:)?(\d+):(\d+)[.,](\d+)/); if (!m) return; var a = ((+(m[1] || '0:').replace(':', '')) * 3600 + (+m[2]) * 60 + (+m[3])) * 1000 + +(m[4] + '00').slice(0, 3), z = ((+(m[5] || '0:').replace(':', '')) * 3600 + (+m[6]) * 60 + (+m[7])) * 1000 + +(m[8] + '00').slice(0, 3); cues.push({ a: a, z: z, t: l.slice(i + 1).join('\n') }); });
    return cues;
  }
  function ts(ms, vtt) { ms = Math.max(0, Math.round(ms)); var h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), s = Math.floor(ms % 60000 / 1000), x = ms % 1000; function p(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; } return p(h, 2) + ':' + p(m, 2) + ':' + p(s, 2) + (vtt ? '.' : ',') + p(x, 3); }
  function wrapLine(t, max) { if (!max) return t; return t.split('\n').map(function (l) { var w = l.split(/\s+/), r = [], cur = ''; w.forEach(function (x) { if ((cur + ' ' + x).trim().length > max && cur) { r.push(cur); cur = x; } else cur = (cur + ' ' + x).trim(); }); if (cur) r.push(cur); return r.join('\n'); }).join('\n'); }
  M.subs = function () {
    return U.tool({ key: 'subs', button: 'Convert', mono: true, print: false,
      download: { btn: 'Download file', name: function (v) { return 'subtitles.' + (v.fmt === 'vtt' ? 'vtt' : 'srt'); }, mime: 'text/plain' },
      inputs: [{ id: 'src', label: 'Paste your SRT or VTT subtitles', type: 'textarea', ph: '1\n00:00:01,000 --> 00:00:03,500\nHello and welcome', h: 180 }, { id: 'fmt', label: 'Output format', type: 'select', opts: [['srt', 'SRT (.srt)'], ['vtt', 'WebVTT (.vtt)']], def: 'srt' }, { id: 'shift', label: 'Shift timing by (seconds, can be negative)', type: 'number', def: 0, opt: true }, { id: 'wrap', label: 'Wrap lines at (characters, 0 = leave)', type: 'number', def: 0, opt: true }],
      sample: { src: '1\n00:00:01,000 --> 00:00:03,500\nHello and welcome to our shop.\n\n2\n00:00:04,000 --> 00:00:08,200\nToday we show how every order is packed with care for you.', fmt: 'vtt', shift: 0.5, wrap: 32 },
      run: function (v) {
        var cues = parseCues(v.src); if (!cues.length) return { msg: ['err', 'No subtitle cues found. Check that each cue has a time line such as 00:00:01,000 --> 00:00:03,500.'] };
        var sh = (+v.shift || 0) * 1000, vtt = v.fmt === 'vtt', out = vtt ? 'WEBVTT\n\n' : '';
        cues.forEach(function (c, i) { out += (vtt ? '' : (i + 1) + '\n') + ts(c.a + sh, vtt) + ' --> ' + ts(c.z + sh, vtt) + '\n' + wrapLine(c.t, +v.wrap || 0) + '\n\n'; });
        var overlap = 0; for (var i = 1; i < cues.length; i++) if (cues[i].a < cues[i - 1].z) overlap++;
        return { text: out.trim() + '\n', rows: 220, stats: [['Cues', cues.length], ['Format', vtt ? 'VTT' : 'SRT'], ['Overlaps', overlap, overlap ? 'amb' : '']], msg: overlap ? ['warn', overlap + ' cue(s) start before the previous one ends. Check the timings.'] : ['ok', 'Converted. Cues are renumbered and times use the right separator for the format.'] };
      } });
  };

  M.internal = function () {
    return U.tool({ key: 'internal', button: 'Add links', mono: true,
      inputs: [{ id: 'html', label: 'Your article (HTML or plain text)', type: 'textarea', ph: 'Paste your article here', h: 170 }, { id: 'map', label: 'Keyword | URL (one per line)', type: 'textarea', ph: 'fruit cake recipe | /fruit-cake\nhome baking tips | /baking-tips', h: 100 }, { id: 'max', label: 'Maximum links to add', type: 'number', def: 5 }],
      sample: { html: 'A good fruit cake recipe needs patience. If you are new to baking, read our home baking tips first. Many readers ask about a fruit cake recipe without eggs.', map: 'fruit cake recipe | /fruit-cake\nhome baking tips | /baking-tips\nsourdough | /sourdough', max: 5 },
      run: function (v) {
        var src = v.html; if (!src.trim()) return { msg: ['info', 'Paste your article.'] };
        var pairs = lines(v.map).map(function (l) { var p = l.split('|'); return [p[0].trim(), (p[1] || '').trim()]; }).filter(function (p) { return p[0] && p[1]; });
        if (!pairs.length) return { msg: ['info', 'Add at least one line like: keyword | /page-url'] };
        var isHtml = /<\/?[a-z][\s\S]*>/i.test(src), parts = src.split(/(<[^>]+>)/), depth = 0, done = {}, added = 0, max = +v.max || 5;
        pairs.sort(function (a, b) { return b[0].length - a[0].length; });
        parts = parts.map(function (p) {
          if (/^<a[\s>]/i.test(p)) { depth++; return p; } if (/^<\/a>/i.test(p)) { depth = Math.max(0, depth - 1); return p; } if (/^</.test(p) || depth) return p;
          pairs.forEach(function (pr) { if (done[pr[0]] || added >= max) return; var re = new RegExp('(^|[^\\p{L}\\p{N}])(' + pr[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?=[^\\p{L}\\p{N}]|$)', 'iu'); p = p.replace(re, function (m, a, b) { done[pr[0]] = 1; added++; return a + '<a href="' + pr[1].replace(/"/g, '&quot;') + '">' + b + '</a>'; }); });
          return p;
        });
        var res = parts.join(''), missing = pairs.filter(function (p) { return !done[p[0]]; }).map(function (p) { return p[0]; });
        if (!isHtml) res = '<p>' + res.replace(/\n{2,}/g, '</p>\n<p>').replace(/\n/g, '<br>') + '</p>';
        return { text: res, rows: 230, stats: [['Links added', added, 'main'], ['Keywords not found', missing.length, missing.length ? 'amb' : '']], msg: missing.length ? ['warn', 'Not found in the text: ' + missing.join(', ') + '.'] : ['ok', 'Each keyword is linked at its first natural mention only. Read the result to make sure the links help readers.'] };
      } });
  };

  M.schema = function () {
    return U.tool({ key: 'schema', button: 'Build schema', mono: true,
      inputs: [{ id: 'type', label: 'Type', type: 'select', opts: ['BlogPosting', 'Article', 'NewsArticle'], def: 'BlogPosting' }, { id: 'head', label: 'Headline (max 110 characters)', wide: true }, { id: 'desc', label: 'Short description', opt: true, wide: true }, { id: 'url', label: 'Page URL', ph: 'https://example.com/my-post' }, { id: 'img', label: 'Main image URL', opt: true, ph: 'https://example.com/photo.jpg' }, { id: 'author', label: 'Author name' }, { id: 'pub', label: 'Publisher / site name', opt: true }, { id: 'logo', label: 'Publisher logo URL', opt: true }, { id: 'd1', label: 'Date published', type: 'date' }, { id: 'd2', label: 'Date modified', type: 'date', opt: true }],
      sample: { type: 'BlogPosting', head: 'How to bake a fruit cake at home', desc: 'A simple step-by-step fruit cake recipe for beginners.', url: 'https://example.com/fruit-cake', img: 'https://example.com/fruit-cake.jpg', author: 'Imtiaz Ali', pub: 'Sweet Bites', logo: 'https://example.com/logo.png', d1: '2026-12-01', d2: '2026-12-05' },
      run: function (v) {
        if (!v.head || !v.author || !v.d1 || !v.url) return { msg: ['info', 'Fill in headline, page URL, author and date published.'] };
        var o = { '@context': 'https://schema.org', '@type': v.type, mainEntityOfPage: { '@type': 'WebPage', '@id': v.url }, headline: v.head.slice(0, 110), author: { '@type': 'Person', name: v.author }, datePublished: v.d1 }; if (v.desc) o.description = v.desc; if (v.img) o.image = [v.img]; if (v.d2) o.dateModified = v.d2;
        if (v.pub) { o.publisher = { '@type': 'Organization', name: v.pub }; if (v.logo) o.publisher.logo = { '@type': 'ImageObject', url: v.logo }; }
        var t = '<script type="application/ld+json">\n' + JSON.stringify(o, null, 2) + '\n<\/script>', w = [];
        if (v.head.length > 110) w.push('Headline was cut to 110 characters.'); if (!/^https?:\/\//.test(v.url)) w.push('Use a full page URL starting with https://.'); if (!v.img) w.push('An image is recommended for article rich results.');
        return { text: t, rows: 260, stats: [['Type', v.type], ['Properties', Object.keys(o).length]], msg: w.length ? ['warn', w.join(' ')] : ['ok', 'Paste this into the head or body of the page. The markup must match what readers can see on the page. Rich results are never guaranteed.'] };
      } });
  };

  function syl(w) { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (w.length <= 3) return w ? 1 : 0; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); var m = w.match(/[aeiouy]{1,2}/g); return m ? m.length : 1; }
  M.readability = function () {
    return U.tool({ key: 'read', button: 'Check readability', mono: false,
      inputs: [{ id: 'txt', label: 'Paste your English text', type: 'textarea', ph: 'Paste an article, product description or email', h: 200 }],
      sample: { txt: 'Our bakery makes fresh cakes every morning. We use real butter and fruit. Orders are packed with care and delivered the same day, so your cake arrives soft and fresh. If you are planning a birthday party, message us a few days before so that we can reserve your date and talk about flavours, sizes and decorations that suit your budget.\n\nWe also take custom orders for weddings and corporate events.' },
      run: function (v) {
        var t = v.txt.trim(); if (!t) return { msg: ['info', 'Paste some text.'] };
        var paras = t.split(/\n{2,}/).filter(function (x) { return x.trim(); }), sents = t.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/).filter(function (s) { return s.trim(); }), words = t.match(/[A-Za-z0-9'’-]+/g) || [];
        if (words.length < 20) return { msg: ['warn', 'Add at least 20 words for a useful result.'] };
        var sy = words.reduce(function (a, w) { return a + syl(w); }, 0), wps = words.length / sents.length, spw = sy / words.length;
        var fre = Math.max(0, Math.min(100, 206.835 - 1.015 * wps - 84.6 * spw)), fk = Math.max(0, 0.39 * wps + 11.8 * spw - 15.59);
        var label = fre >= 80 ? 'Very easy' : fre >= 70 ? 'Easy' : fre >= 60 ? 'Plain English' : fre >= 50 ? 'Fairly difficult' : fre >= 30 ? 'Difficult' : 'Very difficult';
        var longS = sents.filter(function (s) { return (s.match(/[A-Za-z0-9'’-]+/g) || []).length > 25; });
        var h = '<h3 style="margin:14px 0 6px">Long sentences (over 25 words)</h3>' + (longS.length ? '<ul>' + longS.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' : '<p class="hint">None. Good.</p>') + '<p class="hint">Scores use English syllable rules. They are a guide for English text only. Always read your writing aloud.</p>';
        return { html: h, copy: 'Reading ease ' + fre.toFixed(0) + ' (' + label + '), grade ' + fk.toFixed(1) + ', ' + words.length + ' words, ' + sents.length + ' sentences', stats: [['Reading ease', fre.toFixed(0) + ' – ' + label, 'main'], ['Grade level', fk.toFixed(1)], ['Words', words.length], ['Sentences', sents.length], ['Avg words/sentence', wps.toFixed(1), wps > 20 ? 'amb' : ''], ['Paragraphs', paras.length], ['Reading time', Math.max(1, Math.round(words.length / 200)) + ' min']] };
      } });
  };

  M.links = function () {
    return U.tool({ key: 'links', button: 'Check links', mono: true,
      inputs: [{ id: 'txt', label: 'Paste a list of links, or HTML containing links', type: 'textarea', ph: 'https://example.com/page\nexample.com/other\nhttp://example.com/page', h: 180 }, { id: 'strip', label: 'Remove tracking parameters (utm_, fbclid, gclid) in the clean list', type: 'checkbox', def: true }],
      sample: { txt: 'https://example.com/shop\nexample.com/contact\nhttp://example.com/shop\nhttps://example.com/shop?utm_source=fb\nhttps://example.com/my page\nhttps://example.com/blog/\nhttps://example.com/blog', strip: true },
      run: function (v) {
        var raw = v.txt, list = /href\s*=/i.test(raw) ? (raw.match(/href\s*=\s*["']([^"']+)["']/gi) || []).map(function (m) { return m.replace(/^href\s*=\s*["']|["']$/gi, ''); }) : lines(raw);
        if (!list.length) return { msg: ['info', 'Paste your links, one per line.'] };
        var seen = {}, clean = [], rows = [], dup = 0, bad = 0, http = 0;
        list.forEach(function (u) {
          var issues = [], x = u.trim(); if (/\s/.test(x)) issues.push('contains a space'); if (/^(javascript|mailto|tel):/i.test(x)) { rows.push([x, 'not a web link (skipped)']); return; }
          if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(x)) { issues.push('no http:// or https://'); x = 'https://' + x.replace(/^\/+/, ''); }
          var url; try { url = new URL(x.replace(/ /g, '%20')); } catch (e) { bad++; rows.push([u, 'not a valid URL']); return; }
          if (url.protocol === 'http:') { issues.push('uses http, not https'); http++; } if (/^(localhost|127\.|192\.168\.|10\.)/.test(url.hostname)) issues.push('local address'); if (u.length > 200) issues.push('very long');
          if (v.strip) ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid'].forEach(function (k) { url.searchParams.delete(k); });
          var key = url.protocol.replace('http:', 'https:') + '//' + url.host.toLowerCase() + url.pathname.replace(/\/$/, '') + url.search; if (seen[key]) { issues.push('duplicate of an earlier link'); dup++; } else { seen[key] = 1; clean.push(url.protocol.replace('http:', 'https:') + '//' + url.host.toLowerCase() + (url.pathname === '/' ? '/' : url.pathname.replace(/\/$/, '')) + url.search); }
          rows.push([u, issues.length ? issues.join(', ') : 'looks fine']);
        });
        var h = '<div class="tbl-scroll"><table class="tbl"><thead><tr><th>Link</th><th>Finding</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td data-l="Link" style="overflow-wrap:anywhere">' + esc(r[0]) + '</td><td data-l="Finding">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div><h3 style="margin:16px 0 6px">Clean list (unique, https)</h3><textarea readonly style="width:100%;min-height:120px;font-family:ui-monospace,Consolas,monospace">' + esc(clean.join('\n')) + '</textarea>';
        return { html: h, copy: clean.join('\n'), stats: [['Links', list.length], ['Unique', clean.length, 'main'], ['Duplicates', dup, dup ? 'amb' : ''], ['Not https', http, http ? 'amb' : ''], ['Invalid', bad, bad ? 'red' : '']], msg: ['info', 'This tool checks how links are written. It cannot visit them, so it cannot tell whether a page is missing (404). Use Search Console or a crawler for that.'] };
      } });
  };

  M.sku = function () {
    function code(s, n) { var w = String(s).toUpperCase().replace(/[^A-Z0-9\s]/g, '').split(/\s+/).filter(Boolean); if (!w.length) return 'XXX'; if (w.length >= n) return w.slice(0, n).map(function (x) { return x[0]; }).join('').padEnd(n, 'X'); var j = w.join(''); return j.slice(0, n).padEnd(n, 'X'); }
    return U.tool({ key: 'sku', button: 'Generate SKUs',
      download: { btn: 'Download CSV', name: 'skus.csv', mime: 'text/csv' },
      inputs: [{ id: 'txt', label: 'Products (category | product | variant, one per line)', type: 'textarea', ph: 'Shirts | Polo Shirt | Blue M\nShirts | Polo Shirt | Blue L\nShoes | Running Shoe | Black 42', h: 160 }, { id: 'sep', label: 'Separator', type: 'select', opts: [['-', 'Dash -'], ['', 'None'], ['_', 'Underscore _']], def: '-' }, { id: 'digits', label: 'Number length', type: 'select', opts: ['2', '3', '4'], def: '3' }],
      sample: { txt: 'Shirts | Polo Shirt | Blue M\nShirts | Polo Shirt | Blue L\nShirts | Polo Shirt | White M\nShoes | Running Shoe | Black 42', sep: '-', digits: '3' },
      run: function (v) {
        var L = lines(v.txt); if (!L.length) return { msg: ['info', 'Add products, one per line.'] }; var seq = {}, rows = [['SKU', 'Category', 'Product', 'Variant']], out = [];
        L.forEach(function (l) { var p = l.split('|').map(function (x) { return x.trim(); }), c = code(p[0] || 'GEN', 3), pr = code(p[1] || p[0] || 'ITEM', 3), va = p[2] ? code(p[2], 3) : '', base = [c, pr, va].filter(Boolean).join(v.sep), n = seq[base] = (seq[base] || 0) + 1; var sku = base + v.sep + String(n).padStart(+v.digits, '0'); rows.push([sku, p[0] || '', p[1] || '', p[2] || '']); out.push(sku + '   ' + (p[1] || '') + (p[2] ? ' (' + p[2] + ')' : '')); });
        var csv = rows.map(function (r) { return r.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
        return { text: csv, copy: out.join('\n'), rows: 220, stats: [['SKUs', L.length, 'main']], msg: ['ok', 'Codes use the first letters of each word. Keep your own master list so the same code is never used for two products.'] };
      } });
  };

  var DENS = { flour: 120, 'all-purpose flour': 120, sugar: 200, 'brown sugar': 213, 'icing sugar': 120, butter: 227, rice: 185, oats: 90, salt: 290, honey: 340, 'cocoa powder': 85, milk: 245, water: 240, oil: 218, yogurt: 245, yoghurt: 245, cream: 240, ghee: 218, lentils: 192, 'chickpeas': 164, semolina: 167, 'baking powder': 230, 'baking soda': 230 };
  var UNIT = { cup: 240, cups: 240, tbsp: 15, tablespoon: 15, tablespoons: 15, tsp: 5, teaspoon: 5, teaspoons: 5, ml: 1, l: 1000, litre: 1000, litres: 1000, g: 0, gram: 0, grams: 0, kg: 0, oz: 0, lb: 0, pound: 0, pounds: 0 };
  M.recipe = function () {
    function num(s) { s = s.replace(/½/g, ' 1/2').replace(/¼/g, ' 1/4').replace(/¾/g, ' 3/4').trim(); var t = s.split(/\s+/), n = 0; for (var i = 0; i < t.length; i++) { if (/^\d+\/\d+$/.test(t[i])) { var f = t[i].split('/'); n += f[0] / f[1]; } else if (/^\d*\.?\d+$/.test(t[i])) n += +t[i]; else return NaN; } return n; }
    function nice(n) { var r = Math.round(n * 100) / 100; return String(r); }
    return U.tool({ key: 'recipe', button: 'Scale recipe', mono: false,
      inputs: [{ id: 'txt', label: 'Ingredients (one per line, e.g. 2 cups flour)', type: 'textarea', ph: '2 cups flour\n1/2 cup sugar\n1 tsp salt\n250 g butter', h: 150 }, { id: 'from', label: 'Servings in the original recipe', type: 'number', def: 4 }, { id: 'to', label: 'Servings you want', type: 'number', def: 10 }, { id: 'sys', label: 'Also show', type: 'select', opts: [['metric', 'Grams and ml'], ['none', 'Scaled amounts only']], def: 'metric' }],
      sample: { txt: '2 cups flour\n1/2 cup sugar\n1 tsp salt\n250 g butter\n1 1/2 cups milk\n3 tbsp oil\n2 eggs', from: 4, to: 10, sys: 'metric' },
      run: function (v) {
        var L = lines(v.txt); if (!L.length) return { msg: ['info', 'Type your ingredients.'] }; if (!(+v.from > 0) || !(+v.to > 0)) return { msg: ['warn', 'Enter both serving numbers.'] };
        var k = v.to / v.from, rows = [], unk = 0;
        L.forEach(function (l) { var m = l.match(/^([\d\s./½¼¾]+)\s*([a-zA-Z]+)?\s+(.+)$/); if (!m || isNaN(num(m[1]))) { rows.push([l, '', 'Could not read the quantity']); unk++; return; } var q = num(m[1]) * k, u = (m[2] || '').toLowerCase(), item = m[3].trim(), isU = u in UNIT, name = isU ? item : (m[2] ? m[2] + ' ' + item : item), extra = '';
          if (!isU) { rows.push([nice(q) + (m[2] ? ' ' + m[2] : '') + ' ' + item.replace(/^\s+/, ''), '', '']); return; }
          var gram = null, base = item.toLowerCase().replace(/,.*$/, '').trim(); var dens = DENS[base] || DENS[base.replace(/s$/, '')];
          if (u === 'g' || u === 'gram' || u === 'grams') gram = q; else if (u === 'kg') gram = q * 1000; else if (u === 'oz') gram = q * 28.35; else if (u === 'lb' || u === 'pound' || u === 'pounds') gram = q * 453.6;
          else if (dens) gram = q * (UNIT[u] / 240) * dens;
          if (v.sys === 'metric') { if (gram != null) extra = '≈ ' + Math.round(gram) + ' g'; else if (UNIT[u]) extra = '≈ ' + Math.round(q * UNIT[u]) + ' ml'; }
          rows.push([nice(q) + ' ' + m[2] + ' ' + item, extra, dens || gram != null ? '' : (UNIT[u] ? 'No weight data for this ingredient, so volume is shown' : '')]); });
        var h = '<div class="tbl-scroll"><table class="tbl"><thead><tr><th>Scaled ingredient</th><th>Metric</th><th>Note</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td data-l="Ingredient">' + esc(r[0]) + '</td><td data-l="Metric">' + esc(r[1]) + '</td><td data-l="Note">' + esc(r[2]) + '</td></tr>'; }).join('') + '</tbody></table></div><p class="hint">Cup weights are typical averages (for example 120 g of plain flour per cup). They vary by brand and how you pack the cup, so weigh when you can. Spices, salt and raising agents may need adjusting when you scale a recipe a lot.</p>';
        var copy = rows.map(function (r) { return r[0] + (r[1] ? ' (' + r[1] + ')' : ''); }).join('\n');
        return { html: h, copy: copy, stats: [['Multiplier', '× ' + nice(k), 'main'], ['Ingredients', L.length]], msg: unk ? ['warn', unk + ' line(s) could not be read. Start each line with a number.'] : null };
      } });
  };

  var fn = M[cfg.mode]; if (fn) fn();
})();
