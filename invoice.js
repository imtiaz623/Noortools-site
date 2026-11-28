/* Invoice generator – builds a PDF with jsPDF + AutoTable entirely in the browser. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var body = $('inv-body'), status = $('inv-status'), logoData = null;
  var STORE = 'noortools.invoice.business';

  // ----- Defaults -----
  var today = new Date(), due = new Date(Date.now() + 14 * 86400000);
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  $('inv-date').value = iso(today); $('inv-due').value = iso(due);
  $('inv-no').value = 'INV-' + today.getFullYear() + '-001';

  // ----- Items -----
  function addRow(d) {
    d = d || {};
    var tr = document.createElement('tr');
    tr.innerHTML =
      '<td><input type="text" class="i-desc" aria-label="Description" placeholder="Item or service" value="' + NT.esc(d.desc || '') + '"></td>' +
      '<td><input type="number" class="i-qty" aria-label="Quantity" min="0" step="any" value="' + (d.qty != null ? d.qty : 1) + '"></td>' +
      '<td><input type="number" class="i-rate" aria-label="Rate" min="0" step="any" value="' + (d.rate != null ? d.rate : '') + '"></td>' +
      '<td><input type="number" class="i-disc" aria-label="Discount percent" min="0" max="100" step="any" value="' + (d.disc || 0) + '"></td>' +
      '<td><input type="number" class="i-tax" aria-label="Tax percent" min="0" step="any" value="' + (d.tax != null ? d.tax : 0) + '"></td>' +
      '<td class="amt">0.00</td>' +
      '<td><button type="button" class="btn ghost small i-del" aria-label="Remove line">✕</button></td>';
    body.appendChild(tr);
    recalc();
  }
  function lines() {
    return Array.prototype.map.call(body.rows, function (tr) {
      var q = Math.max(0, NT.num(tr.querySelector('.i-qty'))), r = Math.max(0, NT.num(tr.querySelector('.i-rate')));
      var dp = Math.min(100, Math.max(0, NT.num(tr.querySelector('.i-disc')))), tp = Math.max(0, NT.num(tr.querySelector('.i-tax')));
      var gross = q * r, disc = gross * dp / 100, net = gross - disc, tax = net * tp / 100;
      return { tr: tr, desc: tr.querySelector('.i-desc').value.trim(), q: q, r: r, dp: dp, tp: tp, gross: gross, disc: disc, tax: tax, total: net + tax };
    });
  }
  function recalc() {
    var L = lines(), sub = 0, disc = 0, tax = 0, tot = 0;
    L.forEach(function (l) {
      l.tr.querySelector('.amt').textContent = NT.fmt(l.total);
      sub += l.gross; disc += l.disc; tax += l.tax; tot += l.total;
    });
    $('t-sub').textContent = NT.fmt(sub); $('t-disc').textContent = '− ' + NT.fmt(disc);
    $('t-tax').textContent = NT.fmt(tax); $('t-total').textContent = $('inv-cur').value + ' ' + NT.fmt(tot);
    return { L: L, sub: sub, disc: disc, tax: tax, total: tot };
  }
  body.addEventListener('input', recalc);
  body.addEventListener('click', function (e) {
    var b = e.target.closest('.i-del'); if (!b) return;
    if (body.rows.length > 1) { b.closest('tr').remove(); recalc(); }
    else { var tr = b.closest('tr'); tr.querySelectorAll('input').forEach(function (i) { i.value = ''; }); tr.querySelector('.i-qty').value = 1; recalc(); }
  });
  $('inv-add').addEventListener('click', function () { addRow(); });
  $('inv-cur').addEventListener('change', recalc);
  addRow({ desc: '', qty: 1, rate: '', disc: 0, tax: 0 });

  // ----- Logo (optional) -----
  $('inv-logo').addEventListener('change', function () {
    var f = this.files[0]; if (!f) { logoData = null; return; }
    if (!/^image\//.test(f.type)) { NT.say(status, 'err', 'Please choose an image file for the logo.'); this.value = ''; return; }
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function () {
      var s = Math.min(1, 400 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      logoData = { url: c.toDataURL('image/png'), w: c.width, h: c.height };
      URL.revokeObjectURL(url); NT.say(status, 'ok', 'Logo added.');
    };
    img.onerror = function () { NT.say(status, 'err', 'That logo image could not be read.'); URL.revokeObjectURL(url); };
    img.src = url;
  });

  // ----- Remember business details on this device (optional) -----
  var BIZ = ['b-name', 'b-addr', 'b-email', 'b-phone', 'b-tax', 'inv-cur', 'inv-notes'];
  try {
    var saved = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (saved) { BIZ.forEach(function (id) { if (saved[id] != null) $(id).value = saved[id]; }); $('inv-remember').checked = true; recalc(); }
  } catch (e) { /* storage unavailable */ }
  function persist() {
    try {
      if ($('inv-remember').checked) {
        var o = {}; BIZ.forEach(function (id) { o[id] = $(id).value; });
        localStorage.setItem(STORE, JSON.stringify(o));
      } else localStorage.removeItem(STORE);
    } catch (e) { /* ignore */ }
  }

  // ----- PDF -----
  function V(id) { return NT.pdfSafe($(id).value.trim()); }
  function lineBreak(doc, text, w) { return doc.splitTextToSize(text || '', w); }
  $('inv-form').addEventListener('submit', function (e) {
    e.preventDefault();
    NT.clear(status);
    if (!NT.needLib(window.jspdf && window.jspdf.jsPDF, status, 'jsPDF')) return;
    var T = recalc(), L = T.L.filter(function (l) { return l.desc || l.r > 0; });
    if (!V('b-name')) return NT.say(status, 'err', 'Please enter your business or freelancer name.');
    if (!V('c-name')) return NT.say(status, 'err', 'Please enter the client name.');
    if (!L.length) return NT.say(status, 'err', 'Add at least one item with a description or a rate.');
    persist();

    NT.lost = 0;
    var cur = $('inv-cur').value, doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    if (typeof doc.autoTable !== 'function') return NT.say(status, 'err', 'The AutoTable library could not be loaded. Please reload the page.');
    var W = doc.internal.pageSize.getWidth(), M = 15, y = 18, green = [11, 110, 79], slate = [53, 80, 110];

    // Header: business (left) and INVOICE block (right)
    var leftX = M;
    if (logoData) {
      var lh = 18, lw = lh * logoData.w / logoData.h; if (lw > 50) { lw = 50; lh = lw * logoData.h / logoData.w; }
      doc.addImage(logoData.url, 'PNG', M, y - 4, lw, lh); y += lh + 2;
    }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(green[0], green[1], green[2]);
    doc.text(V('b-name'), leftX, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(60, 60, 60);
    var bl = [].concat(lineBreak(doc, V('b-addr'), 90));
    if (V('b-email')) bl.push(V('b-email'));
    if (V('b-phone')) bl.push(V('b-phone'));
    if (V('b-tax')) bl.push('Tax ID: ' + V('b-tax'));
    doc.text(bl, leftX, y + 6);
    var leftEnd = y + 6 + bl.length * 4.4;

    doc.setFont('helvetica', 'bold'); doc.setFontSize(24); doc.setTextColor(slate[0], slate[1], slate[2]);
    doc.text('INVOICE', W - M, 22, { align: 'right' });
    doc.setFontSize(10); doc.setTextColor(60, 60, 60);
    var meta = [['Invoice No:', V('inv-no') || '-'], ['Date:', $('inv-date').value || '-'], ['Due date:', $('inv-due').value || '-']];
    meta.forEach(function (m, i) {
      doc.setFont('helvetica', 'bold'); doc.text(m[0], W - M - 45, 31 + i * 5.5, { align: 'right' });
      doc.setFont('helvetica', 'normal'); doc.text(m[1], W - M, 31 + i * 5.5, { align: 'right' });
    });
    y = Math.max(leftEnd, 52) + 4;

    // Bill to
    doc.setDrawColor(200, 210, 220); doc.line(M, y - 3, W - M, y - 3);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(120, 130, 140); doc.text('BILL TO', M, y + 2);
    doc.setFontSize(11.5); doc.setTextColor(30, 30, 30); doc.text(V('c-name'), M, y + 8);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(60, 60, 60);
    var cl = lineBreak(doc, V('c-addr'), 90);
    if (V('c-email')) cl.push(V('c-email'));
    doc.text(cl, M, y + 13.5);
    y += 13.5 + cl.length * 4.4 + 4;

    // Items table
    var f = function (n) { return NT.fmt(n); };
    doc.autoTable({
      startY: y, margin: { left: M, right: M },
      head: [['#', 'Description', 'Qty', 'Rate', 'Disc %', 'Tax %', 'Amount (' + cur + ')']],
      body: L.map(function (l, i) { return [i + 1, NT.pdfSafe(l.desc) || '-', NT.fmt(l.q, l.q % 1 ? 2 : 0), f(l.r), l.dp ? l.dp + '%' : '-', l.tp ? l.tp + '%' : '-', f(l.total)]; }),
      theme: 'striped', styles: { font: 'helvetica', fontSize: 9.5, cellPadding: 2.6, textColor: [40, 40, 40] },
      headStyles: { fillColor: green, textColor: 255, fontStyle: 'bold' }, alternateRowStyles: { fillColor: [244, 248, 246] },
      columnStyles: { 0: { cellWidth: 9 }, 2: { halign: 'right', cellWidth: 16 }, 3: { halign: 'right', cellWidth: 24 }, 4: { halign: 'right', cellWidth: 16 }, 5: { halign: 'right', cellWidth: 16 }, 6: { halign: 'right', cellWidth: 32 } },
      didParseCell: function (d) { if (d.section === 'head' && d.column.index >= 2) d.cell.styles.halign = 'right'; }
    });
    y = doc.lastAutoTable.finalY + 8;

    // Totals (keep together on a page)
    if (y > doc.internal.pageSize.getHeight() - 60) { doc.addPage(); y = 20; }
    var tx = W - M - 75, row = function (label, val, bold) {
      doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(bold ? 12 : 10);
      doc.setTextColor(bold ? green[0] : 60, bold ? green[1] : 60, bold ? green[2] : 60);
      doc.text(label, tx, y); doc.text(val, W - M, y, { align: 'right' }); y += bold ? 8 : 6;
    };
    row('Subtotal', f(T.sub)); row('Discount', '- ' + f(T.disc)); row('Tax', f(T.tax));
    doc.setDrawColor(green[0], green[1], green[2]); doc.line(tx, y - 3.5, W - M, y - 3.5); y += 1.5;
    row('TOTAL (' + cur + ')', f(T.total), true);

    // Notes
    var notes = V('inv-notes');
    if (notes) {
      y += 6; var nl = lineBreak(doc, notes, W - 2 * M);
      if (y + nl.length * 4.6 + 8 > doc.internal.pageSize.getHeight() - 12) { doc.addPage(); y = 20; }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(slate[0], slate[1], slate[2]); doc.text('Notes & payment terms', M, y);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(60, 60, 60); doc.text(nl, M, y + 5.5);
    }
    var name = (V('inv-no') || 'invoice').replace(/[^\w\-]+/g, '_');
    NT.download(doc.output('blob'), name + '.pdf');
    NT.say(status, NT.lost ? 'warn' : 'ok', 'Your invoice PDF was created on your device and downloaded. Nothing was uploaded.' + (NT.lost ? ' Note: some characters outside the Latin alphabet cannot be printed by the PDF font and were replaced with “?”.' : ''));
  });
})();
