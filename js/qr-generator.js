/* WhatsApp Link & QR Code Generator – builds wa.me links and QR codes locally using the bundled qrcode-generator library. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var status = $('qr-status'), canvas = $('qr-canvas'), current = null;

  if (window.qrcode && qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) {
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  }

  function mode() { return $('qr-type').value; }

  function syncMode() {
    var m = mode();
    $('qr-wa-fields').hidden = m !== 'whatsapp';
    $('qr-url-fields').hidden = m !== 'url';
    $('qr-text-fields').hidden = m !== 'text';
  }

  /** Returns {value, link, error} for the current inputs. */
  function build() {
    var m = mode();
    if (m === 'whatsapp') {
      var cc = $('qr-cc').value.replace(/\D/g, '');
      var num = $('qr-num').value.replace(/\D/g, '');
      if (!cc) return { error: 'Enter the country code, for example 92 for Pakistan.' };
      if (!num) return { error: 'Enter the phone number without the country code.' };
      num = num.replace(/^0+/, '');
      var full = cc + num;
      if (full.length < 8 || full.length > 15) return { error: 'The full international number (country code + number) should be 8 to 15 digits. Check the country code and remove any leading zero from the number.' };
      var msg = $('qr-msg').value.trim();
      var link = 'https://wa.me/' + full + (msg ? '?text=' + encodeURIComponent(msg) : '');
      return { value: link, link: link };
    }
    if (m === 'url') {
      var u = $('qr-url').value.trim();
      if (!u) return { error: 'Enter a website address.' };
      if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
      if (!/^https?:\/\/[^\s/.]+\.[^\s]{2,}/i.test(u)) return { error: 'That does not look like a valid web address. Example: https://example.com/page' };
      return { value: u, link: u };
    }
    var t = $('qr-text').value;
    if (!t.trim()) return { error: 'Enter the text you want to turn into a QR code.' };
    return { value: t, link: '' };
  }

  function makeQR(value, ec) {
    var qr = qrcode(0, ec);
    qr.addData(value, 'Byte');
    qr.make();
    return qr;
  }

  function drawCanvas(qr, px, quiet) {
    var n = qr.getModuleCount(), total = n + quiet * 2, cell = Math.max(1, Math.floor(px / total)), size = cell * total;
    canvas.width = size; canvas.height = size;
    var x = canvas.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, size, size);
    x.fillStyle = '#000000';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) x.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
    return size;
  }

  function svgString(qr, quiet) {
    var n = qr.getModuleCount(), total = n + quiet * 2, d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) d += 'M' + (c + quiet) + ' ' + (r + quiet) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" width="' + total * 10 + '" height="' + total * 10 + '" shape-rendering="crispEdges"><rect width="' + total + '" height="' + total + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }

  function generate() {
    NT.clear(status);
    var b = build();
    if (b.error) {
      current = null; $('qr-result').hidden = true; NT.say(status, 'err', b.error); return;
    }
    var qr;
    try { qr = makeQR(b.value, $('qr-ec').value); }
    catch (e) { current = null; $('qr-result').hidden = true; NT.say(status, 'err', 'That content is too long for a QR code at this error-correction level. Shorten it or choose a lower level.'); return; }
    var px = parseInt($('qr-size').value, 10);
    var real = drawCanvas(qr, px, 4);
    current = { qr: qr, value: b.value, link: b.link, px: real };
    $('qr-result').hidden = false;
    var lw = $('qr-link-wrap');
    lw.hidden = !b.link;
    if (b.link) { $('qr-link').value = b.link; $('qr-open').href = b.link; }
    $('qr-info').textContent = 'QR size: ' + real + ' × ' + real + ' px · ' + qr.getModuleCount() + ' × ' + qr.getModuleCount() + ' modules';
    NT.say(status, 'ok', 'Done. Test the QR code with your phone camera before you print or share it.');
  }

  $('qr-type').addEventListener('change', function () { syncMode(); NT.clear(status); $('qr-result').hidden = true; });
  $('qr-go').addEventListener('click', generate);
  ['qr-cc', 'qr-num', 'qr-url'].forEach(function (id) {
    $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); generate(); } });
  });
  $('qr-png').addEventListener('click', function () {
    if (!current) return;
    canvas.toBlob(function (b) { NT.download(b, 'noortools-qr-code.png'); }, 'image/png');
  });
  $('qr-svg').addEventListener('click', function () {
    if (!current) return;
    NT.download(new Blob([svgString(current.qr, 4)], { type: 'image/svg+xml' }), 'noortools-qr-code.svg');
  });
  $('qr-copy').addEventListener('click', function () {
    var el = $('qr-link'); el.select();
    var done = function () { NT.say(status, 'ok', 'Link copied to the clipboard.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(el.value).then(done, function () { document.execCommand('copy'); done(); });
    else { document.execCommand('copy'); done(); }
  });
  syncMode();
})();
