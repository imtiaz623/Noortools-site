/* Shared Code 128 (set B) barcode encoder. NT.barcodeSvg(text, height) returns an inline SVG string. */
(function () {
  'use strict';
  var P = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
  function code128(text) {
    var codes = [104], sum = 104, i, v;
    for (i = 0; i < text.length; i++) { v = text.charCodeAt(i) - 32; if (v < 0 || v > 94) throw new Error('Barcodes support letters, numbers and common keyboard symbols only (no accents or emoji).'); codes.push(v); sum += v * (i + 1); }
    codes.push(sum % 103, 106);
    var bars = []; codes.forEach(function (c) { P[c].split('').forEach(function (w, k) { bars.push([k % 2 === 0, +w]); }); });
    return bars;
  }
  NT.barcodeSvg = function (text, h, unit) {
    text = String(text || '').replace(/[^\x20-\x7e]/g, '').slice(0, 40); if (!text) return '';
    var bars = code128(text), mod = bars.reduce(function (a, b) { return a + b[1]; }, 0), q = 10, u = unit || 2, W = (mod + q * 2) * u, pos = q * u, r = [];
    bars.forEach(function (b) { if (b[0]) r.push('<rect x="' + pos + '" y="0" width="' + b[1] * u + '" height="100"/>'); pos += b[1] * u; });
    return '<svg class="bc" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' 100" preserveAspectRatio="none" height="' + (h || 34) + '" aria-label="Barcode ' + text.replace(/"/g, '') + '"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">' + r.join('') + '</g></svg>';
  };
})();
