import { query, queryOne, withTransaction } from '../config/db.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import ApiError from '../utils/ApiError.js';
import { logAudit } from '../utils/audit.js';
import { acquireFineLock, processCompletedSessions, releaseFineLock, revertIncreasesForSession, reverseFineForCorrection, reinstateFineForCorrection } from './fineService.js';
import { getSettingsMap } from './settingsService.js';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SESSION_SELECT = `
  SELECT s.id, s.year, s.month, s.status, s.notes,
         s.created_at AS createdAt, s.finalized_at AS finalizedAt,
         u.full_name AS createdByName, f.full_name AS finalizedByName
    FROM attendance_sessions s
    JOIN users u ON u.id = s.created_by
    LEFT JOIN users f ON f.id = s.finalized_by
`;

export function normalizeAttendanceReason(status, value) {
  if (status === 'present') return null;
  const reason = String(value ?? '').trim();
  return reason ? reason.slice(0, 255) : null;
}

async function getAttendanceSettings() {
  const settings = await getSettingsMap();
  return {
    allowDraft: String(settings.allow_draft_attendance) !== 'false',
    requireReason: String(settings.require_notes_for_absence) === 'true',
  };
}

export function computeStats(input = {}) {
  const eligible = Math.max(Number(input.eligible) || 0, 0);
  const rawRecorded = Math.max(Number(input.recorded) || 0, 0);
  const recorded = Math.min(rawRecorded, eligible || rawRecorded);
  const present = Math.max(Number(input.present) || 0, 0);
  const absent = Math.max(Number(input.absent) || 0, 0);
  const excused = Math.max(Number(input.excused) || 0, 0);
  const notRecorded = Math.max(eligible - recorded, 0);
  const completion = eligible > 0 ? Math.round((recorded / eligible) * 100) : 0;
  const attendanceRate = recorded > 0 ? Math.round((present / recorded) * 100) : 0;
  return {
    totalEligible: eligible,
    recorded,
    present,
    absent,
    excused,
    notRecorded,
    completion,
    attendanceRate,
  };
}

async function getStatsForSessions(ids) {
  if (ids.length === 0) return new Map();
  const placeholders = ids.map(() => '?').join(', ');
  const counts = await query(
    `SELECT session_id AS sessionId,
            COUNT(*) AS recorded,
            SUM(status = 'present') AS present,
            SUM(status = 'absent') AS absent,
            SUM(status = 'excused') AS excused,
            MIN(recorded_at) AS attendanceDate,
            DATE(MIN(recorded_at)) = CURDATE() AS editableToday
       FROM attendance_records
      WHERE session_id IN (${placeholders})
      GROUP BY session_id`,
    ids
  );
  const eligible = Number(
    (await queryOne(`SELECT COUNT(*) AS total FROM members WHERE status = 'active'`)).total || 0
  );
  return new Map(
    counts.map((row) => [
      Number(row.sessionId),
      {
        ...computeStats({ eligible, ...row }),
        attendanceDate: row.attendanceDate || null,
        isEditableToday: row.attendanceDate ? Boolean(row.editableToday) : true,
      },
    ])
  );
}

export async function autoFinalizePastSessions() {
  const candidates = await query(
    `SELECT s.id, s.year, s.month, s.created_by AS createdBy,
            DATE_ADD(DATE(MIN(r.recorded_at)), INTERVAL 1 DAY) AS finalizedAt
       FROM attendance_sessions s
       JOIN attendance_records r ON r.session_id = s.id
      WHERE s.status <> 'completed'
      GROUP BY s.id
     HAVING DATE(MIN(r.recorded_at)) < CURDATE()`
  );
  if (candidates.length === 0) return;

  await withTransaction(async (connection) => {
    await acquireFineLock(connection);
    try {
      for (const session of candidates) {
        await connection.query(
          `UPDATE attendance_sessions
              SET status = 'completed', finalized_by = ?, finalized_at = ?
            WHERE id = ? AND status <> 'completed'`,
          [session.createdBy, session.finalizedAt, session.id]
        );
        await logAudit(
          {
            userId: null,
            action: 'attendance.session.auto_finalize',
            entityType: 'attendance_session',
            entityId: session.id,
            details: { year: Number(session.year), month: Number(session.month) },
            connection,
          },
          connection
        );
      }
      await processCompletedSessions(connection, null);
    } finally {
      await releaseFineLock(connection);
    }
  });
}

