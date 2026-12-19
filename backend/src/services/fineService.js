import { pool, withTransaction } from '../config/db.js';
import { query, queryOne } from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { logAudit } from '../utils/audit.js';
import {
  INITIAL_FINE_AMOUNT,
  INCREASED_FINE_AMOUNT,
  calendarNext,
  classifyFine,
  nextSession,
  sortSessions,
} from '../utils/fineRules.js';

const LOCK_NAME = 'nyakabaya:attendance:fines';
const LOCK_TIMEOUT_SECONDS = 15;
const FINE_RESET_CURSOR =
  'COALESCE((SELECT last_fine_id FROM fine_resets ORDER BY id DESC LIMIT 1), 0)';

const FINE_SELECT = `
  SELECT f.id, f.member_id AS memberId, f.session_id AS sessionId,
         f.amount, f.original_amount AS originalAmount, f.status,
         f.deadline_session_id AS deadlineSessionId,
         f.deadline_year AS deadlineYear, f.deadline_month AS deadlineMonth,
         f.increased, f.increased_at AS increasedAt, f.increased_by AS increasedBy,
         f.confirmed_by AS confirmedBy, f.confirmed_at AS confirmedAt,
         f.reversed_by AS reversedBy, f.reversed_at AS reversedAt,
         f.reversal_reason AS reversalReason,
         f.created_at AS createdAt, f.updated_at AS updatedAt,
         s.year AS originalYear, s.month AS originalMonth,
         ds.year AS deadlineSessionYear, ds.month AS deadlineSessionMonth,
         m.member_code AS memberCode, m.first_name AS firstName, m.last_name AS lastName,
         payer.full_name AS confirmedByName
    FROM attendance_fines f
    JOIN attendance_sessions s ON s.id = f.session_id
    JOIN members m ON m.id = f.member_id
    LEFT JOIN attendance_sessions ds ON ds.id = f.deadline_session_id
    LEFT JOIN users payer ON payer.id = f.confirmed_by
`;

const PAYMENT_SELECT = `
  SELECT p.id, p.fine_id AS fineId, p.amount, p.confirmed_by AS confirmedBy,
         p.confirmed_at AS confirmedAt, u.full_name AS confirmedByName
    FROM fine_payment_confirmations p
    LEFT JOIN users u ON u.id = p.confirmed_by
`;

const INCREASE_SELECT = `
  SELECT h.id, h.fine_id AS fineId, h.increase_step AS increaseStep,
         h.from_amount AS fromAmount, h.to_amount AS toAmount,
         h.trigger_session_id AS triggerSessionId,
         h.deadline_session_id AS deadlineSessionId,
         h.deadline_year AS deadlineYear, h.deadline_month AS deadlineMonth,
         h.reversed_at AS reversedAt, h.reversed_by AS reversedBy,
         h.created_at AS createdAt,
         ts.year AS triggerYear, ts.month AS triggerMonth,
         u.full_name AS reversedByName
    FROM fine_increase_history h
    LEFT JOIN attendance_sessions ts ON ts.id = h.trigger_session_id
    LEFT JOIN users u ON u.id = h.reversed_by
`;

function requireAdministrator(actor) {
  if (!actor || actor.role !== 'administrator') {
    throw ApiError.forbidden('Only an authorized administrator may perform this financial action');
  }
}

async function unpaidTotalForMember(connection, memberId) {
  const [rows] = await connection.query(
    `SELECT COALESCE(SUM(amount), 0) AS total
       FROM attendance_fines
      WHERE member_id = ? AND status = 'unpaid'
        AND id > ${FINE_RESET_CURSOR}`,
    [memberId]
  );
  return Number(rows[0]?.total || 0);
}

const CAP_REASON = 'Outstanding fines cap reached';

