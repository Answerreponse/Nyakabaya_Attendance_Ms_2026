import { query, queryOne, withTransaction } from '../config/db.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import ApiError from '../utils/ApiError.js';

const SORT_COLUMNS = {
  created_at: 'm.created_at',
  first_name: 'm.first_name',
  last_name: 'm.last_name',
  member_code: 'm.member_code',
  registered_at: 'm.registered_at',
};

const SELECT_COLUMNS = `
  m.id, m.member_code AS memberCode, m.first_name AS firstName, m.last_name AS lastName,
  m.gender, m.phone, m.email, m.date_of_birth AS dateOfBirth, m.address,
  m.photo_url AS photoUrl, m.notes, m.status, m.registered_at AS registeredAt,
  m.created_at AS createdAt, m.updated_at AS updatedAt
`;

function serializeMember(row) {
  if (!row) return null;
  return {
    ...row,
    fullName: `${row.firstName} ${row.lastName}`.trim(),
  };
}

export async function listMembers(params = {}) {
  const { page, limit, offset } = parsePagination(params);
  const conditions = [];
  const values = [];

  const status = params.status && params.status !== 'all' ? params.status : null;
  if (status) {
    conditions.push('m.status = ?');
    values.push(status);
  }

  if (params.gender) {
    conditions.push('m.gender = ?');
    values.push(params.gender);
  }

  if (params.search) {
    conditions.push(
      '(m.first_name LIKE ? OR m.last_name LIKE ? OR m.member_code LIKE ? OR m.phone LIKE ? OR m.email LIKE ? OR CONCAT(m.first_name, " ", m.last_name) LIKE ?)'
    );
    const term = `%${params.search.trim()}%`;
    values.push(term, term, term, term, term, term);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const sortColumn = SORT_COLUMNS[params.sortBy] || 'm.created_at';
  const sortOrder = String(params.sortOrder || 'desc').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM members m ${where}`, values);
  const rows = await query(
    `SELECT ${SELECT_COLUMNS}
       FROM members m
       ${where}
      ORDER BY ${sortColumn} ${sortOrder}, m.id DESC
      LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );

  return {
    members: rows.map(serializeMember),
    meta: buildPaginationMeta(Number(countRow.total), page, limit),
  };
}

export async function getMemberById(id) {
  const row = await queryOne(`SELECT ${SELECT_COLUMNS} FROM members m WHERE m.id = ?`, [id]);
  if (!row) throw ApiError.notFound('Member not found');
  return serializeMember(row);
}

export async function getMemberAttendanceSummary(memberId) {
  const row = await queryOne(
    `SELECT
       COUNT(*) AS totalRecords,
       SUM(status = 'present') AS present,
       SUM(status = 'absent') AS absent,
       SUM(status = 'excused') AS excused
     FROM attendance_records
     WHERE member_id = ?`,
    [memberId]
  );
  const total = Number(row.totalRecords || 0);
  return {
    totalRecords: total,
    present: Number(row.present || 0),
    absent: Number(row.absent || 0),
    excused: Number(row.excused || 0),
    attendanceRate: total > 0 ? Math.round((Number(row.present || 0) / total) * 100) : 0,
  };
}

const MEMBER_CODE_LOCK = 'nyakabaya-member-code';

async function acquireMemberCodeLock(connection) {
  const [rows] = await connection.query('SELECT GET_LOCK(?, 10) AS acquired', [MEMBER_CODE_LOCK]);
  if (!rows[0]?.acquired) {
    throw ApiError.conflict('Member registration is busy, please try again');
  }
}

async function releaseMemberCodeLock(connection) {
  await connection.query('SELECT RELEASE_LOCK(?)', [MEMBER_CODE_LOCK]);
}

async function nextMemberCode(connection, year) {
  const [rows] = await connection.query(
    `SELECT MAX(CAST(SUBSTRING_INDEX(member_code, '-', -1) AS UNSIGNED)) AS sequence
       FROM members
      WHERE member_code LIKE ?`,
    [`NK-${year}-%`]
  );
  const sequence = Number(rows[0]?.sequence || 0) + 1;
  if (sequence > 999) {
    throw ApiError.badRequest(`Member ID limit reached for ${year}`);
  }
  return `NK-${year}-${String(sequence).padStart(3, '0')}`;
}

