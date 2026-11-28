/* PDF to Excel (XLSX) converter UI. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var status = $('px-status'), bar = $('px-progress'), outBox = $('px-output');
  var data = null, name = 'document';

  function preview() {
    var rows = [], max = 0;
    data.pages.forEach(function (p) { rows = rows.concat(p.rows); });
    var total = rows.length; rows = rows.slice(0, 40);
    rows.forEach(function (r) { max = Math.max(max, r.length); });
    var h = '<table><tbody>';
    rows.forEach(function (r) {
      h += '<tr>';
      for (var i = 0; i < max; i++) h += '<td>' + NT.esc(r[i] == null ? '' : r[i]) + '</td>';
      h += '</tr>';
    });
    $('px-preview').innerHTML = h + '</tbody></table>';
    $('px-stats').innerHTML = '<span class="stat">' + data.numPages + ' page' + (data.numPages > 1 ? 's' : '') + '</span><span class="stat">' +
      NT.fmt(total, 0) + ' rows</span><span class="stat">up to ' + max + ' columns</span>';
  }

  function handle(files) {
    var f = files[0]; if (!f) return;
    if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') return NT.say(status, 'err', 'Please choose a PDF file.');
    if (f.size > 80 * 1024 * 1024) return NT.say(status, 'err', 'This PDF is larger than 80 MB. Please try a smaller file.');
    NT.clear(status); outBox.hidden = true; name = NT.baseName(f.name); NT.progress(bar, 3);
    PDFX.extract(f, function (n, total) { NT.progress(bar, Math.round(n / total * 100)); }).then(function (res) {
      data = res;
      if (!PDFX.hasText(res.pages)) {
        NT.say(status, 'warn', 'No selectable text or table data was found. The PDF is probably a scan, which would need OCR software.');
        return;
      }
      preview(); outBox.hidden = false;
      NT.say(status, 'ok', 'Data extracted on your device. Check the preview, then download your spreadsheet.');
    }).catch(function (e) { NT.say(status, 'err', e.message || 'The PDF could not be read.'); })
      .then(function () { setTimeout(function () { NT.progress(bar, null); }, 800); });
  }
  NT.dropzone($('px-drop'), $('px-input'), handle);

  $('px-xlsx').addEventListener('click', function () {
    if (!NT.needLib(window.XLSX, status, 'SheetJS')) return;
    var wb = PDFX.toWorkbook(data.pages, $('px-layout').value === 'pages', $('px-num').checked);
    NT.download(PDFX.wbToBlob(wb, 'xlsx'), name + '.xlsx');
  });
  $('px-csv').addEventListener('click', function () {
    if (!NT.needLib(window.XLSX, status, 'SheetJS')) return;
    NT.download(PDFX.toCsvBlob(data.pages, $('px-num').checked), name + '.csv');
  });
})();
