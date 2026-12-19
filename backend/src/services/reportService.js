import { query } from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { computeStats, getSessionMembers, getYearSessions } from './attendanceService.js';
import { getFineRows, getIncreaseRows, getPaymentRows } from './fineService.js';
import {
  INITIAL_FINE_AMOUNT,
  calendarNext,
  classifyFine,
  fromCents,
  isPayableInMonth,
  monthKey,
  nextSession,
  sumAmounts,
  toCents,
} from '../utils/fineRules.js';

function parseDateParts(value) {
  if (value && typeof value === 'object' && 'year' in value && 'month' in value) {
    return { year: Number(value.year), month: Number(value.month) };
  }
  const date = value instanceof Date ? value : value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

function inMonth(value, year, month) {
  const parts = parseDateParts(value);
  return Boolean(parts && parts.year === Number(year) && parts.month === Number(month));
}

function inYear(value, year) {
  const parts = parseDateParts(value);
  return Boolean(parts && parts.year === Number(year));
}

async function getSessions() {
  return query(
    `SELECT id, year, month, status, notes, finalized_at AS finalizedAt
       FROM attendance_sessions ORDER BY year, month, id`
  );
}

async function getMembers() {
  return query(
    `SELECT id, member_code AS memberCode, first_name AS firstName,
            last_name AS lastName, photo_url AS photoUrl, status
       FROM members ORDER BY first_name, last_name, id`
  );
}

async function getAttendanceRows(year) {
  return query(
    `SELECT r.session_id AS sessionId, r.member_id AS memberId, r.status,
            r.notes, r.recorded_at AS recordedAt, s.month, s.status AS sessionStatus
       FROM attendance_records r
       JOIN attendance_sessions s ON s.id = r.session_id
      WHERE s.year = ?`,
    [year]
  );
}

function attachFineDetails(fine, increases, payments) {
  return {
    ...fine,
    increaseHistory: increases.filter((entry) => entry.fineId === fine.id),
    paymentHistory: payments.filter((entry) => entry.fineId === fine.id),
  };
}

function dateKey(value) {
  const parts = parseDateParts(value);
  return parts ? monthKey(parts.year, parts.month) : null;
}

function initialDeadlineFor(fine, sessions) {
  const ownSession = sessions.find((session) => Number(session.id) === Number(fine.sessionId));
  const next = nextSession(sessions, fine.sessionId);
  if (next) {
    return { year: Number(next.year), month: Number(next.month) };
  }
  const own = ownSession || { year: fine.originalYear, month: fine.originalMonth };
  return calendarNext(own.year, own.month, 1);
}

function snapshotFine(fine, increases, payments, sessions, year, month, attach = true) {
  const context = { year: Number(year), month: Number(month) };
  const endKey = monthKey(year, month);
  const fineIncreases = increases
    .filter((entry) => Number(entry.fineId) === Number(fine.id))
    .sort((a, b) => monthKey(a.triggerYear || 0, a.triggerMonth || 0) - monthKey(b.triggerYear || 0, b.triggerMonth || 0));
  const active = fineIncreases.filter((entry) => {
    const triggerKey =
      Number.isFinite(Number(entry.triggerYear)) && Number.isFinite(Number(entry.triggerMonth))
        ? monthKey(entry.triggerYear, entry.triggerMonth)
        : dateKey(entry.createdAt);
    const reversedKey = dateKey(entry.reversedAt);
    return triggerKey !== null && triggerKey <= endKey && (reversedKey === null || reversedKey > endKey);
  });
  const increase = active.find((entry) => Number(entry.increaseStep) === 1) || null;
  const amount = increase ? increase.toAmount : fine.originalAmount ?? INITIAL_FINE_AMOUNT;
  const initialDeadline = initialDeadlineFor(fine, sessions);
  const deadlineYear = increase ? increase.deadlineYear ?? initialDeadline.year : initialDeadline.year;
  const deadlineMonth = increase ? increase.deadlineMonth ?? initialDeadline.month : initialDeadline.month;
  const payment = payments.find(
    (entry) =>
      Number(entry.fineId) === Number(fine.id) &&
      (() => {
        const key = dateKey(entry.confirmedAt);
        return key !== null && key <= endKey;
      })()
  );
  const reversalKey = dateKey(fine.reversedAt);
  const status = payment
    ? 'paid'
    : reversalKey !== null && reversalKey <= endKey && fine.status === 'reversed'
      ? 'reversed'
      : 'unpaid';
  const snapshot = {
    ...fine,
    amount,
    increased: increase ? 1 : 0,
    increasedAt: increase ? increase.createdAt : null,
    deadlineYear,
    deadlineMonth,
    status,
    category: classifyFine(
      { ...fine, amount, increased: increase ? 1 : 0, status, deadlineYear, deadlineMonth },
      context
    ),
  };
  return attach ? attachFineDetails(snapshot, increases, payments) : snapshot;
}

function amountOf(rows) {
  return sumAmounts(rows);
}

function buildMonthlyMember(line, session) {
  return {
    id: line.member.id,
    memberId: line.member.id,
    memberCode: line.member.memberCode,
    fullName: line.member.fullName,
    photoUrl: line.member.photoUrl || null,
    memberStatus: line.member.status,
    attendanceStatus: line.attendanceStatus || null,
    attendanceNotes: line.attendanceNotes || null,
    attendanceReason: ['absent', 'excused'].includes(line.attendanceStatus)
      ? line.attendanceReason || line.attendanceNotes || null
      : null,
    recordedAt: line.recordedAt || null,
    newFines: line.newFines,
    payableFines: line.payableFines,
    overdueFines: line.overdueFines,
    upcomingFines: line.upcomingFines,
    paidFines: line.paidFines,
    increasedFines: line.increasedFines,
    paymentsThisMonth: line.paymentsThisMonth,
    totalDue: line.totalDue,
    totalOutstanding: line.totalOutstanding,
    totalPaidThisMonth: line.totalPaidThisMonth,
    totalNewFines: line.totalNewFines,
    sessionId: session?.id || null,
  };
}

export async function getMonthlyReport(year, month) {
  const sessions = await getSessions();
  const members = await getMembers();
  const currentSession = sessions.find(
    (session) => Number(session.year) === Number(year) && Number(session.month) === Number(month)
  ) || null;
  const sessionData = currentSession ? await getSessionMembers(currentSession.id) : null;
  const recordByMember = new Map((sessionData?.members || []).map((row) => [Number(row.id), row]));
  const allFines = await getFineRows();
  const increases = await getIncreaseRows();
  const payments = await getPaymentRows();
  const context = { year: Number(year), month: Number(month) };

  const finesForMonth = allFines
    .map((fine) => snapshotFine(fine, increases, payments, sessions, year, month))
    .filter((fine) => {
      if (fine.status === 'reversed' || fine.status === 'refunded') return false;
      const originated = monthKey(fine.originalYear, fine.originalMonth) <= monthKey(year, month);
      const paymentThisMonth = fine.paymentHistory.some((payment) => inMonth(payment.confirmedAt, year, month));
      return originated || paymentThisMonth;
    });

  const lines = members.map((member) => {
    const memberFines = finesForMonth.filter((fine) => Number(fine.memberId) === Number(member.id));
    const record = recordByMember.get(Number(member.id));
    const newFines = memberFines.filter(
      (fine) =>
        Number(fine.originalYear) === Number(year) &&
        Number(fine.originalMonth) === Number(month) &&
        currentSession?.status === 'completed'
    );
    const payableFines = memberFines.filter(
      (fine) => fine.status === 'unpaid' && classifyFine(fine, context) === 'payable'
    );
    const overdueFines = memberFines.filter(
      (fine) => fine.status === 'unpaid' && classifyFine(fine, context) === 'overdue'
    );
    const upcomingFines = memberFines.filter(
      (fine) => fine.status === 'unpaid' && classifyFine(fine, context) === 'upcoming'
    );
    const paymentsThisMonth = payments.filter(
      (payment) =>
        memberFines.some((fine) => Number(fine.id) === Number(payment.fineId)) &&
        inMonth(payment.confirmedAt, year, month)
    );
    const paidFines = memberFines.filter(
      (fine) => fine.status === 'paid' && paymentsThisMonth.some((payment) => Number(payment.fineId) === Number(fine.id))
    );
    const increasedFines = increases.filter(
      (entry) =>
        memberFines.some((fine) => Number(fine.id) === Number(entry.fineId)) &&
        !entry.reversedAt &&
        inMonth(entry.triggerYear ? { year: entry.triggerYear, month: entry.triggerMonth } : entry.createdAt, year, month)
    );
    const dueFines = memberFines.filter((fine) =>
      isPayableInMonth(fine, year, month)
    );

    return {
      member: { ...member, fullName: `${member.firstName} ${member.lastName}`.trim() },
      attendanceStatus: record?.attendanceStatus || null,
      attendanceNotes: record?.attendanceNotes || null,
      attendanceReason: ['absent', 'excused'].includes(record?.attendanceStatus)
        ? record?.attendanceReason || record?.attendanceNotes || null
        : null,
      recordedAt: record?.recordedAt || null,
      newFines,
      payableFines,
      overdueFines,
      upcomingFines,
      paidFines,
      increasedFines,
      paymentsThisMonth,
      totalDue: amountOf(dueFines),
      totalOutstanding: amountOf(memberFines.filter((fine) => fine.status === 'unpaid')),
      totalPaidThisMonth: amountOf(paymentsThisMonth),
      totalNewFines: amountOf(newFines, (fine) => fine.originalAmount),
    };
  });

  const stats = sessionData?.session?.stats || computeStats({
    eligible: members.filter((member) => member.status === 'active').length,
  });

  const summary = {
    ...stats,
    totalNewFines: lines.length ? sumAmounts(lines.map((line) => ({ amount: line.totalNewFines }))) : '0.00',
    totalDue: sumAmounts(lines.map((line) => ({ amount: line.totalDue }))),
    totalOutstanding: sumAmounts(lines.map((line) => ({ amount: line.totalOutstanding }))),
    totalPaidThisMonth: sumAmounts(lines.map((line) => ({ amount: line.totalPaidThisMonth }))),
    totalPayableFines: finesForMonth.filter(
      (fine) => fine.status === 'unpaid' && classifyFine(fine, context) === 'payable'
    ).length,
    totalUpcomingFines: finesForMonth.filter((fine) => classifyFine(fine, context) === 'upcoming').length,
    totalOverdueFines: finesForMonth.filter((fine) => classifyFine(fine, context) === 'overdue').length,
  };

  return {
    year: Number(year),
    month: Number(month),
    session: sessionData?.session || null,
    summary,
    fines: finesForMonth,
    members: lines.map((line) => buildMonthlyMember(line, currentSession)),
  };
}

function fineSummaryFor(fines, increases, payments, year) {
  const endKey = monthKey(year, 12);
  const generated = fines.filter(
    (fine) => Number(fine.originalYear) === Number(year) && fine.status !== 'reversed'
  );
  const becamePayable = fines.filter(
    (fine) =>
      fine.status !== 'reversed' &&
      (monthKey(fine.deadlineYear, fine.deadlineMonth) <= endKey ||
        (!fine.deadlineYear && Number(fine.originalYear) < Number(year)))
  );
  const paidInYear = payments.filter((payment) => inYear(payment.confirmedAt, year));
  const unpaid = fines.filter((fine) => fine.status === 'unpaid');
  const outstanding = unpaid.filter(
    (fine) => monthKey(fine.deadlineYear, fine.deadlineMonth) <= endKey || Number(fine.originalYear) <= Number(year)
  );
  const carriedForward = unpaid.filter((fine) => Number(fine.originalYear) < Number(year));

  return {
    totalOriginalFinesGenerated: amountOf(generated, (fine) => fine.originalAmount),
    totalBecamePayable: amountOf(becamePayable),
    totalFinesPaid: amountOf(paidInYear),
    totalOutstandingBalance: amountOf(outstanding),
    carriedForwardBalance: amountOf(carriedForward),
    totalGeneratedCount: generated.length,
    totalPaidCount: paidInYear.length,
    totalOutstandingCount: outstanding.length,
    totalIncreaseCount: increases.filter((entry) => !entry.reversedAt && inYear(entry.createdAt, year)).length,
  };
}

function monthlyFineBreakdown(fines, increases, payments, year, sessions) {
  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    const snapshots = fines.map((fine) =>
      snapshotFine(fine, increases, payments, sessions, year, month, false)
    );
    const generated = snapshots.filter(
      (fine) => Number(fine.originalYear) === Number(year) && Number(fine.originalMonth) === month && fine.status !== 'reversed'
    );
    const payable = snapshots.filter(
      (fine) => Number(fine.deadlineYear) === Number(year) && Number(fine.deadlineMonth) === month
    );
    const increased = increases.filter(
      (entry) =>
        !entry.reversedAt &&
        (entry.triggerYear
          ? Number(entry.triggerYear) === Number(year) && Number(entry.triggerMonth) === month
          : inMonth(entry.createdAt, year, month))
    );
    const paid = payments.filter((payment) => inMonth(payment.confirmedAt, year, month));
    const due = snapshots.filter((fine) => isPayableInMonth(fine, year, month));
    const outstanding = snapshots.filter(
      (fine) => fine.status === 'unpaid' && monthKey(fine.deadlineYear, fine.deadlineMonth) <= monthKey(year, month)
    );
    return {
      month,
      generatedCount: generated.length,
      generatedAmount: amountOf(generated, (fine) => fine.originalAmount),
      payableCount: payable.length,
      payableAmount: amountOf(payable),
      increasedCount: increased.length,
      increasedAmount: fromCents(
        increased.reduce((total, entry) => total + toCents(entry.toAmount) - toCents(entry.fromAmount), 0)
      ),
      paidCount: paid.length,
      paidAmount: amountOf(paid),
      amountDue: amountOf(due),
      outstandingBalance: amountOf(outstanding),
    };
  });
}

