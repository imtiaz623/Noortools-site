(function () {
  'use strict';
  var $ = NT.$, state = null;
  var P = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
  function code128(text) {
    var codes = [104], sum = 104, i, v;
    for (i = 0; i < text.length; i++) { v = text.charCodeAt(i) - 32; if (v < 0 || v > 94) throw new Error('Barcodes support letters, numbers and common keyboard symbols only (no accents or emoji).'); codes.push(v); sum += v * (i + 1); }
    codes.push(sum % 103, 106);
    var bars = []; codes.forEach(function (c) { P[c].split('').forEach(function (w, k) { bars.push([k % 2 === 0, +w]); }); });
    return bars;
  }
  function wifiEsc(s) { return s.replace(/([\;,:"])/g, '\\$1'); }
  function setType() {
    var t = $('qb-type').value; $('qb-f-main').hidden = t === 'wifi'; ['ssid', 'pass', 'sec'].forEach(function (k) { $('qb-f-' + k).hidden = t !== 'wifi'; });
    $('qb-main-l').textContent = t === 'url' ? 'Website address' : t === 'text' ? 'Text' : 'Code (letters, numbers, symbols)';
    $('qb-main').placeholder = t === 'url' ? 'https://example.com' : t === 'text' ? 'Any text' : 'NT-2026-014';
  }
  function draw(canvas, matrix, size, quiet) {
    var n = matrix.length, cell = Math.max(1, Math.floor(size / (n + quiet * 2))), px = cell * (n + quiet * 2);
    canvas.width = px; canvas.height = px; var x = canvas.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, px, px); x.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (matrix[r][c]) x.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
  }
  function make() {
    var t = $('qb-type').value, size = +$('qb-size').value, main = $('qb-main').value.trim(); NT.clear($('qb-status'));
    try {
      if (t === 'barcode') {
        if (!main) throw new Error('Enter the code you want to turn into a barcode.'); if (main.length > 48) throw new Error('Please keep barcode text to 48 characters or fewer.');
        var bars = code128(main), mod = bars.reduce(function (a, b) { return a + b[1]; }, 0), quiet = 10, unit = Math.max(2, Math.floor(size / (mod + quiet * 2))), W = (mod + quiet * 2) * unit, H = Math.round(Math.max(90, W * 0.28)), cv = $('qb-canvas');
        cv.width = W; cv.height = H + 28; var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H + 28); x.fillStyle = '#000'; var pos = quiet * unit;
        var rects = []; bars.forEach(function (b) { if (b[0]) { x.fillRect(pos, 8, b[1] * unit, H - 8); rects.push('<rect x="' + pos + '" y="8" width="' + b[1] * unit + '" height="' + (H - 8) + '"/>'); } pos += b[1] * unit; });
        x.font = '16px monospace'; x.textAlign = 'center'; x.fillText(main, W / 2, H + 20);
        state = { svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + (H + 28) + '" width="' + W + '" height="' + (H + 28) + '"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">' + rects.join('') + '</g><text x="' + W / 2 + '" y="' + (H + 20) + '" font-family="monospace" font-size="16" text-anchor="middle">' + NT.esc(main) + '</text></svg>', name: 'barcode' };
      } else {
        var data; if (t === 'url') { if (!main) throw new Error('Enter a website address.'); data = /^[a-z][a-z0-9+.-]*:/i.test(main) ? main : 'https://' + main; }
        else if (t === 'text') { if (!main) throw new Error('Enter some text.'); data = main; }
        else { var ss = $('qb-ssid').value; if (!ss) throw new Error('Enter the Wi-Fi network name.'); var sec = $('qb-sec').value; data = 'WIFI:T:' + sec + ';S:' + wifiEsc(ss) + ';' + (sec === 'nopass' ? '' : 'P:' + wifiEsc($('qb-pass').value) + ';') + ';'; }
        if (typeof qrcode === 'undefined') throw new Error('The QR library could not be loaded. Please reload the page.');
        qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; var q = qrcode(0, 'M'); q.addData(data); try { q.make(); } catch (e) { throw new Error('That is too much data for a QR code. Please shorten it.'); }
        var n = q.getModuleCount(), m = []; for (var r = 0; r < n; r++) { m[r] = []; for (var c = 0; c < n; c++) m[r][c] = q.isDark(r, c); }
        draw($('qb-canvas'), m, size, 4); var cells = [], tot = n + 8; for (r = 0; r < n; r++) for (c = 0; c < n; c++) if (m[r][c]) cells.push('M' + (c + 4) + ' ' + (r + 4) + 'h1v1h-1z');
        state = { svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + tot + ' ' + tot + '" width="' + size + '" height="' + size + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + cells.join('') + '" fill="#000"/></svg>', name: 'qr-code' };
      }
      $('qb-result').hidden = false;
    } catch (e) { $('qb-result').hidden = true; state = null; NT.say($('qb-status'), 'err', e.message); }
  }
  $('qb-type').addEventListener('change', function () { setType(); $('qb-result').hidden = true; }); setType();
  $('qb-go').addEventListener('click', make); $('qb-main').addEventListener('keydown', function (e) { if (e.key === 'Enter') make(); });
  $('qb-reset').addEventListener('click', function () { ['qb-main', 'qb-ssid', 'qb-pass'].forEach(function (i) { $(i).value = ''; }); $('qb-result').hidden = true; NT.clear($('qb-status')); });
  $('qb-png').addEventListener('click', function () { if (state) $('qb-canvas').toBlob(function (b) { NT.download(b, 'noortools-' + state.name + '.png'); }); });
  $('qb-svg').addEventListener('click', function () { if (state) NT.download(new Blob([state.svg], { type: 'image/svg+xml' }), 'noortools-' + state.name + '.svg'); });
})();
