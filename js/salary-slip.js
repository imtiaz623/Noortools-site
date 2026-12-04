/* Salary Slip Generator – calculates earnings, overtime, deductions and net pay, and creates a PDF slip with jsPDF. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var status = $('ss-status');

  // ---------- Number to words ----------
  var ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  var TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function below1000(n) {
    var s = '';
    if (n >= 100) { s += ONES[Math.floor(n / 100)] + ' hundred'; n %= 100; if (n) s += ' '; }
    if (n >= 20) { s += TENS[Math.floor(n / 10)]; if (n % 10) s += '-' + ONES[n % 10]; }
    else if (n > 0) s += ONES[n];
    return s;
  }
  function wordsInt(n, style) {
    if (n === 0) return 'zero';
    var parts = [], units;
    if (style === 'south') {
      units = [[10000000, 'crore'], [100000, 'lakh'], [1000, 'thousand']];
      var rest = n;
      units.forEach(function (u) {
        var q = Math.floor(rest / u[0]);
        if (q) { parts.push(wordsInt(q, 'south') + ' ' + u[1]); rest %= u[0]; }
      });
      if (rest) parts.push(below1000(rest));
      return parts.join(' ');
    }
    units = [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];
    var r = n;
    units.forEach(function (u) {
      var q = Math.floor(r / u[0]);
      if (q) { parts.push(below1000(q) + ' ' + u[1]); r %= u[0]; }
    });
    if (r) parts.push(below1000(r));
    return parts.join(' ');
  }
  function amountInWords(amount, cur, style) {
    var cents = Math.round(amount * 100), whole = Math.floor(cents / 100), frac = cents % 100;
    var w = wordsInt(whole, style);
    w = w.charAt(0).toUpperCase() + w.slice(1);
    return (cur ? cur + ' ' : '') + w + (frac ? ' and ' + (frac < 10 ? '0' : '') + frac + '/100' : '') + ' only';
  }
  window.NT_salaryWords = amountInWords; // exposed for testing

  // ---------- Dynamic rows ----------
  function addRow(listId, label, amount) {
    var li = document.createElement('div');
    li.className = 'ss-row';
    li.innerHTML = '<input type="text" class="ss-lab" aria-label="Item name" maxlength="40" placeholder="Item name">' +
      '<input type="number" class="ss-amt" aria-label="Amount" min="0" step="any" inputmode="decimal" placeholder="0">' +
      '<button type="button" class="btn small ghost" aria-label="Remove this line">✕</button>';
    li.querySelector('.ss-lab').value = label || '';
    li.querySelector('.ss-amt').value = amount || '';
    li.querySelector('button').addEventListener('click', function () { li.remove(); calc(); });
    li.addEventListener('input', calc);
    $(listId).appendChild(li);
  }
  function readRows(listId) {
    var out = [];
    $(listId).querySelectorAll('.ss-row').forEach(function (r) {
      var lab = r.querySelector('.ss-lab').value.trim(), amt = NT.num(r.querySelector('.ss-amt'));
      if (amt > 0) out.push({ label: lab || 'Other', amount: amt });
    });
    return out;
  }

  // ---------- Calculation ----------
  var model = null;
  function calc() {
    var basic = NT.num($('ss-basic'));
    var allow = readRows('ss-allow'), ded = readRows('ss-ded');
    var hours = NT.num($('ss-oth')), monthHours = NT.num($('ss-mh')) || 208, mult = NT.num($('ss-mult')) || 1;
    var autoRate = monthHours > 0 ? basic / monthHours : 0;
    var rateEl = $('ss-rate'), manual = rateEl.dataset.manual === '1';
    if (!manual) rateEl.value = autoRate ? autoRate.toFixed(2) : '';
    var rate = manual ? NT.num(rateEl) : autoRate;
    var overtime = Math.round(hours * rate * mult * 100) / 100;
    var allowTotal = allow.reduce(function (s, r) { return s + r.amount; }, 0);
    var gross = Math.round((basic + allowTotal + overtime) * 100) / 100;
    var dedTotal = ded.reduce(function (s, r) { return s + r.amount; }, 0);
    var net = Math.round((gross - dedTotal) * 100) / 100;
    var cur = $('ss-cur').value.trim().toUpperCase().slice(0, 6);
    model = { basic: basic, allow: allow, ded: ded, hours: hours, rate: rate, mult: mult, overtime: overtime, gross: gross, dedTotal: dedTotal, net: net, cur: cur };
    $('ss-o-ot').textContent = NT.fmt(overtime);
    $('ss-o-gross').textContent = NT.fmt(gross);
    $('ss-o-ded').textContent = NT.fmt(dedTotal);
    $('ss-o-net').textContent = NT.fmt(net);
    $('ss-o-words').textContent = net > 0 ? amountInWords(net, cur, $('ss-words').value) : '—';
    var warn = $('ss-warn');
    if (net < 0) { warn.hidden = false; warn.textContent = 'Total deductions are higher than gross pay, so net pay is negative. Please check the amounts.'; }
    else warn.hidden = true;
  }
  $('ss-rate').addEventListener('input', function () { this.dataset.manual = this.value === '' ? '0' : '1'; calc(); });
  document.querySelectorAll('#ss-form input, #ss-form select').forEach(function (el) { el.addEventListener('input', calc); el.addEventListener('change', calc); });
  $('ss-add-allow').addEventListener('click', function () { addRow('ss-allow', '', ''); });
  $('ss-add-ded').addEventListener('click', function () { addRow('ss-ded', '', ''); });

  // default month = current month
  var now = new Date();
  $('ss-month').value = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  addRow('ss-allow', 'House rent', ''); addRow('ss-allow', 'Medical', '');
  addRow('ss-ded', 'Income tax', ''); addRow('ss-ded', 'Advance / loan', '');
  calc();

  // ---------- PDF ----------
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  $('ss-make').addEventListener('click', function () {
    NT.clear(status); calc();
    if (!NT.needLib(window.jspdf && window.jspdf.jsPDF, status, 'jsPDF')) return;
    var company = $('ss-company').value.trim(), emp = $('ss-emp').value.trim();
    if (!company) { NT.say(status, 'err', 'Please enter the company or employer name.'); $('ss-company').focus(); return; }
    if (!emp) { NT.say(status, 'err', 'Please enter the employee name.'); $('ss-emp').focus(); return; }
    if (model.basic <= 0 && !model.allow.length && model.overtime <= 0) { NT.say(status, 'err', 'Enter at least the basic salary.'); $('ss-basic').focus(); return; }
    NT.lost = 0;
    var S = NT.pdfSafe, m = model, cur = m.cur, fmt = function (n) { return (cur ? cur + ' ' : '') + NT.fmt(n); };
    var jsPDF = window.jspdf.jsPDF, doc = new jsPDF({ unit: 'mm', format: 'a4' });
    var W = doc.internal.pageSize.getWidth(), M = 15, y = 18;
    var parts = $('ss-month').value.split('-'), period = parts.length === 2 ? MONTHS[parseInt(parts[1], 10) - 1] + ' ' + parts[0] : '';
    doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(11, 110, 79); doc.text(S(company), M, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(60, 60, 60);
    y += 6;
    var addr = $('ss-caddr').value.trim();
    if (addr) { var al = doc.splitTextToSize(S(addr), W - 2 * M - 60); doc.text(al, M, y); y += al.length * 4.6; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(36, 58, 82);
    doc.text('SALARY SLIP', W - M, 18, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.text(S(period), W - M, 24, { align: 'right' });
    y = Math.max(y, 30) + 2;
    doc.setDrawColor(11, 110, 79); doc.setLineWidth(0.6); doc.line(M, y, W - M, y); y += 4;

    var info = [['Employee name', emp], ['Employee ID', $('ss-id').value.trim()], ['Designation', $('ss-desig').value.trim()], ['Department', $('ss-dept').value.trim()]];
    var pd = $('ss-paydate').value; if (pd) info.push(['Payment date', pd]);
    doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: 'plain', body: info.filter(function (r) { return r[1]; }).map(function (r) { return [S(r[0]), S(r[1])]; }),
      styles: { fontSize: 10, cellPadding: 1.4 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 40, textColor: [36, 58, 82] } } });
    y = doc.lastAutoTable.finalY + 6;

    var earn = [['Basic salary', fmt(m.basic)]];
    m.allow.forEach(function (r) { earn.push([S(r.label), fmt(r.amount)]); });
    if (m.overtime > 0) earn.push(['Overtime (' + NT.fmt(m.hours) + ' h x ' + NT.fmt(m.rate) + ' x ' + NT.fmt(m.mult, m.mult % 1 ? 2 : 0) + ')', fmt(m.overtime)]);
    var half = (W - 2 * M - 8) / 2;
    doc.autoTable({ startY: y, margin: { left: M, right: M + half + 8 }, tableWidth: half,
      head: [['Earnings', 'Amount']], body: earn, foot: [['Gross pay', fmt(m.gross)]],
      headStyles: { fillColor: [11, 110, 79] }, footStyles: { fillColor: [230, 244, 238], textColor: [7, 79, 57] },
      styles: { fontSize: 9.5, cellPadding: 2 }, columnStyles: { 1: { halign: 'right' } } });
    var y1 = doc.lastAutoTable.finalY;
    var dedRows = m.ded.length ? m.ded.map(function (r) { return [S(r.label), fmt(r.amount)]; }) : [['No deductions', fmt(0)]];
    doc.autoTable({ startY: y, margin: { left: M + half + 8, right: M }, tableWidth: half,
      head: [['Deductions', 'Amount']], body: dedRows, foot: [['Total deductions', fmt(m.dedTotal)]],
      headStyles: { fillColor: [53, 80, 110] }, footStyles: { fillColor: [234, 240, 246], textColor: [36, 58, 82] },
      styles: { fontSize: 9.5, cellPadding: 2 }, columnStyles: { 1: { halign: 'right' } } });
    y = Math.max(y1, doc.lastAutoTable.finalY) + 8;

    doc.setFillColor(230, 244, 238); doc.roundedRect(M, y, W - 2 * M, 18, 2, 2, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(7, 79, 57); doc.text('NET PAY', M + 4, y + 7.5);
    doc.setFontSize(14); doc.text(S(fmt(m.net)), W - M - 4, y + 7.5, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(60, 60, 60);
    var words = doc.splitTextToSize(S('Amount in words: ' + amountInWords(Math.max(m.net, 0), cur, $('ss-words').value)), W - 2 * M - 8);
    doc.text(words, M + 4, y + 13); y += 18 + words.length * 3.5 + 18;

    var notes = $('ss-notes').value.trim();
    if (notes) { doc.setFontSize(9.5); var nl = doc.splitTextToSize(S('Notes: ' + notes), W - 2 * M); doc.text(nl, M, y - 8); y += nl.length * 4.5; }
    var sigY = Math.max(y + 14, 235);
    doc.setDrawColor(120, 120, 120); doc.setLineWidth(0.3);
    doc.line(M, sigY, M + 60, sigY); doc.line(W - M - 60, sigY, W - M, sigY);
    doc.setFontSize(9); doc.text('Employer signature / stamp', M, sigY + 5); doc.text('Employee signature', W - M - 60, sigY + 5);
    doc.setFontSize(8); doc.setTextColor(130, 130, 130);
    doc.text('Template created with NoorTools Salary Slip Generator. Verify all amounts against your payroll records and employment contract.', W / 2, 285, { align: 'center' });

    var fname = 'salary-slip-' + (emp.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'employee') + (period ? '-' + period.toLowerCase().replace(' ', '-') : '') + '.pdf';
    NT.download(doc.output('blob'), fname);
    NT.say(status, NT.lost ? 'warn' : 'ok', NT.lost ? 'PDF created. Some characters outside the standard PDF font (for example Urdu or Arabic letters) were replaced with "?" in the PDF.' : 'Your salary slip PDF has been created and downloaded.');
  });
})();