async function serializeSession(session, stats) {
  const stat = stats.get(Number(session.id)) || {
    ...computeStats({ eligible: Number((await queryOne(`SELECT COUNT(*) AS total FROM members WHERE status = 'active'`)).total || 0) }),
    attendanceDate: null,
    isEditableToday: true,
  };
  const attendanceDate = stat.attendanceDate || null;
  const meetingDate = attendanceDate || session.finalizedAt || session.createdAt || null;
  return {
    ...session,
    attendanceDate,
    isEditableToday: stat.isEditableToday,
    meetingDate,
    stats: { ...stat },
  };
}

export async function listSessions(params = {}) {
  await autoFinalizePastSessions();
  const { page, limit, offset } = parsePagination(params);
  const conditions = [];
  const values = [];
  if (params.year) {
    conditions.push('s.year = ?');
    values.push(params.year);
  }
  if (params.status && params.status !== 'all') {
    conditions.push('s.status = ?');
    values.push(params.status);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM attendance_sessions s ${where}`, values);
  const rows = await query(
    `${SESSION_SELECT} ${where} ORDER BY s.year DESC, s.month DESC, s.id DESC LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );
  const stats = await getStatsForSessions(rows.map((row) => row.id));
  const sessions = [];
  for (const row of rows) sessions.push(await serializeSession(row, stats));
  return {
    sessions,
    meta: buildPaginationMeta(Number(countRow.total), page, limit),
  };
}

export async function getYearSessions(year) {
  await autoFinalizePastSessions();
  const rows = await query(
    `${SESSION_SELECT} WHERE s.year = ? ORDER BY s.month ASC, s.id ASC`,
    [year]
  );
  const stats = await getStatsForSessions(rows.map((row) => row.id));
  const sessions = [];
  for (const row of rows) sessions.push(await serializeSession(row, stats));
  return sessions;
}

export async function getSessionById(id) {
  await autoFinalizePastSessions();
  const row = await queryOne(`${SESSION_SELECT} WHERE s.id = ?`, [id]);
  if (!row) throw ApiError.notFound('Attendance meeting not found');
  const stats = await getStatsForSessions([row.id]);
  return serializeSession(row, stats);
}

export async function getSessionMembers(sessionId) {
  const session = await getSessionById(sessionId);
  const rows = await query(
    `SELECT m.id, m.member_code AS memberCode, m.first_name AS firstName,
            m.last_name AS lastName, m.photo_url AS photoUrl, m.status AS memberStatus,
            r.status AS attendanceStatus, r.notes AS attendanceNotes, r.notes AS attendanceReason,
            r.recorded_at AS recordedAt, u.full_name AS recordedByName
       FROM members m
       LEFT JOIN attendance_records r
         ON r.member_id = m.id AND r.session_id = ?
       LEFT JOIN users u ON u.id = r.recorded_by
      WHERE m.status = 'active' OR r.id IS NOT NULL
      ORDER BY m.first_name ASC, m.last_name ASC, m.id ASC`,
    [sessionId]
  );
  return {
    session,
    members: rows.map((row) => ({ ...row, fullName: `${row.firstName} ${row.lastName}`.trim() })),
  };
}

async function assertEditableSession(connection, sessionId) {
  const [sessionRows] = await connection.query(
    `${SESSION_SELECT} WHERE s.id = ? FOR UPDATE`,
    [sessionId]
  );
  const session = sessionRows[0];
  if (!session) throw ApiError.notFound('Attendance meeting not found');
  if (session.status === 'completed') {
    throw ApiError.badRequest('Reopen this meeting before changing attendance');
  }
    const [records] = await connection.query(
      `SELECT MIN(recorded_at) AS firstRecorded,
              DATE(MIN(recorded_at)) = CURDATE() AS editableToday
         FROM attendance_records
        WHERE session_id = ?`,
      [sessionId]
    );
    const firstRecorded = records[0]?.firstRecorded;
    if (firstRecorded && !records[0].editableToday) {
    throw ApiError.badRequest('This meeting can only be edited on the day attendance was recorded');
  }
  return session;
}

