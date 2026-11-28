/* Excel / CSV to PDF converter (SheetJS + jsPDF AutoTable). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var status = $('xp-status'), bar = $('xp-progress'), outBox = $('xp-output'), sheetSel = $('xp-sheet');
  var wb = null, name = 'spreadsheet';
  var PREVIEW_ROWS = 100, MAX_ROWS = 20000;

  function sheetRows(sn) {
    var ws = wb.Sheets[sn];
    var rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '', blankrows: false });
    var cols = 0; rows.forEach(function (r) { cols = Math.max(cols, r.length); });
    return rows.map(function (r) { var o = []; for (var i = 0; i < cols; i++) o.push(r[i] == null ? '' : String(r[i])); return o; });
  }
  function showPreview() {
    var rows = sheetRows(sheetSel.value), h = '<table><tbody>';
    rows.slice(0, PREVIEW_ROWS).forEach(function (r, i) {
      h += '<tr>' + r.map(function (c) { return (i === 0 ? '<th>' : '<td>') + NT.esc(c) + (i === 0 ? '</th>' : '</td>'); }).join('') + '</tr>';
    });
    $('xp-preview').innerHTML = h + '</tbody></table>';
    var cols = rows.length ? rows[0].length : 0;
    $('xp-stats').innerHTML = '<span class="stat">' + NT.fmt(rows.length, 0) + ' rows</span><span class="stat">' + cols + ' columns</span>' +
      (rows.length > PREVIEW_ROWS ? '<span class="stat">Preview shows first ' + PREVIEW_ROWS + ' rows</span>' : '');
    if (rows.length > MAX_ROWS) NT.say(status, 'warn', 'This sheet has more than ' + NT.fmt(MAX_ROWS, 0) + ' rows. Conversion may be slow; consider splitting the file.');
  }

  function handle(files) {
    var f = files[0]; if (!f) return;
    if (!/\.(xlsx|xls|xlsm|csv)$/i.test(f.name)) return NT.say(status, 'err', 'Please choose an .xlsx, .xls or .csv file.');
    if (!NT.needLib(window.XLSX, status, 'SheetJS')) return;
    if (f.size > 40 * 1024 * 1024) return NT.say(status, 'err', 'This file is larger than 40 MB. Please try a smaller file.');
    NT.clear(status); outBox.hidden = true; name = NT.baseName(f.name);
    var isCsv = /\.csv$/i.test(f.name);
    (isCsv ? f.text() : f.arrayBuffer()).then(function (content) {
      wb = isCsv ? window.XLSX.read(content, { type: 'string' }) : window.XLSX.read(content, { type: 'array' });
      if (!wb.SheetNames.length) throw new Error('This workbook has no sheets.');
      sheetSel.innerHTML = '';
      wb.SheetNames.forEach(function (n) { var o = document.createElement('option'); o.value = n; o.textContent = n; sheetSel.appendChild(o); });
      $('xp-allwrap').hidden = wb.SheetNames.length < 2;
      showPreview(); outBox.hidden = false;
      if (status.className.indexOf('warn') < 0) NT.say(status, 'ok', 'File read on your device. Choose your layout options and create the PDF.');
    }).catch(function (e) { NT.say(status, 'err', 'The file could not be read: ' + (e.message || 'unknown error')); });
  }
  NT.dropzone($('xp-drop'), $('xp-input'), handle);
  sheetSel.addEventListener('change', showPreview);

  $('xp-make').addEventListener('click', function () {
    NT.clear(status);
    if (!NT.needLib(window.jspdf && window.jspdf.jsPDF, status, 'jsPDF')) return;
    var names = $('xp-all').checked ? wb.SheetNames : [sheetSel.value];
    var orient = $('xp-orient').value, fs = parseFloat($('xp-font').value), fmt = $('xp-page').value;
    var header = $('xp-header').checked, zebra = $('xp-zebra').checked, titled = $('xp-title').checked;
    var doc = null, green = [11, 110, 79];
    NT.lost = 0;
    NT.progress(bar, 5);
    setTimeout(function () {
      try {
        names.forEach(function (sn, idx) {
          var rows = sheetRows(sn).map(function (r) { return r.map(NT.pdfSafe); }); if (!rows.length) return;
          var cols = rows[0].length, o = orient === 'auto' ? (cols > 6 ? 'landscape' : 'portrait') : orient;
          if (!doc) doc = new window.jspdf.jsPDF({ orientation: o, unit: 'mm', format: fmt });
          else doc.addPage(fmt, o);
          if (typeof doc.autoTable !== 'function') throw new Error('The AutoTable library could not be loaded. Please reload the page.');
          var startY = 14;
          if (titled) {
            doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(30, 60, 90);
            doc.text(NT.pdfSafe(name + (names.length > 1 || wb.SheetNames.length > 1 ? ' - ' + sn : '')), 12, 14); startY = 19;
          }
          var head = header ? [rows[0]] : undefined, body = header ? rows.slice(1) : rows;
          doc.autoTable({
            startY: startY, head: head, body: body, margin: { left: 12, right: 12, top: 12, bottom: 12 },
            styles: { fontSize: fs, cellPadding: 1.8, overflow: 'linebreak', textColor: [35, 35, 35], lineColor: [215, 222, 228], lineWidth: 0.1 },
            headStyles: { fillColor: green, textColor: 255, fontStyle: 'bold' },
            alternateRowStyles: zebra ? { fillColor: [244, 248, 246] } : undefined,
            theme: 'grid', horizontalPageBreak: true,
            didDrawPage: function () {
              var p = doc.internal.getCurrentPageInfo().pageNumber, w = doc.internal.pageSize.getWidth(), h = doc.internal.pageSize.getHeight();
              doc.setFontSize(8); doc.setTextColor(130); doc.text('Page ' + p, w - 12, h - 6, { align: 'right' });
            }
          });
          NT.progress(bar, Math.round(((idx + 1) / names.length) * 95));
        });
        if (!doc) throw new Error('The selected sheet is empty.');
        var blob = doc.output('blob');
        NT.download(blob, name + '.pdf');
        NT.say(status, NT.lost ? 'warn' : 'ok', (NT.lost ? 'Some characters outside the Latin alphabet cannot be printed by the PDF font and were replaced with “?”. ' : '') + 'Done! A ' + doc.getNumberOfPages() + '-page PDF (' + (blob.size / 1048576).toFixed(2) + ' MB) was created on your device and downloaded.');
      } catch (e) { NT.say(status, 'err', e.message || 'The PDF could not be created.'); }
      setTimeout(function () { NT.progress(bar, null); }, 1200);
    }, 30);
  });
})();