export async function createMember(payload, actor, ipAddress) {
  const existingEmail = payload.email
    ? await queryOne('SELECT id FROM members WHERE email = ? AND email IS NOT NULL', [payload.email])
    : null;
  if (existingEmail) throw ApiError.conflict('A member with this email already exists');

  return withTransaction(async (connection) => {
    await acquireMemberCodeLock(connection);
    try {
      const year = new Date().getFullYear();
      const memberCode = await nextMemberCode(connection, year);
      const [result] = await connection.query(
        `INSERT INTO members
          (member_code, first_name, last_name, gender, phone, email, date_of_birth, address, photo_url, notes, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          memberCode,
          payload.firstName,
          payload.lastName,
          payload.gender,
          payload.phone || null,
          payload.email || null,
          payload.dateOfBirth || null,
          payload.address || null,
          payload.photoUrl || null,
          payload.notes || null,
          payload.status || 'active',
        ]
      );

      const memberId = result.insertId;
      const [rows] = await connection.query(`SELECT ${SELECT_COLUMNS} FROM members m WHERE m.id = ?`, [memberId]);
      const member = serializeMember(rows[0]);

      await connection.query(
        `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
         VALUES (?, 'member.create', 'member', ?, ?, ?)`,
        [actor.id, String(memberId), JSON.stringify({ memberCode, fullName: member.fullName }), ipAddress]
      );

      return member;
    } finally {
      await releaseMemberCodeLock(connection);
    }
  });
}

export async function updateMember(id, payload, actor, ipAddress) {
  const existing = await queryOne('SELECT id, member_code AS memberCode FROM members WHERE id = ?', [id]);
  if (!existing) throw ApiError.notFound('Member not found');

  if (payload.email) {
    const duplicate = await queryOne('SELECT id FROM members WHERE email = ? AND id <> ?', [payload.email, id]);
    if (duplicate) throw ApiError.conflict('A member with this email already exists');
  }

  const fieldMap = {
    firstName: 'first_name',
    lastName: 'last_name',
    gender: 'gender',
    phone: 'phone',
    email: 'email',
    dateOfBirth: 'date_of_birth',
    address: 'address',
    photoUrl: 'photo_url',
    notes: 'notes',
    status: 'status',
  };

  const sets = [];
  const values = [];
  for (const [key, column] of Object.entries(fieldMap)) {
    if (Object.prototype.hasOwnProperty.call(payload, key)) {
      sets.push(`${column} = ?`);
      values.push(payload[key] === '' ? null : payload[key]);
    }
  }

  if (sets.length === 0) throw ApiError.badRequest('No changes were provided');

  await query(`UPDATE members SET ${sets.join(', ')} WHERE id = ?`, [...values, id]);

  await query(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
     VALUES (?, 'member.update', 'member', ?, ?, ?)`,
    [actor.id, String(id), JSON.stringify({ changes: payload }), ipAddress]
  );

  return getMemberById(id);
}

export async function updateMemberStatus(id, status, actor, ipAddress) {
  const existing = await queryOne('SELECT id, status FROM members WHERE id = ?', [id]);
  if (!existing) throw ApiError.notFound('Member not found');

  await query('UPDATE members SET status = ? WHERE id = ?', [status, id]);

  await query(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
     VALUES (?, 'member.status', 'member', ?, ?, ?)`,
    [actor.id, String(id), JSON.stringify({ from: existing.status, to: status }), ipAddress]
  );

  return getMemberById(id);
}

export async function deleteMember(id, actor, ipAddress) {
  const existing = await queryOne(
    `SELECT id, member_code AS memberCode, first_name AS firstName, last_name AS lastName,
            photo_url AS photoUrl
       FROM members
      WHERE id = ?`,
    [id]
  );
  if (!existing) throw ApiError.notFound('Member not found');

  const fullName = `${existing.firstName} ${existing.lastName}`.trim();

  return withTransaction(async (connection) => {
    const [fineRows] = await connection.query('SELECT id FROM attendance_fines WHERE member_id = ?', [id]);
    const fineIds = fineRows.map((row) => row.id);
    const placeholders = fineIds.map(() => '?').join(', ');

    const deleteFineChildren = async (table) => {
      if (fineIds.length === 0) return 0;
      const [result] = await connection.query(
        `DELETE FROM ${table} WHERE fine_id IN (${placeholders})`,
        fineIds
      );
      return result.affectedRows;
    };

    const adjustmentsDeleted = await deleteFineChildren('fine_adjustments');
    const paymentsDeleted = await deleteFineChildren('fine_payment_confirmations');
    const increasesDeleted = await deleteFineChildren('fine_increase_history');

    const [auditResult] = await connection.query(
      `DELETE FROM audit_logs
        WHERE (entity_type = 'member' AND entity_id = ?)
           OR (entity_type = 'fine' AND entity_id IN (
                SELECT CAST(id AS CHAR) FROM attendance_fines WHERE member_id = ?
              ))`,
      [id, id]
    );
    const [fineResult] = await connection.query('DELETE FROM attendance_fines WHERE member_id = ?', [id]);
    const [recordResult] = await connection.query('DELETE FROM attendance_records WHERE member_id = ?', [id]);
    const [memberResult] = await connection.query('DELETE FROM members WHERE id = ?', [id]);

    if (memberResult.affectedRows === 0) {
      throw ApiError.notFound('Member not found');
    }

    return {
      id: Number(id),
      memberCode: existing.memberCode,
      fullName,
      photoUrl: existing.photoUrl,
      attendanceRecordsDeleted: recordResult.affectedRows,
      finesDeleted: fineResult.affectedRows,
      paymentsDeleted,
      increasesDeleted,
      adjustmentsDeleted,
      auditLogsDeleted: auditResult.affectedRows,
    };
  });
}

export async function getMemberOptions() {
  const rows = await query(
    `SELECT id, member_code AS memberCode, first_name AS firstName, last_name AS lastName, status
       FROM members
      ORDER BY first_name ASC, last_name ASC`
  );
  return rows.map(serializeMember);
}