export async function createSession(payload, actor, ipAddress = null) {
  const duplicate = await queryOne(
    'SELECT id FROM attendance_sessions WHERE year = ? AND month = ?',
    [payload.year, payload.month]
  );
  if (duplicate) throw ApiError.conflict('A meeting already exists for this month');

  const sessionId = await withTransaction(async (connection) => {
    const [result] = await connection.query(
      `INSERT INTO attendance_sessions (year, month, status, notes, created_by)
       VALUES (?, ?, 'draft', ?, ?)`,
      [payload.year, payload.month, payload.notes || null, actor.id]
    );
    await logAudit(
      {
        userId: actor.id,
        action: 'attendance.session.create',
        entityType: 'attendance_session',
        entityId: result.insertId,
        details: { year: Number(payload.year), month: Number(payload.month) },
        ipAddress,
        connection,
      },
      connection
    );
    return result.insertId;
  });
  return getSessionById(sessionId);
}

export async function updateSession(id, payload, actor, ipAddress = null) {
  const session = await queryOne('SELECT id, status FROM attendance_sessions WHERE id = ?', [id]);
  if (!session) throw ApiError.notFound('Attendance meeting not found');
  if (session.status === 'completed') {
    throw ApiError.badRequest('Reopen this meeting before editing it');
  }
  if (payload.notes === undefined) throw ApiError.badRequest('No changes were provided');
  await query('UPDATE attendance_sessions SET notes = ? WHERE id = ?', [payload.notes || null, id]);
  await logAudit({
    userId: actor.id,
    action: 'attendance.session.update',
    entityType: 'attendance_session',
    entityId: id,
    details: { notes: payload.notes || null },
    ipAddress,
  });
  return getSessionById(id);
}

export async function saveRecords(sessionId, records, actor, ipAddress = null) {
  await autoFinalizePastSessions();
  const settings = await getAttendanceSettings();
  await withTransaction(async (connection) => {
    await assertEditableSession(connection, sessionId);
    const [members] = await connection.query(
      `SELECT id, status FROM members WHERE id IN (${records.map(() => '?').join(', ')})`,
      records.map((record) => record.memberId)
    );
    const memberIds = new Set(members.map((row) => Number(row.id)));
    if (memberIds.size !== records.length) {
      throw ApiError.badRequest('One or more selected members do not exist');
    }

    if (settings.requireReason) {
      const missingReason = records.some(
        (record) =>
          ['absent', 'excused'].includes(record.status) &&
          !normalizeAttendanceReason(
            record.status,
            record.reason === undefined ? record.notes : record.reason
          )
      );
      if (missingReason) {
        throw ApiError.badRequest('A reason is required for absent or excused members');
      }
    }

    if (!settings.allowDraft) {
      const [activeRows] = await connection.query(
        "SELECT COUNT(*) AS total FROM members WHERE status = 'active'"
      );
      const activeRecorded = members.filter((row) => row.status === 'active').length;
      if (activeRecorded < Number(activeRows[0]?.total || 0)) {
        throw ApiError.badRequest('Every active member must be recorded in this meeting');
      }
    }

    for (const record of records) {
      const reason = normalizeAttendanceReason(
        record.status,
        record.reason === undefined ? record.notes : record.reason
      );
      await connection.query(
        `INSERT INTO attendance_records (session_id, member_id, status, notes, recorded_by)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           status = VALUES(status), notes = VALUES(notes), recorded_by = VALUES(recorded_by),
           updated_at = CURRENT_TIMESTAMP`,
        [sessionId, record.memberId, record.status, reason, actor.id]
      );
    }
    await connection.query(
      `UPDATE attendance_sessions SET status = 'in_progress' WHERE id = ? AND status = 'draft'`,
      [sessionId]
    );
    await logAudit(
      {
        userId: actor.id,
        action: 'attendance.records.save',
        entityType: 'attendance_session',
        entityId: sessionId,
        details: { count: records.length },
        ipAddress,
        connection,
      },
      connection
    );
  });
  return getSessionMembers(sessionId);
}

