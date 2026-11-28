/* Shared PDF text/table extraction built on PDF.js. Exposes window.PDFX.
   Everything happens in the browser; the PDF is never uploaded. */
(function () {
  'use strict';
  var WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  /** Group PDF.js text items into rows of cells based on position. */
  function pageToRows(items) {
    var rows = [];
    items.forEach(function (it) {
      if (!it.str || !it.str.trim()) return;
      var x = it.transform[4], y = it.transform[5], size = Math.abs(it.transform[3]) || it.height || 10;
      var row = null;
      for (var i = rows.length - 1; i >= 0 && i >= rows.length - 6; i--) {
        if (Math.abs(rows[i].y - y) <= size * 0.45) { row = rows[i]; break; }
      }
      if (!row) { row = { y: y, size: size, parts: [] }; rows.push(row); }
      row.parts.push({ x: x, w: it.width, s: it.str, size: size });
    });
    rows.sort(function (a, b) { return b.y - a.y; });
    return rows.map(function (r) {
      r.parts.sort(function (a, b) { return a.x - b.x; });
      var cells = [], cur = null, prevEnd = null;
      r.parts.forEach(function (p) {
        var gap = prevEnd === null ? 0 : p.x - prevEnd;
        if (cur === null) cur = p.s.trim();
        else if (gap > p.size * 1.1) { cells.push(cur); cur = p.s.trim(); }
        else cur += (gap > p.size * 0.12 && !/\s$/.test(cur) && !/^\s/.test(p.s) ? ' ' : '') + p.s.trim().replace(/^$/, '');
        prevEnd = p.x + p.w;
      });
      if (cur !== null) cells.push(cur);
      return cells;
    });
  }

  /** Extract rows for every page. Resolves to {pages:[{rows}], numPages}. */
  function extract(file, onProgress) {
    if (!window.pdfjsLib) return Promise.reject(new Error('The PDF.js library could not be loaded. Check your connection or content blocker and reload.'));
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER;
    return file.arrayBuffer().then(function (buf) {
      return window.pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    }).then(function (pdf) {
      var pages = [], p = Promise.resolve();
      for (var n = 1; n <= pdf.numPages; n++) {
        (function (n) {
          p = p.then(function () { return pdf.getPage(n); }).then(function (page) { return page.getTextContent(); })
            .then(function (tc) { pages.push({ rows: pageToRows(tc.items) }); if (onProgress) onProgress(n, pdf.numPages); });
        })(n);
      }
      return p.then(function () { return { pages: pages, numPages: pdf.numPages }; });
    }).catch(function (e) {
      if (e && e.name === 'PasswordException') throw new Error('This PDF is password-protected. Remove the password and try again.');
      if (e && e.name === 'InvalidPDFException') throw new Error('This file does not look like a valid PDF.');
      throw e;
    });
  }

  /** Convert numeric-looking text to numbers for spreadsheets. */
  function cellValue(s, convert) {
    if (!convert) return s;
    var t = s.replace(/^\(([\d,.]+)\)$/, '-$1');
    if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) || /^-?\d+(\.\d+)?$/.test(t)) {
      if (/^-?0\d/.test(t)) return s; // keep leading zeros (IDs, phone numbers)
      var n = parseFloat(t.replace(/,/g, ''));
      if (isFinite(n)) return n;
    }
    return s;
  }

  function toText(pages, tabs) {
    var sep = tabs ? '\t' : '  ';
    return pages.map(function (pg, i) {
      return (pages.length > 1 ? '--- Page ' + (i + 1) + ' ---\n' : '') + pg.rows.map(function (r) { return r.join(sep); }).join('\n');
    }).join('\n\n');
  }

  /** Build an XLSX workbook: perPage=true → one sheet per page, otherwise one combined sheet. */
  function toWorkbook(pages, perPage, convert) {
    var XLSX = window.XLSX, wb = XLSX.utils.book_new();
    var conv = function (rows) { return rows.map(function (r) { return r.map(function (c) { return cellValue(c, convert); }); }); };
    if (perPage) {
      pages.forEach(function (pg, i) {
        var rows = conv(pg.rows); if (!rows.length) rows = [['']];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Page ' + (i + 1));
      });
    } else {
      var all = []; pages.forEach(function (pg) { all = all.concat(conv(pg.rows)); });
      if (!all.length) all = [['']];
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(all), 'Extracted data');
    }
    return wb;
  }
  function wbToBlob(wb, type) {
    var out = window.XLSX.write(wb, { bookType: type, type: 'array' });
    return new Blob([out], { type: type === 'xlsx' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'text/csv' });
  }
  function toCsvBlob(pages, convert) {
    var wb = toWorkbook(pages, false, convert), csv = window.XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]]);
    return new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  }
  function countWords(t) { var m = t.match(/\S+/g); return m ? m.length : 0; }
  function hasText(pages) { return pages.some(function (p) { return p.rows.length; }); }

  window.PDFX = { extract: extract, toText: toText, toWorkbook: toWorkbook, wbToBlob: wbToBlob, toCsvBlob: toCsvBlob, countWords: countWords, hasText: hasText, cellValue: cellValue };
})();
