(function () {
  'use strict';
  var $ = NT.$, file = null, url = null, outUrl = null, rec = null, running = false, cancelled = false, meta = { w: 0, h: 0, d: 0 };
  var BPP = { small: 0.045, balanced: 0.08, high: 0.14 };

  function mb(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function pickMime() {
    var c = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    if (!window.MediaRecorder) return '';
    for (var i = 0; i < c.length; i++) { if (MediaRecorder.isTypeSupported(c[i])) return c[i]; }
    return '';
  }
  function target() {
    var h = +$('vc-res').value || meta.h, w = meta.w;
    if (h > meta.h) h = meta.h;
    w = Math.round(meta.w * h / meta.h);
    w -= w % 2; h -= h % 2;
    var fps = +$('vc-fps').value, bps = Math.round(w * h * fps * BPP[$('vc-preset').value]);
    return { w: Math.max(2, w), h: Math.max(2, h), fps: fps, bps: Math.max(150000, bps) };
  }
  function estimate() {
    if (!file || !meta.d) return;
    var t = target(), est = (t.bps + ($('vc-mute').checked ? 0 : 96000)) * meta.d / 8;
    $('vc-est').textContent = 'Output: ' + t.w + ' × ' + t.h + ' px at ' + t.fps + ' fps. Expected size: about ' + mb(Math.min(est, file.size)) + (est >= file.size ? ' (your video is already small; the result may not shrink much)' : '') + '.';
  }
  function reset() {
    if (running) return;
    if (url) URL.revokeObjectURL(url); if (outUrl) URL.revokeObjectURL(outUrl); url = outUrl = null; file = null;
    $('vc-prev').removeAttribute('src'); $('vc-out').removeAttribute('src');
    $('vc-work').hidden = true; $('vc-result').hidden = true; $('vc-drop').hidden = false; NT.clear($('vc-status')); NT.progress($('vc-bar'), null); $('vc-prog').textContent = ''; $('vc-input').value = '';
  }
  function load(files) {
    var f = files[0]; if (!f) return; NT.clear($('vc-status'));
    if (!/^video\//.test(f.type) && !/\.(mp4|mov|m4v|webm|mkv|3gp)$/i.test(f.name)) return NT.say($('vc-status'), 'err', 'Please choose a video file such as MP4, MOV or WebM.');
    if (!pickMime()) return NT.say($('vc-status'), 'err', 'This browser cannot record video. Please try the latest Chrome, Edge, Firefox or Safari.');
    if (url) URL.revokeObjectURL(url);
    file = f; url = URL.createObjectURL(f); var v = $('vc-prev'); v.src = url;
    v.onloadedmetadata = function () {
      meta = { w: v.videoWidth, h: v.videoHeight, d: v.duration };
      if (!meta.w || !isFinite(meta.d)) { NT.say($('vc-status'), 'err', 'This browser could not read that video. Try another file or a different browser.'); return; }
      $('vc-orig').textContent = f.name + ' · ' + meta.w + ' × ' + meta.h + ' · ' + Math.round(meta.d) + ' s · ' + mb(f.size);
      $('vc-work').hidden = false; $('vc-result').hidden = true; $('vc-drop').hidden = true; estimate();
      if (f.size > 500 * 1048576) NT.say($('vc-status'), 'warn', 'This is a large file. It may be slow or fail on a phone. A computer works best.');
    };
    v.onerror = function () { NT.say($('vc-status'), 'err', 'This browser could not play that video, so it cannot compress it. Try an MP4 file.'); };
  }
  function finish(chunks, mime) {
    running = false; $('vc-go').disabled = false; $('vc-stop').hidden = true; NT.progress($('vc-bar'), null);
    if (cancelled) { $('vc-prog').textContent = 'Cancelled.'; return; }
    var blob = new Blob(chunks, { type: mime.split(';')[0] });
    if (!blob.size) return NT.say($('vc-status'), 'err', 'Nothing was recorded. Please try again with the tab visible.');
    if (outUrl) URL.revokeObjectURL(outUrl); outUrl = URL.createObjectURL(blob);
    $('vc-out').src = outUrl; $('vc-before').textContent = mb(file.size); $('vc-after').textContent = mb(blob.size);
    var pct = Math.round((1 - blob.size / file.size) * 100); $('vc-saved').textContent = pct > 0 ? pct + '%' : 'none';
    $('vc-result').hidden = false; $('vc-prog').textContent = 'Done.';
    var ext = /mp4/.test(mime) ? 'mp4' : 'webm';
    $('vc-dl').onclick = function () { NT.download(blob, NT.baseName(file.name) + '-compressed.' + ext); };
    if (blob.size >= file.size) NT.say($('vc-status'), 'warn', 'The new file is not smaller than the original. Try a lower resolution or the Smallest preset, or keep the original.');
    else NT.say($('vc-status'), 'ok', 'Compressed. Play the result to check it before you delete the original.');
  }
  function run() {
    if (!file || running) return; NT.clear($('vc-status')); cancelled = false;
    var mime = pickMime(), t = target(), mute = $('vc-mute').checked, chunks = [];
    var v = document.createElement('video'); v.src = url; v.playsInline = true; v.preload = 'auto';
    var cv = document.createElement('canvas'); cv.width = t.w; cv.height = t.h; var cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high';
    var stream = cv.captureStream(t.fps), ac = null;
    try {
      if (!mute) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) { ac = new AC(); var src = ac.createMediaElementSource(v), dest = ac.createMediaStreamDestination(); src.connect(dest); dest.stream.getAudioTracks().forEach(function (tr) { stream.addTrack(tr); }); }
      }
    } catch (e) { ac = null; }
    try { rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: t.bps, audioBitsPerSecond: 96000 }); }
    catch (e) { return NT.say($('vc-status'), 'err', 'Could not start the recorder in this browser.'); }
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    var timer = null;
    rec.onstop = function () { clearInterval(timer); if (ac) try { ac.close(); } catch (e) {} v.pause(); v.removeAttribute('src'); finish(chunks, mime); };
    running = true; $('vc-go').disabled = true; $('vc-stop').hidden = false; $('vc-prog').textContent = 'Compressing… keep this tab open and visible.'; NT.progress($('vc-bar'), 0);
    function draw() {
      cx.drawImage(v, 0, 0, t.w, t.h);
      NT.progress($('vc-bar'), meta.d ? v.currentTime / meta.d * 100 : 0);
      $('vc-prog').textContent = 'Compressing… ' + Math.round(v.currentTime) + ' of ' + Math.round(meta.d) + ' s. Keep this tab open and visible.';
    }
    v.onended = function () { draw(); if (rec.state !== 'inactive') setTimeout(function () { rec.stop(); }, 200); };
    v.onerror = function () { cancelled = true; if (rec.state !== 'inactive') rec.stop(); NT.say($('vc-status'), 'err', 'The video stopped while compressing. Try again or use another file.'); };
    var p = v.play(); if (p && p.then) p.then(function () { rec.start(1000); timer = setInterval(draw, Math.round(1000 / t.fps)); }).catch(function () {
      running = false; $('vc-go').disabled = false; $('vc-stop').hidden = true; NT.progress($('vc-bar'), null); NT.say($('vc-status'), 'err', 'The browser blocked playback. Press Compress again.'); });
    $('vc-stop').onclick = function () { cancelled = true; if (rec && rec.state !== 'inactive') rec.stop(); };
  }
  NT.dropzone($('vc-drop'), $('vc-input'), load);
  ['preset', 'res', 'fps', 'mute'].forEach(function (k) { $('vc-' + k).addEventListener('change', estimate); });
  $('vc-go').addEventListener('click', run); $('vc-reset').addEventListener('click', reset);
})();