async function reinstateCappedFines(connection, memberId, actor, ipAddress = null) {
  const [rows] = await connection.query(
    `SELECT id, original_amount AS originalAmount
       FROM attendance_fines
      WHERE member_id = ? AND status = 'reversed' AND reversal_reason = ?
        AND id > ${FINE_RESET_CURSOR}
      ORDER BY id`,
    [memberId, CAP_REASON]
  );
  const actorId = actor?.id || (await getSystemActorId(connection));

  for (const fine of rows) {
    const unpaidTotal = await unpaidTotalForMember(connection, memberId);
    if (unpaidTotal + Number(fine.originalAmount) > INCREASED_FINE_AMOUNT) break;

    await connection.query(
      `UPDATE attendance_fines
          SET status = 'unpaid', amount = ?, increased = 0, increased_at = NULL,
              increased_by = NULL, reversal_reason = NULL, reversed_at = NULL,
              reversed_by = NULL
        WHERE id = ? AND status = 'reversed'`,
      [fine.originalAmount, fine.id]
    );
    await connection.query(
      `UPDATE fine_increase_history
          SET reversed_at = NULL, reversed_by = NULL
        WHERE fine_id = ? AND increase_step = 1`,
      [fine.id]
    );
    await logAudit(
      {
        userId: actorId,
        action: 'fine.reinstate',
        entityType: 'fine',
        entityId: fine.id,
        details: {
          fineId: Number(fine.id),
          amount: Number(fine.originalAmount).toFixed(2),
          reason: 'Outstanding space after payment',
        },
        ipAddress,
        connection,
      },
      connection
    );
  }
}

async function enforceUnpaidCap(connection, actor, ipAddress = null) {
  const [members] = await connection.query(
    `SELECT DISTINCT member_id AS memberId
       FROM attendance_fines
      WHERE status = 'unpaid'
        AND id > ${FINE_RESET_CURSOR}`
  );
  const actorId = actor?.id || (await getSystemActorId(connection));

  for (const entry of members) {
    const [fines] = await connection.query(
      `SELECT f.id, f.amount
         FROM attendance_fines f
         JOIN attendance_sessions s ON s.id = f.session_id
        WHERE f.member_id = ? AND f.status = 'unpaid'
          AND f.id > ${FINE_RESET_CURSOR}
        ORDER BY s.year DESC, s.month DESC, s.id DESC`,
      [entry.memberId]
    );
    let total = fines.reduce((sum, fine) => sum + Number(fine.amount), 0);

    for (const fine of fines) {
      if (total <= INCREASED_FINE_AMOUNT) break;
      await connection.query(
        `UPDATE attendance_fines
            SET status = 'reversed', reversed_by = ?, reversed_at = NOW(),
                reversal_reason = ?
          WHERE id = ? AND status = 'unpaid'`,
        [actorId, CAP_REASON, fine.id]
      );
      await connection.query(
        `UPDATE fine_increase_history
            SET reversed_at = COALESCE(reversed_at, NOW()), reversed_by = COALESCE(reversed_by, ?)
          WHERE fine_id = ? AND increase_step = 1`,
        [actorId, fine.id]
      );
      total -= Number(fine.amount);
      await logAudit(
        {
          userId: actorId,
          action: 'fine.reverse',
          entityType: 'fine',
          entityId: fine.id,
          details: {
            fineId: Number(fine.id),
            memberId: Number(entry.memberId),
            amount: Number(fine.amount).toFixed(2),
            reason: CAP_REASON,
          },
          ipAddress,
          connection,
        },
        connection
      );
    }
  }
}

async function getLastFineResetAt(connection) {
  try {
    const [rows] = await connection.query(
      'SELECT reset_at AS resetAt FROM fine_resets ORDER BY id DESC LIMIT 1'
    );
    return rows[0]?.resetAt || null;
  } catch {
    return null;
  }
}

function finalizedAfterReset(session, resetAt) {
  if (!resetAt) return true;
  if (!session.finalizedAt) return false;
  return new Date(session.finalizedAt).getTime() > new Date(resetAt).getTime();
}

async function getSystemActorId(connection) {
  const row = await queryOne(
    `SELECT u.id
       FROM users u JOIN roles r ON r.id = u.role_id
      WHERE r.name = 'administrator'
      ORDER BY u.id ASC
      LIMIT 1`
  );
  return row ? row.id : null;
}

async function acquireLock(connection) {
  const [rows] = await connection.query('SELECT GET_LOCK(?, ?) AS acquired', [
    LOCK_NAME,
    LOCK_TIMEOUT_SECONDS,
  ]);
  if (!rows[0]?.acquired) {
    throw ApiError.conflict('Fine processing is already running. Please try again.');
  }
}

async function releaseLock(connection) {
  try {
    await connection.query('SELECT RELEASE_LOCK(?)', [LOCK_NAME]);
  } catch {
    return false;
  }
}

function findSessionByYearMonth(sessions, year, month) {
  return sessions.find(
    (session) => Number(session.year) === Number(year) && Number(session.month) === Number(month)
  ) || null;
}

