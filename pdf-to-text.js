/* PDF to Text / Word / Excel extractor UI. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var status = $('pt-status'), bar = $('pt-progress'), outBox = $('pt-output'), area = $('pt-text');
  var data = null, name = 'document';

  function currentText() { return PDFX.toText(data.pages, $('pt-tabs').checked); }
  function refreshText() { if (data) area.value = currentText(); }

  function handle(files) {
    var f = files[0];
    if (!f) return;
    if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') return NT.say(status, 'err', 'Please choose a PDF file.');
    if (f.size > 80 * 1024 * 1024) return NT.say(status, 'err', 'This PDF is larger than 80 MB. Please try a smaller file.');
    NT.clear(status); outBox.hidden = true; name = NT.baseName(f.name); NT.progress(bar, 3);
    NT.say(status, 'info', 'Reading "' + f.name + '" on your device…');
    PDFX.extract(f, function (n, total) { NT.progress(bar, Math.round(n / total * 100)); }).then(function (res) {
      data = res;
      if (!PDFX.hasText(res.pages)) {
        NT.say(status, 'warn', 'No selectable text was found. This PDF is probably a scan or image-only document, so it needs OCR software, which this tool does not include.');
        return;
      }
      var t = currentText();
      area.value = t;
      $('pt-stats').innerHTML = '<span class="stat">' + res.numPages + ' page' + (res.numPages > 1 ? 's' : '') + '</span><span class="stat">' +
        NT.fmt(PDFX.countWords(t), 0) + ' words</span><span class="stat">' + NT.fmt(t.length, 0) + ' characters</span>';
      outBox.hidden = false;
      NT.say(status, 'ok', 'Extraction finished. Nothing left your device.');
    }).catch(function (e) { NT.say(status, 'err', e.message || 'The PDF could not be read.'); })
      .then(function () { setTimeout(function () { NT.progress(bar, null); }, 800); });
  }
  NT.dropzone($('pt-drop'), $('pt-input'), handle);
  $('pt-tabs').addEventListener('change', refreshText);

  $('pt-copy').addEventListener('click', function () {
    var t = area.value;
    var done = function () { NT.say(status, 'ok', 'Text copied to your clipboard.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { area.select(); document.execCommand('copy'); done(); });
    else { area.select(); document.execCommand('copy'); done(); }
  });
  $('pt-txt').addEventListener('click', function () {
    NT.download(new Blob(['﻿' + area.value], { type: 'text/plain;charset=utf-8' }), name + '.txt');
  });
  $('pt-doc').addEventListener('click', function () {
    var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>' + NT.esc(name) + '</title></head><body style="font-family:Calibri,Arial,sans-serif;font-size:11pt">' +
      PDFX.toText(data.pages, false).split(/\n{2,}/).map(function (b) { return '<p>' + NT.esc(b).replace(/\n/g, '<br>') + '</p>'; }).join('') + '</body></html>';
    NT.download(new Blob(['﻿' + html], { type: 'application/msword' }), name + '.doc');
  });
  $('pt-xlsx').addEventListener('click', function () {
    if (!NT.needLib(window.XLSX, status, 'SheetJS')) return;
    var wb = PDFX.toWorkbook(data.pages, $('pt-sheets').checked, $('pt-num').checked);
    NT.download(PDFX.wbToBlob(wb, 'xlsx'), name + '.xlsx');
  });
  $('pt-csv').addEventListener('click', function () {
    if (!NT.needLib(window.XLSX, status, 'SheetJS')) return;
    NT.download(PDFX.toCsvBlob(data.pages, $('pt-num').checked), name + '.csv');
  });
})();
