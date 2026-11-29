/* Video SEO generator – rule-based description + tag builder with ESTIMATED search-volume labels.
   Runs entirely in the browser. Volumes are sample estimates, not live platform data. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var YEAR = new Date().getFullYear();

  var PLATFORMS = {
    youtube:   { name: 'YouTube',        tags: 18, hash: 3, limit: 'YouTube description limit: 5,000 characters. The first ~150 characters are shown before "Show more".', max: 5000 },
    shorts:    { name: 'YouTube Shorts', tags: 12, hash: 3, limit: 'Keep Shorts descriptions short. Include #Shorts so YouTube can classify the video.', max: 5000 },
    facebook:  { name: 'Facebook',       tags: 10, hash: 3, limit: 'Facebook captions work best short and conversational, with 1–3 hashtags.', max: 0 },
    tiktok:    { name: 'TikTok',         tags: 12, hash: 5, limit: 'TikTok captions work best short and punchy, with a few relevant hashtags.', max: 0 },
    instagram: { name: 'Instagram',      tags: 14, hash: 5, limit: 'Instagram captions work best with a strong first line and a few focused hashtags.', max: 2200 }
  };

  // Fixed phrases per language (keywords always come from the user's own text).
  var L = {
    en: { intro: function (t) { return 'In this video, you will learn about ' + t + '.'; }, more: 'We cover the key points step by step so you can follow along easily.',
      sub: 'If this helped you, like the video, share it and subscribe for more.', follow: 'Follow for more tips like this.', save: 'Save this post and share it with someone who needs it.',
      ask: 'What do you think? Tell us in the comments.', page: 'Like our page and share this video with your friends.', related: 'Related topics', watch: 'Watch till the end' },
    ur: { intro: function (t) { return 'اس ویڈیو میں آپ ' + t + ' کے بارے میں جانیں گے۔'; }, more: 'ہم اہم نکات مرحلہ وار بیان کرتے ہیں تاکہ سمجھنا آسان ہو۔',
      sub: 'اگر ویڈیو مفید لگے تو لائک کریں، شیئر کریں اور مزید کے لیے سبسکرائب کریں۔', follow: 'مزید ایسی معلومات کے لیے فالو کریں۔', save: 'اس پوسٹ کو محفوظ کریں اور ضرورت مند کے ساتھ شیئر کریں۔',
      ask: 'آپ کی کیا رائے ہے؟ کمنٹس میں بتائیں۔', page: 'ہمارا پیج لائک کریں اور یہ ویڈیو دوستوں کے ساتھ شیئر کریں۔', related: 'متعلقہ موضوعات', watch: 'آخر تک دیکھیں' },
    ar: { intro: function (t) { return 'في هذا الفيديو ستتعرف على ' + t + '.'; }, more: 'نشرح النقاط الأساسية خطوة بخطوة ليسهل عليك المتابعة.',
      sub: 'إذا أفادك الفيديو فاضغط إعجاب وشاركه واشترك في القناة للمزيد.', follow: 'تابعنا للمزيد من النصائح.', save: 'احفظ المنشور وشاركه مع من يحتاجه.',
      ask: 'ما رأيك؟ اكتب لنا في التعليقات.', page: 'أعجب بصفحتنا وشارك الفيديو مع أصدقائك.', related: 'مواضيع ذات صلة', watch: 'شاهد حتى النهاية' },
    hi: { intro: function (t) { return 'इस वीडियो में आप ' + t + ' के बारे में जानेंगे।'; }, more: 'हम मुख्य बातें चरण-दर-चरण समझाते हैं ताकि आपको आसानी हो।',
      sub: 'वीडियो पसंद आए तो लाइक करें, शेयर करें और अधिक के लिए सब्सक्राइब करें।', follow: 'ऐसी और जानकारी के लिए फ़ॉलो करें।', save: 'इस पोस्ट को सेव करें और ज़रूरतमंद के साथ शेयर करें।',
      ask: 'आपकी क्या राय है? कमेंट में बताइए।', page: 'हमारा पेज लाइक करें और यह वीडियो दोस्तों के साथ शेयर करें।', related: 'संबंधित विषय', watch: 'अंत तक देखें' },
    es: { intro: function (t) { return 'En este video aprenderás sobre ' + t + '.'; }, more: 'Explicamos los puntos clave paso a paso para que puedas seguirlo fácilmente.',
      sub: 'Si te ayudó, dale like, compártelo y suscríbete para ver más.', follow: 'Síguenos para más consejos como este.', save: 'Guarda esta publicación y compártela con quien la necesite.',
      ask: '¿Qué opinas? Cuéntanos en los comentarios.', page: 'Dale me gusta a nuestra página y comparte este video con tus amigos.', related: 'Temas relacionados', watch: 'Mira hasta el final' },
    fr: { intro: function (t) { return 'Dans cette vidéo, vous allez découvrir ' + t + '.'; }, more: 'Nous expliquons les points essentiels étape par étape pour que ce soit facile à suivre.',
      sub: 'Si cela vous a aidé, likez, partagez et abonnez-vous pour en voir plus.', follow: 'Suivez-nous pour plus de conseils.', save: 'Enregistrez cette publication et partagez-la avec ceux qui en ont besoin.',
      ask: 'Qu’en pensez-vous ? Dites-le-nous en commentaire.', page: 'Aimez notre page et partagez cette vidéo avec vos amis.', related: 'Sujets associés', watch: 'Regardez jusqu’à la fin' }
  };

  var STOP = {};
  ('a an and are as at be but by for from has have how i if in into is it its of on or our so than that the their then there these they this to was we were what when where which who why will with you your about can do does did not no yes vs via up out all any more most just').split(' ').forEach(function (w) { STOP[w] = 1; });

  // ---------- text helpers ----------
  function words(s) { return (s.toLocaleLowerCase().match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu) || []).map(function (w) { return w.replace(/^['’-]+|['’-]+$/g, ''); }).filter(Boolean); }
  function isStop(w, lang) { return lang === 'en' && STOP[w]; }
  function cap(s) { return s.charAt(0).toLocaleUpperCase() + s.slice(1); }
  function hashtag(tag) { var t = tag.replace(/[^\p{L}\p{M}\p{N}]+/gu, ''); return t ? '#' + t : ''; }

  function keywords(title, notes, lang) {
    var tw = words(title), out = [], seen = {};
    function add(p, kind) { p = p.trim(); if (!p || seen[p] || p.length < 2) return; seen[p] = 1; out.push({ tag: p, kind: kind }); }
    var core = tw.filter(function (w) { return !isStop(w, lang); });
    if (tw.length && tw.length <= 6) add(tw.join(' '), 'phrase');
    // n-grams from the title that do not start or end with a stop word
    [3, 2].forEach(function (n) {
      for (var i = 0; i + n <= tw.length; i++) {
        var g = tw.slice(i, i + n);
        if (isStop(g[0], lang) || isStop(g[n - 1], lang)) continue;
        add(g.join(' '), 'phrase');
      }
    });
    core.forEach(function (w) { if (w.length >= 3) add(w, 'word'); });
    // frequent words and two-word phrases from the notes
    var nw = words(notes), freq = {}, order = [];
    nw.forEach(function (w) { if (isStop(w, lang) || w.length < 4) return; if (!freq[w]) { freq[w] = 0; order.push(w); } freq[w]++; });
    order.sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 6).forEach(function (w) { add(w, 'word'); });
    for (var j = 0; j + 1 < nw.length && out.length < 60; j++) {
      if (!isStop(nw[j], lang) && !isStop(nw[j + 1], lang) && nw[j].length > 2 && nw[j + 1].length > 2 && freq[nw[j]] && freq[nw[j + 1]]) { if (j < 40) add(nw[j] + ' ' + nw[j + 1], 'phrase'); }
    }
    return out;
  }

  function modifiers(main, plat, lang, v) {
    var m = [];
    if (lang === 'en') {
      var sets = {
        youtube: ['how to ' + main, main + ' tutorial', main + ' explained', 'best ' + main, main + ' for beginners', main + ' tips', main + ' ' + YEAR, 'learn ' + main, main + ' step by step', main + ' guide'],
        shorts: [main + ' shorts', main + ' tips', 'how to ' + main, main + ' ' + YEAR, 'quick ' + main],
        facebook: [main + ' video', 'how to ' + main, main + ' tips', main + ' ' + YEAR, 'best ' + main],
        tiktok: [main + ' tiktok', main + ' tips', 'how to ' + main, main + ' hack', main + ' ' + YEAR],
        instagram: [main + ' reels', main + ' tips', 'how to ' + main, 'best ' + main, main + ' ' + YEAR]
      };
      m = sets[plat].slice();
      if (v) m = m.slice(v % 3).concat(m.slice(0, v % 3)); // vary the order between variations
    } else { m = [main + ' ' + YEAR]; }
    return m;
  }
  var GENERIC = { youtube: ['youtube', 'video'], shorts: ['shorts', 'youtube shorts', 'viral shorts'], facebook: ['facebook video', 'reels'], tiktok: ['fyp', 'foryou', 'viral', 'trending'], instagram: ['reels', 'instagram reels', 'explore'] };

  // ---------- ESTIMATED volume (heuristic, not real data) ----------
  var TIERS = {
    high: { label: 'High', range: '≈ 100K+ / month', bars: 3 },
    medium: { label: 'Medium', range: '≈ 10K–100K / month', bars: 2 },
    low: { label: 'Low', range: '≈ under 10K / month', bars: 1 }
  };
  function estimate(item) {
    if (item.kind === 'platform') return TIERS.high;
    var n = item.tag.split(/\s+/).length, score = n === 1 ? 3 : n === 2 ? 2.4 : n === 3 ? 1.8 : 1.2;
    if (item.kind === 'mod') { if (/^(how to|best|learn)\s/.test(item.tag) || /(tutorial|tips|guide)$/.test(item.tag)) score += 0.5; if (item.tag.indexOf(String(YEAR)) > -1) score -= 0.3; }
    return score >= 2.6 ? TIERS.high : score >= 1.8 ? TIERS.medium : TIERS.low;
  }

  function buildTags(title, notes, plat, lang, v) {
    var P = PLATFORMS[plat], kws = keywords(title, notes, lang), out = [], seen = {};
    function push(it) { var k = it.tag.toLocaleLowerCase(); if (seen[k] || out.length >= P.tags) return; seen[k] = 1; out.push(it); }
    var main = (kws.filter(function (k) { return k.kind === 'phrase' && k.tag.split(' ').length <= 3; })[0] || kws[0] || { tag: title.trim().toLocaleLowerCase() }).tag;
    kws.filter(function (k) { return k.kind === 'phrase'; }).slice(0, 5).forEach(push);
    kws.filter(function (k) { return k.kind === 'word'; }).slice(0, 5).forEach(push);
    modifiers(main, plat, lang, v).forEach(function (t) { push({ tag: t, kind: 'mod' }); });
    GENERIC[plat].forEach(function (t) { push({ tag: t, kind: 'platform' }); });
    kws.slice(5).forEach(push);
    out.forEach(function (it) { it.est = estimate(it); });
    return { tags: out, main: main };
  }

  // ---------- description ----------
  function description(title, notes, plat, lang, tagsInfo, v) {
    var T = L[lang], t = title.trim(), nl = '\n', tags = tagsInfo.tags.map(function (x) { return x.tag; });
    var lead = plat === 'shorts' ? ['shorts'] : plat === 'tiktok' ? GENERIC.tiktok.slice(0, 2) : plat === 'instagram' ? GENERIC.instagram.slice(0, 1) : [];
    var kwOnly = tags.filter(function (x) { return lead.indexOf(x) < 0; }); var hashes = []; (plat === 'shorts' ? lead.concat(kwOnly) : kwOnly.slice(0, Math.max(1, PLATFORMS[plat].hash - lead.length)).concat(lead)).forEach(function (tg) { var h = hashtag(tg); if (h && hashes.indexOf(h) < 0 && hashes.length < PLATFORMS[plat].hash) hashes.push(h); });
    if (plat === 'shorts' && hashes.indexOf('#shorts') < 0 && hashes.indexOf('#Shorts') < 0) hashes.unshift('#Shorts');
    var hashLine = hashes.join(' '), n = notes.trim();
    var hooks = lang === 'en' ? [t + ' – ' + T.intro(t.toLocaleLowerCase()), t + ' | ' + T.watch + '. ' + T.intro(t.toLocaleLowerCase()), 'Want to understand ' + t.toLocaleLowerCase() + '? ' + T.intro(t.toLocaleLowerCase())] : [t + ' – ' + T.intro(t)];
    var hook = hooks[v % hooks.length], body = n || T.more;
    var related = tags.slice(0, 6).join(', ');
    switch (plat) {
      case 'youtube':
        return [hook, '', body, '', T.sub, '', '📌 ' + T.related + ': ' + related, '', hashLine].join(nl);
      case 'shorts':
        return [t + ' ' + (hashes[0] || '#Shorts'), n ? n.split(/\n/)[0].slice(0, 160) : T.intro(t), T.sub, '', hashLine].join(nl).replace(/\n{3,}/g, '\n\n');
      case 'facebook':
        return ['🎬 ' + t, '', n ? n : T.intro(t), '', '💬 ' + T.ask, '👍 ' + T.page, '', hashLine].join(nl);
      case 'tiktok':
        return ['🔥 ' + t, n ? n.split(/\n/)[0].slice(0, 140) : T.intro(t), T.follow, '', hashLine].join(nl);
      case 'instagram':
        return ['✨ ' + t, '', n ? n : T.intro(t), '', '💾 ' + T.save, '👉 ' + T.follow, '', '.', hashLine].join(nl);
    }
  }

  // ---------- UI ----------
  var form = $('vs-form'), out = $('vs-out'), status = $('vs-status'), variant = 0, last = null;
  function copy(text, done) {
    var fallback = function () { var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { /* ignore */ } document.body.removeChild(ta); done(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  }
  function flash(msg) { NT.say(status, 'ok', msg); clearTimeout(flash.t); flash.t = setTimeout(function () { NT.clear(status); }, 2200); }

  function render() {
    var plat = $('vs-platform').value, lang = $('vs-lang').value, title = $('vs-title-in').value.trim(), notes = $('vs-notes').value;
    var info = buildTags(title, notes, plat, lang, variant), P = PLATFORMS[plat];
    last = info;
    $('vs-plat-note').textContent = '· ' + P.name;
    var desc = description(title, notes, plat, lang, info, variant);
    $('vs-desc').value = desc; updateCount();
    var ul = $('vs-tags'); ul.innerHTML = '';
    info.tags.forEach(function (it) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.className = 'tag-btn'; b.setAttribute('aria-label', 'Copy tag ' + it.tag + '. Estimated search volume ' + it.est.label);
      var name = document.createElement('span'); name.className = 'tag-name'; name.setAttribute('dir', 'auto'); name.textContent = it.tag;
      var vol = document.createElement('span'); vol.className = 'vol vol-' + it.est.label.toLowerCase();
      vol.textContent = it.est.label; vol.title = 'Estimated: ' + it.est.range;
      var rng = document.createElement('span'); rng.className = 'vol-range'; rng.textContent = it.est.range + ' (est.)';
      b.appendChild(name); b.appendChild(vol); b.appendChild(rng);
      b.addEventListener('click', function () { copy(it.tag, function () { b.classList.add('copied'); flash('Copied tag: ' + it.tag); setTimeout(function () { b.classList.remove('copied'); }, 1200); }); });
      li.appendChild(b); ul.appendChild(li);
    });
    $('vs-tag-count').textContent = '· ' + info.tags.length + ' tags';
    var joined = info.tags.map(function (x) { return x.tag; }).join(', ');
    $('vs-tag-limit').textContent = plat === 'youtube' || plat === 'shorts'
      ? 'YouTube tags field: ' + joined.length + ' / 500 characters' + (joined.length > 500 ? ' – over the limit, remove a few tags before pasting.' : ' – within the limit.')
      : 'Tip: ' + (plat === 'facebook' ? 'use only 1–3 of these as hashtags.' : 'pick the few most relevant tags as hashtags.');
    out.hidden = false;
  }
  function updateCount() {
    var plat = $('vs-platform').value, P = PLATFORMS[plat], n = $('vs-desc').value.length;
    $('vs-count').textContent = n.toLocaleString('en-US') + ' characters';
    $('vs-limit').textContent = P.max ? (n > P.max ? '⚠ Over the ' + P.max.toLocaleString('en-US') + ' limit' : 'Limit ' + P.max.toLocaleString('en-US')) : 'Keep it short';
    $('vs-limit').title = P.limit;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var t = $('vs-title-in').value.trim();
    if (t.length < 3) { $('vs-err').textContent = 'Please enter a video title (at least 3 characters).'; $('vs-title-in').focus(); out.hidden = true; return; }
    $('vs-err').textContent = ''; variant = 0; render();
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  form.addEventListener('reset', function () { out.hidden = true; $('vs-err').textContent = ''; variant = 0; NT.clear(status); });
  ['vs-platform', 'vs-lang'].forEach(function (id) { $(id).addEventListener('change', function () { if (!out.hidden) { variant = 0; render(); } }); });
  $('vs-regen').addEventListener('click', function () { variant++; render(); });
  $('vs-desc').addEventListener('input', updateCount);
  $('vs-copy-desc').addEventListener('click', function () { copy($('vs-desc').value, function () { flash('Description copied.'); }); });
  $('vs-copy-all').addEventListener('click', function () { if (last) copy(last.tags.map(function (x) { return x.tag; }).join(', '), function () { flash('All ' + last.tags.length + ' tags copied.'); }); });
  $('vs-copy-hash').addEventListener('click', function () { if (last) copy(last.tags.map(function (x) { return hashtag(x.tag); }).filter(Boolean).join(' '), function () { flash('Tags copied as hashtags.'); }); });
})();