function deadlineFor(session, sessions) {
  const next = calendarNext(session.year, session.month, 1);
  const nextSessionRow = findSessionByYearMonth(sessions, next.year, next.month);
  return {
    year: next.year,
    month: next.month,
    sessionId: nextSessionRow ? Number(nextSessionRow.id) : null,
  };
}

function serializeFine(row) {
  if (!row) return null;
  const now = new Date();
  const increased = row.increased === 1 || row.increased === true;
  const deadlineYear = Number(row?.deadlineYear);
  const deadlineMonth = Number(row?.deadlineMonth);
  const originalYear = Number(row?.originalYear);
  const originalMonth = Number(row?.originalMonth);
  const movedPastOriginal =
    Boolean(deadlineYear) &&
    Boolean(deadlineMonth) &&
    Boolean(originalYear) &&
    Boolean(originalMonth) &&
    (deadlineYear !== originalYear || deadlineMonth !== originalMonth);
  return {
    ...row,
    fullName: `${row.firstName} ${row.lastName}`.trim(),
    category: classifyFine(row, { year: now.getFullYear(), month: now.getMonth() + 1 }),
    shifted: increased && row.status === 'unpaid' && movedPastOriginal,
  };
}

export async function listFines(params = {}) {
  const conditions = [`f.id > ${FINE_RESET_CURSOR}`];
  const values = [];

  if (params.memberId) {
    conditions.push('f.member_id = ?');
    values.push(params.memberId);
  }
  if (params.sessionId) {
    conditions.push('(f.session_id = ? OR f.deadline_session_id = ? OR f.status = ?)');
    values.push(params.sessionId, params.sessionId, 'unpaid');
  }
  if (params.status) {
    conditions.push('f.status = ?');
    values.push(params.status);
  }
  if (params.year) {
    conditions.push('s.year = ?');
    values.push(params.year);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = await query(
    `${FINE_SELECT} ${where} ORDER BY s.year DESC, s.month DESC, f.id DESC`,
    values
  );
  const fineIds = rows.map((row) => row.id);
  let payments = [];
  let increases = [];
  if (fineIds.length > 0) {
    const placeholders = fineIds.map(() => '?').join(', ');
    payments = await query(
      `${PAYMENT_SELECT} WHERE p.fine_id IN (${placeholders}) ORDER BY p.confirmed_at DESC, p.id DESC`,
      fineIds
    );
    increases = await query(
      `${INCREASE_SELECT} WHERE h.fine_id IN (${placeholders}) ORDER BY h.created_at DESC, h.id DESC`,
      fineIds
    );
  }

  return rows.map((row) => ({
    ...serializeFine(row),
    payment: payments.find((payment) => payment.fineId === row.id) || null,
    increaseHistory: increases.filter((increase) => increase.fineId === row.id),
  }));
}

export async function getFineById(id) {
  const row = await queryOne(`${FINE_SELECT} WHERE f.id = ?`, [id]);
  if (!row) throw ApiError.notFound('Fine not found');
  const payments = await query(`${PAYMENT_SELECT} WHERE p.fine_id = ? ORDER BY p.id DESC`, [id]);
  const increases = await query(`${INCREASE_SELECT} WHERE h.fine_id = ? ORDER BY h.id DESC`, [id]);
  return {
    ...serializeFine(row),
    payment: payments[0] || null,
    increaseHistory: increases,
  };
}

export async function getFineHistory(id) {
  await getFineById(id);
  const payments = await query(`${PAYMENT_SELECT} WHERE p.fine_id = ? ORDER BY p.confirmed_at DESC`, [id]);
  const increases = await query(`${INCREASE_SELECT} WHERE h.fine_id = ? ORDER BY h.created_at DESC`, [id]);
  return { payments, increases };
}

export async function confirmPayment(fineId, payload = {}, actor, ipAddress = null) {
  requireAdministrator(actor);

  const result = await withTransaction(async (connection) => {
    await acquireLock(connection);
    try {
      const [rows] = await connection.query(
        `SELECT f.id, f.member_id AS memberId, f.session_id AS sessionId, f.amount, f.status,
                s.year AS originalYear, s.month AS originalMonth
           FROM attendance_fines f
           JOIN attendance_sessions s ON s.id = f.session_id
          WHERE f.id = ?
          FOR UPDATE`,
        [fineId]
      );
      const fine = rows[0];
      if (!fine) throw ApiError.notFound('Fine not found');
      if (fine.status !== 'unpaid') {
        throw ApiError.conflict('This fine has already been paid or closed');
      }

      const amount = payload.amount === undefined || payload.amount === null || payload.amount === ''
        ? Number(fine.amount)
        : Number(payload.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw ApiError.badRequest('A valid payment amount is required');
      }
      if (Math.round(amount * 100) !== Math.round(Number(fine.amount) * 100)) {
        throw ApiError.badRequest(
          `The amount paid must match the current fine amount of ${Number(fine.amount).toFixed(2)} RWF`
        );
      }

      const [result] = await connection.query(
        `INSERT INTO fine_payment_confirmations (fine_id, confirmed_by, confirmed_at, amount)
         VALUES (?, ?, NOW(), ?)`,
        [fine.id, actor.id, amount]
      );
      await connection.query(
        `UPDATE attendance_fines
            SET status = 'paid', confirmed_by = ?, confirmed_at = NOW()
          WHERE id = ? AND status = 'unpaid'`,
        [actor.id, fine.id]
      );

      await logAudit(
        {
          userId: actor.id,
          action: 'fine.payment.confirm',
          entityType: 'fine',
          entityId: fine.id,
          details: {
            fineId: Number(fine.id),
            amount: Number(amount).toFixed(2),
            memberId: fine.memberId,
            originalMeeting: { year: fine.originalYear, month: fine.originalMonth },
          },
          ipAddress,
          connection,
        },
        connection
      );

      await reinstateCappedFines(connection, fine.memberId, actor, ipAddress);

      return {
        fineId: fine.id,
        paymentId: result.insertId,
        amount: Number(amount).toFixed(2),
      };
    } finally {
      await releaseLock(connection);
    }
  });
  return { ...result, fine: await getFineById(result.fineId) };
}

export async function confirmMemberPayments(memberId, actor, ipAddress = null) {
  requireAdministrator(actor);

  return withTransaction(async (connection) => {
    await acquireLock(connection);
    try {
      const [fines] = await connection.query(
        `SELECT id, amount, member_id AS memberId
           FROM attendance_fines
          WHERE member_id = ? AND status = 'unpaid'
            AND id > ${FINE_RESET_CURSOR}
          ORDER BY id
          FOR UPDATE`,
        [memberId]
      );
      if (fines.length === 0) {
        throw ApiError.conflict('This member has no outstanding fines');
      }

      let total = 0;
      for (const fine of fines) {
        const amount = Number(fine.amount);
        await connection.query(
          `INSERT INTO fine_payment_confirmations (fine_id, confirmed_by, confirmed_at, amount)
           VALUES (?, ?, NOW(), ?)`,
          [fine.id, actor.id, amount]
        );
        await connection.query(
          `UPDATE attendance_fines
              SET status = 'paid', confirmed_by = ?, confirmed_at = NOW()
            WHERE id = ? AND status = 'unpaid'`,
          [actor.id, fine.id]
        );
        total += Math.round(amount * 100);
        await logAudit(
          {
            userId: actor.id,
            action: 'fine.payment.confirm',
            entityType: 'fine',
            entityId: fine.id,
            details: {
              fineId: Number(fine.id),
              memberId: Number(fine.memberId),
              amount: amount.toFixed(2),
              bulk: true,
            },
            ipAddress,
            connection,
          },
          connection
        );
      }

      await reinstateCappedFines(connection, memberId, actor, ipAddress);

      return {
        memberId: Number(memberId),
        count: fines.length,
        total: (total / 100).toFixed(2),
      };
    } finally {
      await releaseLock(connection);
    }
  });
}

async function reverseFine(connection, fineId, payload, actor, ipAddress, action) {
  requireAdministrator(actor);
  const [rows] = await connection.query(
    `SELECT f.id, f.member_id AS memberId, f.amount, f.status, f.reversal_reason AS reversalReason
       FROM attendance_fines f WHERE f.id = ? FOR UPDATE`,
    [fineId]
  );
  const fine = rows[0];
  if (!fine) throw ApiError.notFound('Fine not found');
  if (fine.status !== 'unpaid') {
    throw ApiError.conflict('Only an unpaid fine can be reversed');
  }

  const reason = String(payload.reason || '').trim() || 'Attendance corrected by administrator';
  await connection.query(
    `UPDATE attendance_fines
        SET status = 'reversed', reversed_by = ?, reversed_at = NOW(), reversal_reason = ?
      WHERE id = ?`,
    [actor.id, reason, fine.id]
  );
  await connection.query(
    `INSERT INTO fine_adjustments
       (fine_id, type, previous_status, new_status, amount, reason, actor_id, approved_by, approved_at)
     VALUES (?, 'reversal', 'unpaid', 'reversed', ?, ?, ?, ?, NOW())`,
    [fine.id, fine.amount, reason, actor.id, actor.id]
  );
  await logAudit(
    {
      userId: actor.id,
      action,
      entityType: 'fine',
      entityId: fine.id,
      details: { fineId: Number(fine.id), reason, amount: Number(fine.amount).toFixed(2) },
      ipAddress,
      connection,
    },
    connection
  );
  return getFineById(fine.id);
}

export async function reverseFineById(fineId, payload = {}, actor, ipAddress = null) {
  requireAdministrator(actor);
  await withTransaction(async (connection) => {
    await acquireLock(connection);
    try {
      await reverseFine(connection, fineId, payload, actor, ipAddress, 'fine.correction.reverse');
    } finally {
      await releaseLock(connection);
    }
  });
  return getFineById(fineId);
}

async function reinstateFine(connection, fineId, payload, actor, ipAddress, action) {
  requireAdministrator(actor);
  const [rows] = await connection.query(
    `SELECT f.id, f.amount, f.original_amount AS originalAmount, f.session_id AS sessionId, f.status
       FROM attendance_fines f WHERE f.id = ? FOR UPDATE`,
    [fineId]
  );
  const fine = rows[0];
  if (!fine) throw ApiError.notFound('Fine not found');
  if (fine.status !== 'reversed') {
    throw ApiError.conflict('Only a reversed fine can be reinstated');
  }

  const [sessions] = await connection.query(
    'SELECT id, year, month, status FROM attendance_sessions ORDER BY year, month, id'
  );
  const ordered = sortSessions(sessions);
  const ownSession = ordered.find((session) => Number(session.id) === Number(fine.sessionId));
  const deadline = ownSession ? deadlineFor(ownSession, ordered) : { year: null, month: null, sessionId: null };
  const deadlineYear = deadline.year;
  const deadlineMonth = deadline.month;

  const reason = String(payload.reason || '').trim() || 'Absence restored by administrator';
  await connection.query(
    `UPDATE attendance_fines
        SET status = 'unpaid', amount = ?, original_amount = ?, increased = 0,
            increased_at = NULL, increased_by = NULL,
            deadline_session_id = ?, deadline_year = ?, deadline_month = ?,
            reversed_by = NULL, reversed_at = NULL, reversal_reason = NULL
      WHERE id = ?`,
    [
      fine.originalAmount || INITIAL_FINE_AMOUNT,
      fine.originalAmount || INITIAL_FINE_AMOUNT,
      deadline.sessionId,
      deadlineYear,
      deadlineMonth,
      fine.id,
    ]
  );
  await connection.query(
    `INSERT INTO fine_adjustments
       (fine_id, type, previous_status, new_status, amount, reason, actor_id, approved_by, approved_at)
     VALUES (?, 'reinstatement', 'reversed', 'unpaid', ?, ?, ?, ?, NOW())`,
    [fine.id, fine.originalAmount || INITIAL_FINE_AMOUNT, reason, actor.id, actor.id]
  );
  await logAudit(
    {
      userId: actor.id,
      action,
      entityType: 'fine',
      entityId: fine.id,
      details: { fineId: Number(fine.id), reason },
      ipAddress,
      connection,
    },
    connection
  );
  return { fineId: fine.id };
}

export async function reinstateFineById(fineId, payload = {}, actor, ipAddress = null) {
  requireAdministrator(actor);
  await withTransaction(async (connection) => {
    await acquireLock(connection);
    try {
      await reinstateFine(connection, fineId, payload, actor, ipAddress, 'fine.correction.reinstate');
    } finally {
      await releaseLock(connection);
    }
  });
  return getFineById(fineId);
}

export async function reverseFineForCorrection(connection, record, actor, ipAddress = null) {
  const [rows] = await connection.query(
    `SELECT id FROM attendance_fines WHERE member_id = ? AND session_id = ? AND status = 'unpaid'`,
    [record.memberId, record.sessionId]
  );
  if (rows.length === 0) return null;
  if (!actor || actor.role !== 'administrator') {
    throw ApiError.forbidden(
      'Correcting this absence reverses a fine and requires administrator approval'
    );
  }
  return reverseFine(
    connection,
    rows[0].id,
    { reason: 'Attendance corrected from absent' },
    actor,
    ipAddress,
    'fine.correction.absence_reversed'
  );
}

export async function reinstateFineForCorrection(connection, record, actor, ipAddress = null) {
  const [rows] = await connection.query(
    `SELECT id FROM attendance_fines WHERE member_id = ? AND session_id = ? AND status = 'reversed'`,
    [record.memberId, record.sessionId]
  );
  if (rows.length === 0) return null;
  if (!actor || actor.role !== 'administrator') {
    throw ApiError.forbidden(
      'Restoring this absence changes a fine and requires administrator approval'
    );
  }
  return reinstateFine(
    connection,
    rows[0].id,
    { reason: 'Attendance corrected back to absent' },
    actor,
    ipAddress,
    'fine.correction.absence_restored'
  );
}

async function insertFinesForSession(connection, session, sessions, actorId, actor, ipAddress) {
  const [records] = await connection.query(
    `SELECT member_id AS memberId FROM attendance_records
      WHERE session_id = ? AND status = 'absent'`,
    [session.id]
  );

  const deadline = deadlineFor(session, sessions);
  for (const record of records) {
    const unpaidTotal = await unpaidTotalForMember(connection, record.memberId);
    if (unpaidTotal + INITIAL_FINE_AMOUNT > INCREASED_FINE_AMOUNT) {
      await logAudit(
        {
          userId: actor?.id || actorId,
          action: 'fine.create.skipped',
          entityType: 'attendance_record',
          entityId: record.memberId,
          details: {
            memberId: Number(record.memberId),
            sessionId: Number(session.id),
            year: Number(session.year),
            month: Number(session.month),
            reason: 'Outstanding fines already reached 4000 RWF',
          },
          ipAddress,
          connection,
        },
        connection
      );
      continue;
    }

    const [result] = await connection.query(
      `INSERT IGNORE INTO attendance_fines
         (member_id, session_id, amount, original_amount, status, created_by,
          deadline_session_id, deadline_year, deadline_month)
       VALUES (?, ?, ?, ?, 'unpaid', ?, ?, ?, ?)`,
      [
        record.memberId,
        session.id,
        INITIAL_FINE_AMOUNT,
        INITIAL_FINE_AMOUNT,
        actorId,
        deadline.sessionId,
        deadline.year,
        deadline.month,
      ]
    );

    if (result.affectedRows > 0) {
      await logAudit(
        {
          userId: actor?.id || actorId,
          action: 'fine.create',
          entityType: 'fine',
          entityId: result.insertId,
          details: {
            memberId: Number(record.memberId),
            sessionId: Number(session.id),
            amount: INITIAL_FINE_AMOUNT,
            year: Number(session.year),
            month: Number(session.month),
          },
          ipAddress,
          connection,
        },
        connection
      );
    }
  }
}

async function processIncreasesForSession(connection, session, sessions, actorId, actor, ipAddress) {
  const [fines] = await connection.query(
    `SELECT id, member_id AS memberId, amount
       FROM attendance_fines
      WHERE (deadline_session_id = ? OR (deadline_session_id IS NULL AND deadline_year = ? AND deadline_month = ?))
        AND status = 'unpaid' AND increased = 0
        AND id > ${FINE_RESET_CURSOR}
      FOR UPDATE`,
    [session.id, session.year, session.month]
  );

  if (fines.length === 0) return;
  const escalation = calendarNext(session.year, session.month, 1);
  const escalationSession = findSessionByYearMonth(sessions, escalation.year, escalation.month);

  for (const fine of fines) {
    const unpaidTotal = await unpaidTotalForMember(connection, fine.memberId);
    if (unpaidTotal - Number(fine.amount) + INCREASED_FINE_AMOUNT > INCREASED_FINE_AMOUNT) {
      continue;
    }

    const [history] = await connection.query(
      `SELECT id FROM fine_increase_history WHERE fine_id = ? AND increase_step = 1`,
      [fine.id]
    );
    let created = false;

    if (history.length > 0) {
      await connection.query(
        `UPDATE fine_increase_history
            SET from_amount = ?, to_amount = ?, trigger_session_id = ?,
                deadline_session_id = ?, deadline_year = ?, deadline_month = ?,
                reversed_at = NULL, reversed_by = NULL
          WHERE id = ?`,
        [
          INITIAL_FINE_AMOUNT,
          INCREASED_FINE_AMOUNT,
          session.id,
          escalationSession ? Number(escalationSession.id) : null,
          escalation.year,
          escalation.month,
          history[0].id,
        ]
      );
    } else {
      created = true;
      await connection.query(
        `INSERT INTO fine_increase_history
           (fine_id, increase_step, from_amount, to_amount, trigger_session_id,
            deadline_session_id, deadline_year, deadline_month, created_at)
         VALUES (?, 1, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          fine.id,
          INITIAL_FINE_AMOUNT,
          INCREASED_FINE_AMOUNT,
          session.id,
          escalationSession ? Number(escalationSession.id) : null,
          escalation.year,
          escalation.month,
        ]
      );
    }

    await connection.query(
      `UPDATE attendance_fines
          SET amount = ?, increased = 1, increased_at = NOW(), increased_by = ?,
              deadline_session_id = ?, deadline_year = ?, deadline_month = ?
        WHERE id = ? AND status = 'unpaid' AND increased = 0`,
      [INCREASED_FINE_AMOUNT, actorId, escalationSession ? Number(escalationSession.id) : null, escalation.year, escalation.month, fine.id]
    );

    if (created) {
      await logAudit(
        {
          userId: actor?.id || actorId,
          action: 'fine.increase',
          entityType: 'fine',
          entityId: fine.id,
          details: {
            fineId: Number(fine.id),
            from: INITIAL_FINE_AMOUNT,
            to: INCREASED_FINE_AMOUNT,
            triggerSessionId: Number(session.id),
            triggerYear: Number(session.year),
            triggerMonth: Number(session.month),
          },
          ipAddress,
          connection,
        },
        connection
      );
    }
  }
}

export async function processCompletedSessions(connection, actor, ipAddress = null) {
  const actorId = actor?.id || (await getSystemActorId(connection));
  const [sessionRows] = await connection.query(
    `SELECT id, year, month, status, finalized_at AS finalizedAt
       FROM attendance_sessions
      ORDER BY year, month, id`
  );
  const sessions = sortSessions(sessionRows);
  if (sessions.length === 0) return;
  const lastResetAt = await getLastFineResetAt(connection);

  await connection.query(
    `UPDATE attendance_fines
        SET original_amount = ?
      WHERE original_amount IS NULL OR original_amount <> ?`,
    [INITIAL_FINE_AMOUNT, INITIAL_FINE_AMOUNT]
  );

  const [unpaidFines] = await connection.query(
    `SELECT f.id, f.session_id AS sessionId, f.status, f.amount, f.increased,
            s.year AS originalYear, s.month AS originalMonth
       FROM attendance_fines f
       JOIN attendance_sessions s ON s.id = f.session_id
      WHERE f.status = 'unpaid'
        AND f.id > ${FINE_RESET_CURSOR}
      FOR UPDATE`
  );
  for (const fine of unpaidFines) {
    const firstDeadline = calendarNext(fine.originalYear, fine.originalMonth, 1);
    const firstDeadlineSession = findSessionByYearMonth(sessions, firstDeadline.year, firstDeadline.month);
    const shouldEscalate = Boolean(firstDeadlineSession && firstDeadlineSession.status === 'completed');
    const nextDeadline = shouldEscalate
      ? calendarNext(fine.originalYear, fine.originalMonth, 2)
      : firstDeadline;
    const nextDeadlineSession = findSessionByYearMonth(sessions, nextDeadline.year, nextDeadline.month);
    const nextAmount = shouldEscalate ? INCREASED_FINE_AMOUNT : INITIAL_FINE_AMOUNT;
    const nextIncreased = shouldEscalate ? 1 : 0;

    await connection.query(
      `UPDATE attendance_fines
          SET amount = ?, increased = ?, increased_at = CASE WHEN ? = 1 THEN COALESCE(increased_at, NOW()) ELSE NULL END,
              increased_by = CASE WHEN ? = 1 THEN increased_by ELSE NULL END,
              deadline_session_id = ?, deadline_year = ?, deadline_month = ?
        WHERE id = ? AND status = 'unpaid'`,
      [
        nextAmount,
        nextIncreased,
        nextIncreased,
        nextIncreased,
        nextDeadlineSession ? Number(nextDeadlineSession.id) : null,
        nextDeadline.year,
        nextDeadline.month,
        fine.id,
      ]
    );

    await connection.query(
      `UPDATE fine_increase_history
          SET reversed_at = CASE WHEN ? = 1 THEN NULL ELSE COALESCE(reversed_at, NOW()) END,
              reversed_by = CASE WHEN ? = 1 THEN NULL ELSE COALESCE(reversed_by, ?) END
        WHERE fine_id = ? AND increase_step = 1`,
      [nextIncreased, nextIncreased, actorId, fine.id]
    );
  }

  for (const session of sessions) {
    if (session.status !== 'completed') continue;
    if (!finalizedAfterReset(session, lastResetAt)) continue;
    await insertFinesForSession(connection, session, sessions, actorId, actor, ipAddress);
  }

  await enforceUnpaidCap(connection, actor, ipAddress);
}

export async function revertIncreasesForSession(connection, sessionId, actor, ipAddress = null) {
  const actorId = actor?.id || (await getSystemActorId(connection));
  const [history] = await connection.query(
    `${INCREASE_SELECT}
      WHERE h.trigger_session_id = ? AND h.reversed_at IS NULL`,
    [sessionId]
  );

  for (const entry of history) {
    const [fines] = await connection.query(
      `SELECT id, status, amount FROM attendance_fines WHERE id = ? FOR UPDATE`,
      [entry.fineId]
    );
    const fine = fines[0];
    if (!fine || fine.status !== 'unpaid') continue;

    await connection.query(
      `UPDATE attendance_fines
          SET amount = ?, increased = 0, increased_at = NULL, increased_by = NULL,
              deadline_session_id = ?, deadline_year = ?, deadline_month = ?
        WHERE id = ?`,
      [
        INITIAL_FINE_AMOUNT,
        entry.triggerSessionId,
        entry.triggerYear,
        entry.triggerMonth,
        fine.id,
      ]
    );
    await connection.query(
      `UPDATE fine_increase_history SET reversed_at = NOW(), reversed_by = ? WHERE id = ?`,
      [actorId, entry.id]
    );
    await logAudit(
      {
        userId: actor?.id || actorId,
        action: 'fine.increase.reversed',
        entityType: 'fine',
        entityId: fine.id,
        details: {
          fineId: Number(fine.id),
          previousAmount: Number(fine.amount).toFixed(2),
          restoredAmount: INITIAL_FINE_AMOUNT,
          sessionId: Number(sessionId),
        },
        ipAddress,
        connection,
      },
      connection
    );
  }
}

export async function resetFines(actor, ipAddress = null) {
  requireAdministrator(actor);

  return withTransaction(async (connection) => {
    await acquireLock(connection);
    try {
      const [statsRows] = await connection.query(
        `SELECT COUNT(*) AS fineCount,
                COALESCE(SUM(CASE WHEN status = 'unpaid' THEN amount ELSE 0 END), 0) AS outstanding,
                COALESCE(MAX(id), 0) AS lastFineId
           FROM attendance_fines`
      );
      const stats = statsRows[0] || {};
      const lastFineId = Number(stats.lastFineId || 0);

      const [resetResult] = await connection.query(
        'INSERT INTO fine_resets (reset_by, reset_at, last_fine_id) VALUES (?, NOW(), ?)',
        [actor.id, lastFineId]
      );

      const summary = {
        resetId: resetResult.insertId,
        lastFineId,
        fineCount: Number(stats.fineCount || 0),
        outstanding: Number(stats.outstanding || 0).toFixed(2),
      };

      await logAudit(
        {
          userId: actor.id,
          action: 'fine.reset',
          entityType: 'fine',
          entityId: String(summary.resetId),
          details: summary,
          ipAddress,
          connection,
        },
        connection
      );

      return summary;
    } finally {
      await releaseLock(connection);
    }
  });
}

export async function reconcileFines(actor = null, ipAddress = null) {
  return withTransaction(async (connection) => {
    await acquireLock(connection);
    try {
      await processCompletedSessions(connection, actor, ipAddress);
      return { reconciled: true };
    } finally {
      await releaseLock(connection);
    }
  });
}

export async function acquireFineLock(connection) {
  await acquireLock(connection);
}

export async function releaseFineLock(connection) {
  await releaseLock(connection);
}

export function fineConstants() {
  return { initial: INITIAL_FINE_AMOUNT, increased: INCREASED_FINE_AMOUNT };
}

export async function getFineRows() {
  const rows = await query(`${FINE_SELECT} ORDER BY s.year, s.month, f.id`);
  return rows.map(serializeFine);
}

export async function getIncreaseRows() {
  const rows = await query(`${INCREASE_SELECT} ORDER BY h.created_at, h.id`);
  return rows;
}

export async function getPaymentRows() {
  const rows = await query(`${PAYMENT_SELECT} ORDER BY p.confirmed_at, p.id`);
  return rows;
}

export function getPool() {
  return pool;
}

export async function closePool() {
  await pool.end();
}
