import { query, queryOne } from '../config/db.js';
import { getYearSessions, listSessions, MONTH_NAMES } from './attendanceService.js';

export async function getDashboard(selectedYear) {
  const now = new Date();
  const actualYear = now.getFullYear();
  const parsedYear = Number(selectedYear);
  const year =
    Number.isInteger(parsedYear) && parsedYear >= 1900 && parsedYear <= 2200
      ? parsedYear
      : actualYear;
  const currentMonth = now.getMonth() + 1;

  const memberRow = await queryOne(
    `SELECT
       COUNT(*) AS total,
       SUM(status = 'active') AS active,
       SUM(status = 'inactive') AS inactive
     FROM members`
  );

  const yearSessions = await getYearSessions(year);
  const sessionByMonth = new Map(yearSessions.map((session) => [session.month, session]));
  const currentSession = sessionByMonth.get(currentMonth) || null;

  const latestRows = await listSessions({ page: 1, limit: 5, year });
  const latestSessions = latestRows.sessions;
  const latestSession = latestSessions[0] || null;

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

  const calendar = [];
  for (let month = 1; month <= 12; month += 1) {
    const session = sessionByMonth.get(month);
    calendar.push({
      month,
      monthName: MONTH_NAMES[month - 1],
      hasSession: Boolean(session),
      sessionId: session?.id || null,
      status: session?.status || 'not_created',
      attendanceRate: session ? session.stats.attendanceRate : null,
      completion: session ? session.stats.completion : 0,
      recorded: session ? session.stats.recorded : 0,
      present: session ? session.stats.present : 0,
      absent: session ? session.stats.absent : 0,
      excused: session ? session.stats.excused : 0,
      totalEligible: session ? session.stats.totalEligible : 0,
    });
  }

  const recentActivity = await query(
    `SELECT r.id, r.status, r.notes, r.recorded_at AS recordedAt,
            m.id AS memberId, m.member_code AS memberCode,
            m.first_name AS firstName, m.last_name AS lastName,
            s.id AS sessionId, s.year, s.month,
            u.full_name AS recordedByName
       FROM attendance_records r
       JOIN members m ON m.id = r.member_id
        JOIN attendance_sessions s ON s.id = r.session_id
        JOIN users u ON u.id = r.recorded_by

       WHERE s.year = ?
       ORDER BY r.recorded_at DESC, r.id DESC
       LIMIT 10`,
    [year]
  );

  const latestWithRecords = latestSession && latestSession.stats.recorded > 0 ? latestSession : null;

  return {
    generatedAt: new Date().toISOString(),
    currentYear: year,
    selectedYear: year,
    actualYear,
    currentMonth,
    statistics: {
      totalMembers: Number(memberRow.total || 0),
      activeMembers: Number(memberRow.active || 0),
      inactiveMembers: Number(memberRow.inactive || 0),
      completedSessions: yearSessions.filter((session) => session.status === 'completed').length,
      sessionsCreated: yearSessions.length,
      latestAttendanceRate: latestWithRecords ? latestWithRecords.stats.attendanceRate : null,
      latestSessionId: latestSession?.id || null,
      latestSessionLabel: latestSession ? `${MONTH_NAMES[latestSession.month - 1]} ${latestSession.year}` : null,
      currentMonthStatus: currentSession ? currentSession.status : 'not_created',
      currentMonthLabel: `${MONTH_NAMES[currentMonth - 1]} ${year}`,
      currentMonthAttendanceRate: currentSession ? currentSession.stats.attendanceRate : null,
    },
    yearTotals: totals,
    calendar,
    distribution: {
      present: totals.present,
      absent: totals.absent,
      excused: totals.excused,
    },
    latestSessions,
    recentActivity: recentActivity.map((row) => ({
      ...row,
      fullName: `${row.firstName} ${row.lastName}`.trim(),
    })),
  };
}