export async function updateRecord(recordId, payload, actor, ipAddress = null) {
  await autoFinalizePastSessions();
  const settings = await getAttendanceSettings();
  return withTransaction(async (connection) => {
    const [rows] = await connection.query(
      `SELECT r.id, r.session_id AS sessionId, r.member_id AS memberId, r.status,
              s.status AS sessionStatus
         FROM attendance_records r
         JOIN attendance_sessions s ON s.id = r.session_id
        WHERE r.id = ?
        FOR UPDATE`,
      [recordId]
    );
    const record = rows[0];
    if (!record) throw ApiError.notFound('Attendance record not found');
    await assertEditableSession(connection, record.sessionId);

    const nextStatus = payload.status === undefined ? record.status : payload.status;
    let nextNotes = record.notes;
    if (nextStatus === 'present') {
      nextNotes = null;
    } else if (payload.reason !== undefined || payload.notes !== undefined) {
      nextNotes = normalizeAttendanceReason(
        nextStatus,
        payload.reason === undefined ? payload.notes : payload.reason
      );
    }
    if (nextStatus === undefined) throw ApiError.badRequest('No changes were provided');
    if (
      settings.requireReason &&
      ['absent', 'excused'].includes(nextStatus) &&
      !String(nextNotes ?? '').trim()
    ) {
      throw ApiError.badRequest('A reason is required for absent or excused members');
    }

    if (record.status === 'absent' && ['present', 'excused'].includes(nextStatus)) {
      await reverseFineForCorrection(connection, record, actor, ipAddress);
    }
    if (record.status !== 'absent' && nextStatus === 'absent') {
      await reinstateFineForCorrection(connection, record, actor, ipAddress);
    }

    await connection.query(
      'UPDATE attendance_records SET status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [nextStatus, nextNotes, recordId]
    );
    await logAudit(
      {
        userId: actor.id,
        action: 'attendance.record.update',
        entityType: 'attendance_record',
        entityId: recordId,
        details: { from: record.status, to: nextStatus, memberId: Number(record.memberId) },
        ipAddress,
        connection,
      },
      connection
    );
    return { recordId: Number(recordId), sessionId: Number(record.sessionId), status: nextStatus };
  });
}

export async function finalizeSession(id, actor, ipAddress = null) {
  const settings = await getAttendanceSettings();
  await withTransaction(async (connection) => {
    await acquireFineLock(connection);
    try {
      const [sessionRows] = await connection.query(
        `${SESSION_SELECT} WHERE s.id = ? FOR UPDATE`,
        [id]
      );
      const session = sessionRows[0];
      if (!session) throw ApiError.notFound('Attendance meeting not found');
      if (session.status === 'completed') return;

      const [countRows] = await connection.query(
        'SELECT COUNT(*) AS total FROM attendance_records WHERE session_id = ?',
        [id]
      );
      if (Number(countRows[0].total) === 0) {
        throw ApiError.badRequest('Save attendance records before finalizing this meeting');
      }

      if (!settings.allowDraft) {
        const [activeRows] = await connection.query(
          "SELECT COUNT(*) AS total FROM members WHERE status = 'active'"
        );
        const [activeRecordedRows] = await connection.query(
          `SELECT COUNT(*) AS total
             FROM attendance_records r
             JOIN members m ON m.id = r.member_id
            WHERE r.session_id = ? AND m.status = 'active'`,
          [id]
        );
        if (Number(activeRecordedRows[0].total) < Number(activeRows[0]?.total || 0)) {
          throw ApiError.badRequest('Every active member must be recorded in this meeting');
        }
      }

      await connection.query(
        `UPDATE attendance_sessions
            SET status = 'completed', finalized_by = ?, finalized_at = NOW()
          WHERE id = ?`,
        [actor.id, id]
      );
      await processCompletedSessions(connection, actor, ipAddress);
      await logAudit(
        {
          userId: actor.id,
          action: 'attendance.session.finalize',
          entityType: 'attendance_session',
          entityId: id,
          details: { year: Number(session.year), month: Number(session.month) },
          ipAddress,
          connection,
        },
        connection
      );
    } finally {
      await releaseFineLock(connection);
    }
  });
  return getSessionById(id);
}

export async function reopenSession(id, actor, ipAddress = null) {
  await withTransaction(async (connection) => {
    await acquireFineLock(connection);
    try {
      const [sessionRows] = await connection.query(`${SESSION_SELECT} WHERE s.id = ? FOR UPDATE`, [id]);
      const session = sessionRows[0];
      if (!session) throw ApiError.notFound('Attendance meeting not found');
      if (session.status !== 'completed') return;

      await connection.query(
        `UPDATE attendance_sessions
            SET status = 'in_progress', finalized_by = NULL, finalized_at = NULL
          WHERE id = ?`,
        [id]
      );
      await revertIncreasesForSession(connection, id, actor, ipAddress);
      await logAudit(
        {
          userId: actor.id,
          action: 'attendance.session.reopen',
          entityType: 'attendance_session',
          entityId: id,
          details: { year: Number(session.year), month: Number(session.month) },
          ipAddress,
          connection,
        },
        connection
      );
    } finally {
      await releaseFineLock(connection);
    }
  });
  return getSessionById(id);
}