function buildAttendanceMatrix(memberId, attendanceRows, sessions) {
  return sessions.map((session) => {
    const record = attendanceRows.find(
      (row) => Number(row.memberId) === Number(memberId) && Number(row.sessionId) === Number(session.id)
    );
    return {
      month: Number(session.month),
      status: record?.status || (session.status === 'completed' ? 'not_recorded' : 'no_session'),
      hasSession: true,
      sessionId: Number(session.id),
      sessionStatus: session.status,
      notes: record?.notes || null,
      recordedAt: record?.recordedAt || null,
    };
  });
}

function fillMissingMonths(matrix, year, sessions) {
  const byMonth = new Map(matrix.map((entry) => [Number(entry.month), entry]));
  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    if (byMonth.has(month)) return byMonth.get(month);
    const session = sessions.find((entry) => Number(entry.month) === month);
    return {
      month,
      status: session ? 'not_recorded' : 'no_session',
      hasSession: Boolean(session),
      sessionId: session ? Number(session.id) : null,
      sessionStatus: session?.status || 'not_created',
      notes: null,
      recordedAt: null,
    };
  });
}

export async function getAnnualReport(year) {
  const yearSessions = await getYearSessions(year);
  const members = await getMembers();
  const attendanceRows = await getAttendanceRows(year);
  const [allFines, increases, payments] = await Promise.all([
    getFineRows(),
    getIncreaseRows(),
    getPaymentRows(),
  ]);
  const sessions = await getSessions();
  const fines = allFines.map((fine) => snapshotFine(fine, increases, payments, sessions, year, 12));
  const fineBreakdown = monthlyFineBreakdown(fines, increases, payments, year, sessions);

  const memberReports = members.map((member) => {
    const memberFines = fines.filter(
      (fine) =>
        Number(fine.memberId) === Number(member.id) &&
        (Number(fine.originalYear) === Number(year) ||
          fine.status === 'unpaid' ||
          fine.paymentHistory.some((payment) => inYear(payment.confirmedAt, year)))
    );
    const memberIncreases = increases.filter((entry) =>
      memberFines.some((fine) => Number(fine.id) === Number(entry.fineId))
    );
    const memberPayments = payments.filter((payment) =>
      memberFines.some((fine) => Number(fine.id) === Number(payment.fineId))
    );
    const memberAttendance = attendanceRows.filter((row) => Number(row.memberId) === Number(member.id));
    const present = memberAttendance.filter((row) => row.status === 'present' && row.sessionStatus === 'completed').length;
    const absent = memberAttendance.filter((row) => row.status === 'absent' && row.sessionStatus === 'completed').length;
    const excused = memberAttendance.filter((row) => row.status === 'excused' && row.sessionStatus === 'completed').length;
    const monthsRecorded = new Set(memberAttendance.map((row) => Number(row.month))).size;
    const sessionsAvailable = yearSessions.filter((session) => session.status === 'completed').length;
    const attendanceRate = monthsRecorded > 0 ? Math.round((present / monthsRecorded) * 100) : null;

    return {
      id: Number(member.id),
      memberId: Number(member.id),
      memberCode: member.memberCode,
      fullName: `${member.firstName} ${member.lastName}`.trim(),
      photoUrl: member.photoUrl || null,
      status: member.status,
      attendance: fillMissingMonths(buildAttendanceMatrix(member.id, attendanceRows, yearSessions), year, yearSessions),
      summary: {
        present,
        absent,
        excused,
        monthsRecorded,
        sessionsAvailable,
        attendanceRate,
      },
      fines: memberFines,
      fineSummary: fineSummaryFor(memberFines, memberIncreases, memberPayments, year),
      monthlyFines: monthlyFineBreakdown(memberFines, memberIncreases, memberPayments, year, sessions),
    };
  });

  const allYearFines = fines.filter(
    (fine) =>
      Number(fine.originalYear) === Number(year) ||
      fine.status === 'unpaid' ||
      fine.paymentHistory.some((payment) => inYear(payment.confirmedAt, year))
  );
  const allYearIncreases = increases.filter((entry) =>
    allYearFines.some((fine) => Number(fine.id) === Number(entry.fineId))
  );
  const allYearPayments = payments.filter((payment) =>
    allYearFines.some((fine) => Number(fine.id) === Number(payment.fineId))
  );

  const totals = yearSessions.reduce(
    (acc, session) => {
      acc.recorded += session.stats.recorded;
      acc.present += session.stats.present;
      acc.absent += session.stats.absent;
      acc.excused += session.stats.excused;
      return acc;
    },
    { recorded: 0, present: 0, absent: 0, excused: 0 }
  );

  const summary = {
    totalMembers: members.length,
    sessionsCreated: yearSessions.length,
    completedSessions: yearSessions.filter((session) => session.status === 'completed').length,
    totalRecords: totals.recorded,
    totalPresent: totals.present,
    totalAbsent: totals.absent,
    totalExcused: totals.excused,
    averageAttendanceRate:
      yearSessions.length > 0
        ? Math.round(yearSessions.reduce((sum, session) => sum + session.stats.attendanceRate, 0) / yearSessions.length)
        : 0,
    averageCompletion:
      yearSessions.length > 0
        ? Math.round(yearSessions.reduce((sum, session) => sum + session.stats.completion, 0) / yearSessions.length)
        : 0,
    ...fineSummaryFor(allYearFines, allYearIncreases, allYearPayments, year),
  };

  return {
    year: Number(year),
    summary,
    totals: {
      sessionsCreated: summary.sessionsCreated,
      completedSessions: summary.completedSessions,
      recorded: totals.recorded,
      present: totals.present,
      absent: totals.absent,
      excused: totals.excused,
    },
    monthly: yearSessions.map((session) => {
      const entry = fineBreakdown[Number(session.month) - 1] || {};
      return {
        month: Number(session.month),
        hasSession: true,
        sessionId: Number(session.id),
        status: session.status,
        sessionDate: session.stats.attendanceDate || session.finalizedAt || null,
        present: session.stats.present,
        absent: session.stats.absent,
        excused: session.stats.excused,
        notRecorded: session.stats.notRecorded,
        completion: session.stats.completion,
        attendanceRate: session.stats.attendanceRate,
        ...entry,
      };
    }).concat(
      Array.from({ length: 12 }, (_, index) => index + 1)
        .filter((month) => !yearSessions.some((session) => Number(session.month) === month))
        .map((month) => ({
          month,
          hasSession: false,
          sessionId: null,
          status: 'not_created',
          sessionDate: null,
          present: 0,
          absent: 0,
          excused: 0,
          notRecorded: 0,
          completion: 0,
          attendanceRate: null,
          ...(fineBreakdown[month - 1] || {}),
        }))
    ).sort((a, b) => a.month - b.month),
    members: memberReports,
    fines: allYearFines,
  };
}

