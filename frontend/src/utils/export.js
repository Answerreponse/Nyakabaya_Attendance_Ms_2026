import { jsPDF } from 'jspdf';
import autoTableImport from 'jspdf-autotable';
import logoDataUrl from '../assets/logo-circle.png?inline';

const autoTable = autoTableImport.default || autoTableImport;
import { formatDate, formatDateTime, formatMoney, isShiftedFine, monthName, monthNameShort } from './format.js';

const BRAND = [31, 87, 83];
const ACCENT = [249, 178, 35];

function translated(value, t, namespace, fallback = 'common.notAvailable') {
  if (value === null || value === undefined || value === '') return t(fallback);
  const key = `${namespace}.${value}`;
  const label = t(key);
  return label === key ? t(fallback) : String(label);
}

function memberReportStatus(row, t) {
  if (row.status) return translated(row.status, t, 'status', 'status.not_recorded');
  if (!row.sessionStatus || row.sessionStatus === 'not_created') return t('status.not_created');
  return t('status.not_recorded');
}

function meetingLabel(year, month, locale) {
  if (!year || !month) return 'â€”';
  return `${monthName(month, locale)} ${year}`;
}

function escapeHtml(value) {
  return String(value ?? 'â€”')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function exportToWord(fileName, { title, subtitle, locale = 'en', t, sections = [] }) {
  const tables = sections
    .map(
      (section) => `
        <h2>${escapeHtml(section.title)}</h2>
        <table>
          <thead><tr>${(section.headers || []).map((header) => `<th>${escapeHtml(header)}</th>`).join('')}</tr></thead>
          <tbody>
            ${(section.rows?.length ? section.rows : [section.headers?.map(() => 'â€”') || []])
              .map(
                (row) =>
                  `<tr>${(section.headers || []).map((_, index) => `<td>${escapeHtml(row[index])}</td>`).join('')}</tr>`
              )
              .join('')}
          </tbody>
        </table>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="${escapeHtml(locale)}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>
@page { size: A4 landscape; margin: 16mm; }
body { font-family: Arial, sans-serif; color: #0f172a; font-size: 10pt; }
.document-header { position: relative; min-height: 80pt; padding-right: 88pt; }
.document-logo { position: absolute; top: 0; right: 0; width: 72pt; height: 72pt; border-radius: 50%; object-fit: cover; }
h1 { color: #1f5753; font-size: 20pt; margin: 0 0 4pt; }
h2 { color: #1f5753; font-size: 13pt; margin: 18pt 0 6pt; }
p { margin: 2pt 0 8pt; color: #475569; }
table { border-collapse: collapse; width: 100%; margin-bottom: 12pt; }
th, td { border: 1px solid #cbd5e1; padding: 4pt 6pt; text-align: left; vertical-align: top; }
th { background: #1f5753; color: #fff; }
tr:nth-child(even) td { background: #f5faf9; }
</style>
</head>
<body>
<div class="document-header">
<img class="document-logo" src="${logoDataUrl}" alt="" />
<h1>${escapeHtml(title)}</h1>
<p>${escapeHtml(subtitle)}</p>
<p>${escapeHtml(t('reports.generatedOn'))}: ${escapeHtml(formatDateTime(new Date().toISOString(), locale))}</p>
</div>
${tables}
</body>
</html>`;

  triggerDownload(
    new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' }),
    `${fileName}.doc`
  );
}

function addDocumentHeader(doc, { title, subtitle, year, locale, t }) {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(...BRAND);
  doc.rect(0, 0, pageWidth, 96, 'F');
  doc.setFillColor(...ACCENT);
  doc.rect(0, 96, pageWidth, 4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(title, 40, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(subtitle, 40, 62);
  if (year !== undefined && year !== null && year !== '') {
    doc.text(`${t('reports.year')}: ${year}`, 40, 78);
  }

  doc.setTextColor(71, 85, 105);
  doc.setFontSize(9);
  doc.text(
    `${t('reports.generatedOn')}: ${formatDateTime(new Date().toISOString(), locale)}`,
    pageWidth - 40,
    118,
    { align: 'right' }
  );

  const logoSize = 72;
  const logoX = pageWidth - 40 - logoSize;
  const logoY = 10;
  doc.setFillColor(255, 255, 255);
  doc.circle(logoX + logoSize / 2, logoY + logoSize / 2, logoSize / 2 + 2, 'F');
  doc.addImage(logoDataUrl, 'PNG', logoX, logoY, logoSize, logoSize);
}

function addFooter(doc, t) {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setTextColor(120, 130, 145);
    doc.text(
      `${t('app.shortName')} Â· ${t('reports.page')} ${page}/${pageCount}`,
      pageWidth / 2,
      pageHeight - 24,
      { align: 'center' }
    );
  }
}

export function exportAnnualPdf(report, { t, locale = 'en' }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const { totals = {}, monthly, year, members = [] } = report;

  addDocumentHeader(doc, {
    title: t('reports.annualTitle'),
    subtitle: t('app.familyName'),
    year,
    locale,
    t,
  });

  autoTable(doc, {
    startY: 132,
    head: [[t('reports.summaryMetric'), t('reports.value')]],
    body: [
      [t('reports.totalMembers'), members.length],
      [t('reports.sessionsCreated'), totals.sessionsCreated ?? 0],
      [t('reports.completedSessions'), totals.completedSessions ?? 0],
      [t('status.present'), totals.present ?? 0],
      [t('status.absent'), totals.absent ?? 0],
      [t('status.excused'), totals.excused ?? 0],
    ],
    theme: 'grid',
    headStyles: { fillColor: BRAND, textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 5 },
    alternateRowStyles: { fillColor: [245, 250, 249] },
    margin: { left: 40, right: 40 },
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 20,
    head: [
      [
        t('reports.month'),
        t('reports.sessionStatus'),
        t('status.present'),
        t('status.absent'),
        t('status.excused'),
        t('reports.notRecorded'),
        t('reports.completion'),
        t('reports.attendanceRate'),
      ],
    ],
    body: monthly.map((row) => [
      monthName(row.month, locale),
      row.hasSession ? translated(row.status, t, 'status', 'status.not_created') : t('status.not_created'),
      row.present,
      row.absent,
      row.excused,
      row.notRecorded,
      `${row.completion}%`,
      row.attendanceRate === null ? 'â€”' : `${row.attendanceRate}%`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: BRAND, textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 8, cellPadding: 4 },
    margin: { left: 40, right: 40 },
  });

  if (members.length > 0) {
    doc.addPage('a4', 'landscape');
    addDocumentHeader(doc, {
      title: t('reports.membersAttendance'),
      subtitle: t('reports.membersAttendanceHint', { year }),
      year,
      locale,
      t,
    });

    const statusStyles = {
      present: { fill: [209, 250, 229], text: [4, 120, 87], bold: true },
      absent: { fill: [254, 226, 226], text: [190, 18, 60], bold: true },
      excused: { fill: [254, 243, 199], text: [180, 83, 9], bold: true },
      not_recorded: { fill: [241, 245, 249], text: [100, 116, 139], bold: false },
      no_session: { fill: [248, 250, 252], text: [203, 213, 225], bold: false },
    };
    const statusShort = {
      present: 'P',
      absent: 'A',
      excused: 'E',
      not_recorded: 'NR',
      no_session: 'â€”',
    };
    const monthHeaders = monthly.map((row) => {
      const short = monthNameShort(row.month, locale);
      const dateLabel = row.sessionDate ? formatDate(row.sessionDate, locale) : 'â€”';
      return `${short}\n${dateLabel}`;
    });
    const columnStyles = {
      0: { cellWidth: 96, halign: 'left' },
      13: { cellWidth: 48, halign: 'center' },
    };
    for (let month = 1; month <= 12; month += 1) {
      columnStyles[month] = { cellWidth: 44, halign: 'center' };
    }

    autoTable(doc, {
      startY: 132,
      head: [
        [
          t('members.fullName'),
          ...monthHeaders,
          t('reports.attendanceRate'),
        ],
      ],
      body: members.map((member) => [
        `${member.fullName}\n${member.memberCode}`,
        ...member.attendance.map((cell) => statusShort[cell.status] ?? 'â€”'),
        member.summary.attendanceRate === null ? 'â€”' : `${member.summary.attendanceRate}%`,
      ]),
      theme: 'grid',
      headStyles: {
        fillColor: BRAND,
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 6,
        halign: 'center',
      },
      styles: { fontSize: 7, cellPadding: 3, halign: 'center', overflow: 'linebreak' },
      columnStyles,
      didParseCell: (data) => {
        if (data.section !== 'body' || data.column.index < 1 || data.column.index > 12) return;
        const member = members[data.row.index];
        const cell = member?.attendance[data.column.index - 1];
        const style = cell ? statusStyles[cell.status] : null;
        if (!style) return;
        data.cell.styles.fillColor = style.fill;
        data.cell.styles.textColor = style.text;
        data.cell.styles.fontStyle = style.bold ? 'bold' : 'normal';
      },
      margin: { left: 40, right: 40 },
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const legend = [
      `P = ${t('status.present')}`,
      `A = ${t('status.absent')}`,
      `E = ${t('status.excused')}`,
      `NR = ${t('reports.notRecorded')}`,
      `â€” = ${t('status.no_session')}`,
    ].join('   ');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(legend, 40, doc.lastAutoTable.finalY + 16, { maxWidth: pageWidth - 80 });
  }

  addFooter(doc, t);
  doc.save(`Nyakabaya-Annual-Report-${year}.pdf`);
}

export function exportMemberPdf(report, { t, locale = 'en' }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const { member, summary, months, year } = report;

  addDocumentHeader(doc, {
    title: t('reports.memberTitle'),
    subtitle: `${member.fullName} Â· ${member.memberCode}`,
    year,
    locale,
    t,
  });

  autoTable(doc, {
    startY: 132,
    head: [[t('reports.memberInformation'), t('reports.value')]],
    body: [
      [t('members.memberCode'), member.memberCode],
      [t('members.fullName'), member.fullName],
      [t('members.gender'), translated(member.gender, t, 'gender')],
      [t('members.phone'), member.phone || 'â€”'],
      [t('members.email'), member.email || 'â€”'],
      [t('members.status'), translated(member.status, t, 'status')],
      [t('status.present'), summary.present],
      [t('status.absent'), summary.absent],
      [t('status.excused'), summary.excused],
      [t('reports.monthsRecorded'), summary.monthsRecorded],
      [t('reports.attendancePercentage'), `${summary.attendancePercentage}%`],
    ],
    theme: 'grid',
    headStyles: { fillColor: BRAND, textColor: 255 },
    styles: { fontSize: 9, cellPadding: 5 },
    alternateRowStyles: { fillColor: [245, 250, 249] },
    margin: { left: 40, right: 40 },
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 20,
    head: [
      [t('reports.month'), t('reports.status'), t('fines.amount'), t('reports.notes')],
    ],
    body: months.map((row) => {
      const monthFines = (report.fines || []).filter(
        (fine) =>
          Number(fine.originalYear) === Number(year) &&
          Number(fine.originalMonth) === Number(row.month)
      );
      const shiftedFine = monthFines.find((fine) => (fine.increased === 1 || fine.increased === true) && fine.status === 'unpaid');
      const activeFine = monthFines.find((fine) => !((fine.increased === 1 || fine.increased === true) && fine.status === 'unpaid'));
      const fineLabel = shiftedFine
        ? t('fines.shifted')
        : activeFine
          ? activeFine.status === 'paid'
            ? t('fines.paidAmountLabel', { amount: formatNumber(activeFine.amount, locale) })
            : t('fines.amountLabel', { amount: formatNumber(activeFine.amount, locale) })
          : 'â€”';
      return [
        monthName(row.month, locale),
        memberReportStatus(row, t),
        fineLabel,
        row.notes || 'â€”',
      ];
    }),
    theme: 'striped',
    headStyles: { fillColor: BRAND, textColor: 255 },
    styles: { fontSize: 9, cellPadding: 5 },
    margin: { left: 40, right: 40 },
  });

  addFooter(doc, t);
  doc.save(`Nyakabaya-Member-Report-${member.memberCode}-${year}.pdf`);
}

export function exportMonthlyPdf(report, { t, locale = 'en' }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const { session, members, year, month } = report;

  addDocumentHeader(doc, {
    title: `${t('reports.monthlyTitle')} â€” ${monthName(month, locale)} ${year}`,
    subtitle: t('app.familyName'),
    year,
    locale,
    t,
  });

  autoTable(doc, {
    startY: 132,
    head: [[t('members.memberCode'), t('members.fullName'), t('reports.status'), t('attendance.reasonForAbsence')]],
    body: members.map((row) => [
      row.memberCode,
      row.fullName,
      translated(row.attendanceStatus, t, 'status', 'status.not_recorded'),
      row.attendanceReason || 'â€”',
    ]),
    theme: 'striped',
    headStyles: { fillColor: BRAND, textColor: 255 },
    styles: { fontSize: 8, cellPadding: 4 },
    margin: { left: 40, right: 40 },
  });

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${t('reports.completion')}: ${session.stats.completion}% Â· ${t('reports.attendanceRate')}: ${session.stats.attendanceRate}%`,
    40,
    doc.lastAutoTable.finalY + 16
  );

  addFooter(doc, t);
  doc.save(`Nyakabaya-Monthly-Report-${year}-${String(month).padStart(2, '0')}.pdf`);
}

function memberTable(t, locale, members) {
  return {
    headers: [
      t('members.memberCode'),
      t('members.fullName'),
      t('members.gender'),
      t('members.phone'),
      t('members.email'),
      t('common.status'),
      t('members.registeredAt'),
    ],
    rows: members.map((member) => [
      member.memberCode,
      member.fullName || `${member.firstName || ''} ${member.lastName || ''}`.trim(),
      translated(member.gender, t, 'gender'),
      member.phone || 'â€”',
      member.email || 'â€”',
      translated(member.status, t, 'status'),
      member.registeredAt ? formatDateTime(member.registeredAt, locale) : 'â€”',
    ]),
  };
}

export function exportMembersPdf(members, { t, locale = 'en' }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
  addDocumentHeader(doc, { title: t('members.title'), subtitle: t('app.familyName'), locale, t });
  const table = memberTable(t, locale, members);
  autoTable(doc, {
    startY: 132,
    head: [table.headers],
    body: table.rows,
    theme: 'striped',
    headStyles: { fillColor: BRAND, textColor: 255 },
    styles: { fontSize: 8, cellPadding: 4 },
    margin: { left: 40, right: 40 },
  });
  addFooter(doc, t);
  doc.save('Nyakabaya-Family-Members.pdf');
}

export function exportMembersWord(members, { t, locale = 'en' }) {
  exportToWord('Nyakabaya-Family-Members', {
    title: t('members.title'),
    subtitle: t('members.subtitle'),
    locale,
    t,
    sections: [memberTable(t, locale, members)],
  });
}

function meetingDeadlineLabel(fine, locale) {
  if (fine.deadlineYear && fine.deadlineMonth) return meetingLabel(fine.deadlineYear, fine.deadlineMonth, locale);
  if (fine.deadlineSessionYear && fine.deadlineSessionMonth) {
    return meetingLabel(fine.deadlineSessionYear, fine.deadlineSessionMonth, locale);
  }
  return 'â€”';
}

function fineExportSections(fines, { t, locale }) {
  const total = fines.reduce((sum, fine) => sum + Math.round(Number(fine.amount || 0) * 100), 0) / 100;
  const paid = fines
    .filter((fine) => fine.status === 'paid')
    .reduce((sum, fine) => sum + Math.round(Number(fine.amount || 0) * 100), 0) / 100;
  const table = {
    headers: [
      t('fines.member'),
      t('members.memberCode'),
      t('fines.originalMeeting'),
      t('fines.amount'),
      t('fines.originalAmount'),
      t('fines.category'),
      t('common.status'),
      t('fines.deadline'),
      t('fines.confirmedByName'),
      t('fines.confirmedAt'),
    ],
    rows: fines.map((fine) => [
      fine.fullName || `${fine.firstName || ''} ${fine.lastName || ''}`.trim(),
      fine.memberCode,
      meetingLabel(fine.originalYear, fine.originalMonth, locale),
      formatMoney(fine.amount, locale),
      formatMoney(fine.originalAmount, locale),
      translated(fine.category, t, 'fines.categories'),
      translated(fine.status, t, 'fines.status'),
      meetingDeadlineLabel(fine, locale),
      fine.confirmedByName || 'â€”',
      fine.confirmedAt ? formatDateTime(fine.confirmedAt, locale) : 'â€”',
    ]),
  };
  return [
    {
      headers: [t('reports.summaryMetric'), t('reports.value')],
      rows: [
        [t('fines.fineCount'), fines.length],
        [t('fines.totalFineAmount'), formatMoney(total, locale)],
        [t('fines.paidFines'), formatMoney(paid, locale)],
        [t('fines.remained'), formatMoney(total - paid, locale)],
      ],
    },
    table,
  ];
}

export function exportFinesPdf(fines, { t, locale = 'en' }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
  addDocumentHeader(doc, { title: t('fines.title'), subtitle: t('fines.listSubtitle'), locale, t });
  const [summary, table] = fineExportSections(fines, { t, locale });
  autoTable(doc, {
    startY: 132,
    head: [summary.headers],
    body: summary.rows,
    theme: 'grid',
    headStyles: { fillColor: BRAND, textColor: 255 },
    styles: { fontSize: 8, cellPadding: 4 },
    margin: { left: 40, right: 40 },
  });
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 18,
    head: [table.headers],
    body: table.rows,
    theme: 'striped',
    headStyles: { fillColor: BRAND, textColor: 255 },
    styles: { fontSize: 7, cellPadding: 3 },
    margin: { left: 40, right: 40 },
  });
  addFooter(doc, t);
  doc.save('Nyakabaya-Absence-Fines.pdf');
}

export function exportFinesWord(fines, { t, locale = 'en' }) {
  exportToWord('Nyakabaya-Absence-Fines', {
    title: t('fines.title'),
    subtitle: t('fines.listSubtitle'),
    locale,
    t,
    sections: fineExportSections(fines, { t, locale }),
  });
}

export function exportAnnualWord(report, { t, locale = 'en' }) {
  const { totals = {}, monthly, year, members = [] } = report;
  exportToWord(`Nyakabaya-Annual-Report-${year}`, {
    title: t('reports.annualTitle'),
    subtitle: t('app.familyName'),
    locale,
    t,
    sections: [
      {
        headers: [t('reports.summaryMetric'), t('reports.value')],
        rows: [
          [t('reports.totalMembers'), members.length],
          [t('reports.sessionsCreated'), totals.sessionsCreated ?? 0],
          [t('reports.completedSessions'), totals.completedSessions ?? 0],
          [t('status.present'), totals.present ?? 0],
          [t('status.absent'), totals.absent ?? 0],
          [t('status.excused'), totals.excused ?? 0],
        ],
      },
      {
        headers: [
          t('reports.month'),
          t('reports.sessionStatus'),
          t('status.present'),
          t('status.absent'),
          t('status.excused'),
          t('reports.notRecorded'),
          t('reports.completion'),
          t('reports.attendanceRate'),
        ],
        rows: monthly.map((row) => [
          monthName(row.month, locale),
          row.hasSession ? translated(row.status, t, 'status', 'status.not_created') : t('status.not_created'),
          row.present,
          row.absent,
          row.excused,
          row.notRecorded,
          `${row.completion}%`,
          row.attendanceRate === null ? 'â€”' : `${row.attendanceRate}%`,
        ]),
      },
      {
        headers: [t('members.fullName'), t('members.memberCode'), ...monthly.map((row) => monthName(row.month, locale)), t('reports.attendanceRate')],
        rows: members.map((member) => [
          member.fullName,
          member.memberCode,
          ...member.attendance.map((cell) => translated(cell.status, t, 'status', 'common.notAvailable')),
          member.summary.attendanceRate === null ? 'â€”' : `${member.summary.attendanceRate}%`,
        ]),
      },
    ],
  });
}

export function exportMemberWord(report, { t, locale = 'en' }) {
  const { member, summary, months, year } = report;
  exportToWord(`Nyakabaya-Member-Report-${member.memberCode}-${year}`, {
    title: t('reports.memberTitle'),
    subtitle: `${member.fullName} Â· ${member.memberCode}`,
    locale,
    t,
    sections: [
      {
        headers: [t('reports.memberInformation'), t('reports.value')],
        rows: [
          [t('members.memberCode'), member.memberCode],
          [t('members.fullName'), member.fullName],
          [t('members.gender'), translated(member.gender, t, 'gender')],
          [t('members.phone'), member.phone || 'â€”'],
          [t('members.email'), member.email || 'â€”'],
          [t('members.status'), translated(member.status, t, 'status')],
          [t('status.present'), summary.present],
          [t('status.absent'), summary.absent],
          [t('status.excused'), summary.excused],
          [t('reports.monthsRecorded'), summary.monthsRecorded],
          [t('reports.attendancePercentage'), `${summary.attendancePercentage}%`],
        ],
      },
      {
        headers: [t('reports.month'), t('common.status'), t('fines.amount'), t('attendance.reasonForAbsence')],
        rows: months.map((row) => {
          const monthFines = (report.fines || []).filter(
            (fine) =>
              Number(fine.originalYear) === Number(year) &&
              Number(fine.originalMonth) === Number(row.month)
          );
          const shiftedFine = monthFines.find((fine) => (fine.increased === 1 || fine.increased === true) && fine.status === 'unpaid');
          const activeFine = monthFines.find((fine) => !((fine.increased === 1 || fine.increased === true) && fine.status === 'unpaid'));
          const fineLabel = shiftedFine
            ? t('fines.shifted')
            : activeFine
              ? activeFine.status === 'paid'
                ? t('fines.paidAmountLabel', { amount: formatNumber(activeFine.amount, locale) })
                : t('fines.amountLabel', { amount: formatNumber(activeFine.amount, locale) })
              : 'â€”';
          return [
            monthName(row.month, locale),
            memberReportStatus(row, t),
            fineLabel,
            row.reason || row.notes || 'â€”',
          ];
        }),
      },
    ],
  });
}

export function exportMonthlyWord(report, { t, locale = 'en' }) {
  const { session, members, year, month } = report;
  exportToWord(`Nyakabaya-Monthly-Report-${year}-${String(month).padStart(2, '0')}`, {
    title: `${t('reports.monthlyTitle')} â€” ${monthName(month, locale)} ${year}`,
    subtitle: t('app.familyName'),
    locale,
    t,
    sections: [
      {
        headers: [t('reports.summaryMetric'), t('reports.value')],
        rows: [
          [t('reports.completion'), `${session.stats.completion}%`],
          [t('reports.attendanceRate'), `${session.stats.attendanceRate}%`],
        ],
      },
      {
        headers: [t('members.memberCode'), t('members.fullName'), t('common.status'), t('attendance.reasonForAbsence')],
        rows: members.map((row) => [
          row.memberCode,
          row.fullName,
          translated(row.attendanceStatus, t, 'status', 'status.not_recorded'),
          row.attendanceReason || 'â€”',
        ]),
      },
    ],
  });
}

export function formatGeneratedAt(locale) {
  return formatDate(new Date().toISOString(), locale);
}