export async function getMemberAnnualReport(memberId, year) {
  const memberRow = await query(
    `SELECT id, member_code AS memberCode, first_name AS firstName, last_name AS lastName,
            gender, phone, email, photo_url AS photoUrl, notes, status, registered_at AS registeredAt
       FROM members WHERE id = ?`,
    [memberId]
  );
  if (memberRow.length === 0) throw ApiError.notFound('Member not found');
  const member = { ...memberRow[0], fullName: `${memberRow[0].firstName} ${memberRow[0].lastName}`.trim() };
  const yearSessions = await getYearSessions(year);
  const attendanceRows = await getAttendanceRows(year);
  const [allFines, increases, payments] = await Promise.all([
    getFineRows(),
    getIncreaseRows(),
    getPaymentRows(),
  ]);
  const sessions = await getSessions();
  const fines = allFines
    .map((fine) => snapshotFine(fine, increases, payments, sessions, year, 12))
    .filter(
      (fine) =>
        Number(fine.memberId) === Number(memberId) &&
        (Number(fine.originalYear) === Number(year) ||
          fine.status === 'unpaid' ||
          fine.paymentHistory.some((payment) => inYear(payment.confirmedAt, year)))
    );
  const memberIncreases = increases.filter((entry) =>
    fines.some((fine) => Number(fine.id) === Number(entry.fineId))
  );
  const memberPayments = payments.filter((payment) =>
    fines.some((fine) => Number(fine.id) === Number(payment.fineId))
  );

  const months = Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    const session = yearSessions.find((entry) => Number(entry.month) === month);
    const record = attendanceRows.find(
      (row) => Number(row.month) === month && Number(row.memberId) === Number(memberId)
    );
    const monthFines = fines.filter(
      (fine) => Number(fine.originalYear) === Number(year) && Number(fine.originalMonth) === month
    );
    return {
      month,
      sessionId: session ? Number(session.id) : null,
      status: record?.status || null,
      notes: record?.notes || null,
      sessionStatus: session?.status || 'not_created',
      recordedAt: record?.recordedAt || null,
      fineCount: monthFines.length,
      fineAmount: amountOf(monthFines, (fine) => fine.originalAmount),
    };
  });

  const present = months.filter((entry) => entry.status === 'present' && entry.sessionStatus === 'completed').length;
  const absent = months.filter((entry) => entry.status === 'absent' && entry.sessionStatus === 'completed').length;
  const excused = months.filter((entry) => entry.status === 'excused' && entry.sessionStatus === 'completed').length;
  const monthsRecorded = months.filter((entry) => entry.status).length;

  return {
    member,
    year: Number(year),
    summary: {
      present,
      absent,
      excused,
      monthsRecorded,
      sessionsAvailable: yearSessions.filter((session) => session.status === 'completed').length,
      attendancePercentage: monthsRecorded > 0 ? Math.round((present / monthsRecorded) * 100) : 0,
    },
    months,
    fines,
    fineSummary: fineSummaryFor(fines, memberIncreases, memberPayments, year),
    monthlyFines: monthlyFineBreakdown(fines, memberIncreases, memberPayments, year, sessions),
  };
}
