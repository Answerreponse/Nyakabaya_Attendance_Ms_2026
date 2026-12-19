import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validationResult } from 'express-validator';
import {
  INITIAL_FINE_AMOUNT,
  INCREASED_FINE_AMOUNT,
  calendarNext,
  classifyFine,
  isPayableInMonth,
  monthKey,
  sortSessions,
  sumAmounts,
} from '../src/utils/fineRules.js';
import {
  confirmPaymentValidator,
  memberIdValidator,
} from '../src/validators/fineValidators.js';
import { normalizeAttendanceReason } from '../src/services/attendanceService.js';
import { updateSettingsValidator } from '../src/validators/settingsValidators.js';
import {
  buildMeetingYearOptions,
  buildSettingsYearOptions,
  fineDisplayPeriod,
  formatFineAmountLabel,
  isShiftedFine,
} from '../../frontend/src/utils/format.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function request(values = {}) {
  return { body: {}, params: {}, query: {}, headers: {}, ...values };
}

async function errorsFor(validators, req) {
  for (const chain of validators) await chain.run(req);
  return validationResult(req).array({ onlyFirstError: true });
}

test('fine amounts are exact and amount sums avoid floating point drift', () => {
  assert.equal(INITIAL_FINE_AMOUNT, 2000);
  assert.equal(INCREASED_FINE_AMOUNT, 4000);
  assert.equal(sumAmounts([{ amount: '2000.00' }, { amount: 4000 }, { amount: '0.005' }]), '6000.01');
  assert.equal(monthKey(2026, 12), 24324);
  assert.equal(monthKey(2027, 1), 24325);
});

test('sessions sort chronologically and fines move through payable to overdue', () => {
  const sessions = sortSessions([
    { id: 6, year: 2026, month: 3 },
    { id: 2, year: 2026, month: 1 },
    { id: 1, year: 2026, month: 11 },
    { id: 3, year: 2026, month: 2 },
  ]);
  assert.deepEqual(
    sessions.map((session) => session.id),
    [2, 3, 6, 1]
  );

  const januaryFine = { status: 'unpaid', increased: 0, deadlineYear: 2026, deadlineMonth: 2 };
  assert.equal(classifyFine(januaryFine, { year: 2026, month: 1 }), 'upcoming');
  assert.equal(isPayableInMonth(januaryFine, 2026, 1), false);
  assert.equal(classifyFine(januaryFine, { year: 2026, month: 2 }), 'payable');
  assert.equal(isPayableInMonth(januaryFine, 2026, 2), true);

  const increased = { ...januaryFine, increased: 1, amount: 4000, deadlineYear: 2026, deadlineMonth: 11 };
  assert.equal(classifyFine(increased, { year: 2026, month: 3 }), 'overdue');
  assert.equal(classifyFine(increased, { year: 2026, month: 4 }), 'overdue');
  assert.equal(isPayableInMonth(increased, 2026, 3), true);
  assert.equal(classifyFine({ ...increased, status: 'paid' }, { year: 2026, month: 4 }), 'paid');
});

test('fines continue across the year boundary from December into the next year', async () => {
  assert.deepEqual(calendarNext(2025, 12, 1), { year: 2026, month: 1 });
  assert.deepEqual(calendarNext(2025, 12, 2), { year: 2026, month: 2 });
  assert.deepEqual(calendarNext(2025, 11, 2), { year: 2026, month: 1 });
  assert.deepEqual(calendarNext(2026, 1, -1), { year: 2025, month: 12 });

  const decemberFine = {
    originalYear: 2025,
    originalMonth: 12,
    deadlineYear: 2026,
    deadlineMonth: 2,
    amount: 4000,
    status: 'unpaid',
    increased: 1,
  };
  assert.equal(isShiftedFine(decemberFine), true);
  assert.deepEqual(fineDisplayPeriod(decemberFine), { year: 2026, month: 2 });

  const dueJanuary = { ...decemberFine, increased: 0, amount: 2000, deadlineMonth: 1 };
  assert.equal(classifyFine(dueJanuary, { year: 2025, month: 12 }), 'upcoming');
  assert.equal(classifyFine(dueJanuary, { year: 2026, month: 1 }), 'payable');
  assert.equal(classifyFine(decemberFine, { year: 2026, month: 2 }), 'overdue');
  assert.equal(isPayableInMonth(decemberFine, 2026, 2), true);

  const finesPage = await readFile(
    path.join(root, '..', 'frontend/src/pages/Fines.jsx'),
    'utf8'
  );
  assert.match(finesPage, /String\(displayYear\) !== year &&\s*String\(fine\.originalYear\) !== year/);
  assert.match(finesPage, /if \(fine\.originalYear\) options\.add\(Number\(fine\.originalYear\)\)/);
});

test('fines display in their absence month, shift to third meeting when unpaid, and paid amounts use translated frw labels', async () => {
  assert.deepEqual(
    fineDisplayPeriod({ originalYear: 2026, originalMonth: 1, deadlineYear: 2026, deadlineMonth: 2, status: 'unpaid', increased: 0 }),
    { year: 2026, month: 1 }
  );
  assert.deepEqual(
    fineDisplayPeriod({ originalYear: 2026, originalMonth: 1, deadlineYear: 2026, deadlineMonth: 3, status: 'unpaid', increased: 1 }),
    { year: 2026, month: 3 }
  );
  assert.deepEqual(
    fineDisplayPeriod({ originalYear: 2026, originalMonth: 1, deadlineYear: 2026, deadlineMonth: 3, status: 'paid', increased: 1 }),
    { year: 2026, month: 1 }
  );

  const t = (key, values = {}) => `${key}:${values.amount}`;
  assert.equal(
    formatFineAmountLabel({ amount: 4000, status: 'paid' }, t, 'en'),
    'fines.paidAmountLabel:4,000'
  );
  assert.equal(
    formatFineAmountLabel({ amount: 2000, status: 'unpaid' }, t, 'en'),
    'fines.amountLabel:2,000'
  );

  const en = await readFile(path.join(root, '..', 'frontend/src/translations/en.js'), 'utf8');
  const fr = await readFile(path.join(root, '..', 'frontend/src/translations/fr.js'), 'utf8');
  const rw = await readFile(path.join(root, '..', 'frontend/src/translations/rw.js'), 'utf8');
  assert.match(en, /amountLabel: '\{\{amount\}\} frw'/);
  assert.match(en, /paidAmountLabel: '\{\{amount\}\} frw paid'/);
  assert.match(fr, /paidAmountLabel: "\{\{amount\}\} frw payée"/);
  assert.match(rw, /paidAmountLabel: "\{\{amount\}\} frw yishyuwe"/);
  assert.match(en, /shifted: 'Shifted'/);
  assert.match(fr, /shifted: "Reportée"/);
  assert.match(rw, /shifted: "Yimuwe"/);
  const fineService = await readFile(path.join(root, 'src/services/fineService.js'), 'utf8');
  assert.match(fineService, /shifted: increased && row\.status === 'unpaid' && movedPastOriginal/);
});

test('fine tables omit increased and member history action columns', async () => {
  const finesPage = await readFile(
    path.join(root, '..', 'frontend/src/pages/Fines.jsx'),
    'utf8'
  );
  assert.doesNotMatch(finesPage, /<th>\{t\('fines\.increased'\)\}<\/th>/);
  assert.equal((finesPage.match(/\{t\('common\.actions'\)\}/g) || []).length, 1);
  assert.doesNotMatch(finesPage, /onClick=\{\(\) => openMemberHistory\(row\.member\)\}/);
  assert.match(finesPage, /fineDisplayPeriod/);
  assert.match(finesPage, /formatFineAmountLabel/);
  assert.match(finesPage, /isShiftedFine/);
  assert.match(finesPage, /ShiftedFineBadges/);
  assert.match(finesPage, /t\('fines\.shifted'\)/);
  assert.match(finesPage, /Number\(fine\.originalYear\) === Number\(year\) && Number\(fine\.originalMonth\) === month/);
});

test('fine statuses use green paid and red unpaid backgrounds', async () => {
  const finesPage = await readFile(
    path.join(root, '..', 'frontend/src/pages/Fines.jsx'),
    'utf8'
  );
  assert.match(finesPage, /<Badge tone="danger" dot>\s*\{t\('fines\.status\.unpaid'\)\}/);
  assert.match(finesPage, /<Badge tone="success" dot>\s*\{t\('fines\.status\.paid'\)\}/);
  assert.match(finesPage, /function FineAmountBadges/);
  assert.match(
    finesPage,
    /tone=\{fine\.status === 'paid' \? 'success' : fine\.status === 'unpaid' \? 'danger' : 'neutral'\}/s
  );
  assert.match(finesPage, /<FineAmountBadges\s+fines=\{cell\.amountFines\}/s);
  assert.match(finesPage, /<ShiftedFineBadges fines=\{cell\.shifted\}/s);
  assert.match(finesPage, /row\.unpaid\.length > 0 \? \(/);
  assert.match(finesPage, /t\('fines\.status\.unpaid'\)/);
  assert.match(finesPage, /t\('fines\.status\.paid'\)/);
  assert.match(finesPage, /t\('fines\.noFine'\)/);

  const constants = await readFile(
    path.join(root, '..', 'frontend/src/utils/constants.js'),
    'utf8'
  );
  assert.match(constants, /unpaid: 'bg-rose-100/);
  assert.match(constants, /paid: 'bg-emerald-100/);

  const rw = await readFile(path.join(root, '..', 'frontend/src/translations/rw.js'), 'utf8');
  assert.match(rw, /unpaid: "Ntabwo yishyuwe"/);
});

test('fines table shows meeting dates for each month', async () => {
  const finesPage = await readFile(
    path.join(root, '..', 'frontend/src/pages/Fines.jsx'),
    'utf8'
  );
  assert.match(finesPage, /attendanceService\.listSessions/);
  assert.match(finesPage, /result\.sessions\.forEach\(\(session\)/);
  assert.match(finesPage, /meetingDates\[month\]/);
  assert.match(finesPage, /formatDate\(meetingDates\[month\], i18n\.language\)/);
  assert.match(finesPage, /t\('status\.no_session'\)/);
  assert.match(finesPage, /useState\(String\(currentYear\)\)/);
});

test('payment validator requires an id and rejects malformed amounts', async () => {
  assert.equal((await errorsFor(confirmPaymentValidator, request())).length, 1);
  assert.equal(
    (await errorsFor(confirmPaymentValidator, request({ params: { id: '4' }, body: { amount: 'abc' } }))).length,
    1
  );
  assert.equal(
    (await errorsFor(confirmPaymentValidator, request({ params: { id: '4' }, body: { amount: 4000 } }))).length,
    0
  );
});

test('schema and migrations define the fine timeline without mock data', async () => {
  const schema = await readFile(path.join(root, 'database/schema.sql'), 'utf8');
  assert.match(schema, /CREATE TABLE IF NOT EXISTS attendance_fines/);
  assert.match(schema, /DECIMAL\(10,2\) NOT NULL DEFAULT 2000\.00/);
  assert.match(schema, /uq_fines_member_session/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS fine_increase_history/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS fine_payment_confirmations/);

  const migration = await readFile(path.join(root, 'database/migrations/003-fine-timeline.sql'), 'utf8');
  assert.match(migration, /deadline_session_id/);
  assert.match(migration, /increase_step/);
  assert.match(migration, /uq_fine_increase_step/);
});

test('fines API is mounted with view and confirm guards', async () => {
  const routes = await readFile(path.join(root, 'src/routes/index.js'), 'utf8');
  assert.match(routes, /finesRoutes/);
  assert.match(routes, /\/fines/);

  const finesRoutes = await readFile(path.join(root, 'src/routes/finesRoutes.js'), 'utf8');
  assert.match(finesRoutes, /fines\.view/);
  assert.match(finesRoutes, /fines\.confirm/);
  assert.match(finesRoutes, /confirm-payment/);
  assert.match(finesRoutes, /members\/:memberId\/confirm-payment/);
  assert.equal(
    (await errorsFor(memberIdValidator, request({ params: { memberId: '2' } }))).length,
    0
  );
});

test('outstanding fines cannot exceed 4000 RWF and capped fines can be reinstated', async () => {
  const service = await readFile(path.join(root, 'src/services/fineService.js'), 'utf8');
  assert.match(service, /unpaidTotal \+ INITIAL_FINE_AMOUNT > INCREASED_FINE_AMOUNT/);
  assert.match(
    service,
    /unpaidTotal - Number\(fine\.amount\) \+ INCREASED_FINE_AMOUNT > INCREASED_FINE_AMOUNT/
  );
  assert.match(service, /enforceUnpaidCap/);
  assert.match(service, /reinstateCappedFines/);
  assert.match(service, /export async function confirmMemberPayments/);

  const frontendService = await readFile(
    path.join(root, '..', 'frontend/src/services/fineService.js'),
    'utf8'
  );
  assert.match(frontendService, /confirmMemberPayments/);
});

test('member IDs use NK-YEAR-NNN and stop at 999', async () => {
  const service = await readFile(path.join(root, 'src/services/memberService.js'), 'utf8');
  assert.ok(service.includes('sequence > 999'));
  assert.ok(service.includes("padStart(3, '0')"));
  assert.ok(service.includes('NK-${year}-'));

  const migration = await readFile(
    path.join(root, 'database/migrations/004-member-code-format.sql'),
    'utf8'
  );
  assert.match(migration, /LPAD\(CAST\(SUBSTRING_INDEX\(member_code, '-', -1\) AS UNSIGNED\), 3, '0'\)/);

  const form = await readFile(
    path.join(root, '..', 'frontend/src/pages/MemberForm.jsx'),
    'utf8'
  );
  assert.ok(form.includes("placeholder={t('members.firstName')}"));
  assert.ok(form.includes("placeholder={t('members.lastName')}"));
  assert.ok(form.includes("placeholder={t('members.addressPlaceholder')}"));
  assert.equal((form.match(/size="lg"/g) || []).length >= 2, true);

  for (const language of ['en', 'fr', 'rw']) {
    const translations = await readFile(
      path.join(root, '..', `frontend/src/translations/${language}.js`),
      'utf8'
    );
    assert.match(translations, /addressPlaceholder:/);
  }
});

test('permanent deletion removes all related records without exporting files', async () => {
  const service = await readFile(path.join(root, 'src/services/memberService.js'), 'utf8');
  for (const table of [
    'fine_adjustments',
    'fine_payment_confirmations',
    'fine_increase_history',
    'attendance_fines',
    'attendance_records',
    'audit_logs',
  ]) {
    assert.ok(service.includes(`'${table}'`) || service.includes(`DELETE FROM ${table}`), `${table} must be deleted`);
  }
  assert.match(service, /DELETE FROM \$\{table\}/);
  assert.doesNotMatch(service, /getMemberDeletionDossier/);

  const routes = await readFile(path.join(root, 'src/routes/memberRoutes.js'), 'utf8');
  assert.doesNotMatch(routes, /deletion-dossier/);
  assert.match(routes, /requireRole\('administrator'\)/);

  const controller = await readFile(path.join(root, 'src/controllers/memberController.js'), 'utf8');
  assert.doesNotMatch(controller, /getMemberDeletionDossier/);

  const frontendService = await readFile(
    path.join(root, '..', 'frontend/src/services/memberService.js'),
    'utf8'
  );
  assert.doesNotMatch(frontendService, /deletionDossier/);

  const details = await readFile(
    path.join(root, '..', 'frontend/src/pages/MemberDetails.jsx'),
    'utf8'
  );
  assert.doesNotMatch(details, /deletionDossier/);
  assert.doesNotMatch(details, /exportMemberDeletionPdf/);
  assert.doesNotMatch(details, /exportMemberDeletionWord/);

  const utility = await readFile(path.join(root, '..', 'frontend/src/utils/export.js'), 'utf8');
  assert.doesNotMatch(utility, /export function exportMemberDeletionPdf/);
  assert.doesNotMatch(utility, /export function exportMemberDeletionWord/);
});

test('deployment cleanup truncates test data only and resets the attendance year', async () => {
  const clean = await readFile(path.join(root, 'database/clean.js'), 'utf8');
  for (const table of [
    'fine_adjustments',
    'fine_payment_confirmations',
    'fine_increase_history',
    'fine_resets',
    'attendance_fines',
    'attendance_records',
    'attendance_sessions',
    'members',
  ]) {
    assert.ok(clean.includes(`'${table}'`), `${table} must be cleared`);
  }
  assert.doesNotMatch(clean, /TRUNCATE TABLE `users`/);
  assert.doesNotMatch(clean, /TRUNCATE TABLE `roles`/);
  assert.doesNotMatch(clean, /TRUNCATE TABLE `system_settings`/);
  assert.match(clean, /ATTENDANCE_YEAR = '2024'/);
  assert.match(clean, /current_attendance_year/);

  const defaults = await readFile(path.join(root, 'src/config/defaults.js'), 'utf8');
  assert.match(defaults, /current_attendance_year: '2024'/);

  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['db:clean'], 'node database/clean.js');
});

test('monthly attendance summary cards and meeting date are wired', async () => {
  const service = await readFile(path.join(root, 'src/services/attendanceService.js'), 'utf8');
  assert.match(service, /const attendanceDate = stat\.attendanceDate \|\| null/);
  assert.match(service, /const meetingDate = attendanceDate \|\| session\.finalizedAt \|\| session\.createdAt \|\| null/);
  assert.match(service, /    isEditableToday: stat\.isEditableToday,/);
  assert.match(service, /DATE\(MIN\(recorded_at\)\) = CURDATE\(\) AS editableToday/);

  const details = await readFile(
    path.join(root, '..', 'frontend/src/pages/SessionDetails.jsx'),
    'utf8'
  );
  for (const key of [
    'attendance.totalMembers',
    'attendance.presentCount',
    'attendance.absentCount',
    'attendance.excusedCount',
    'attendance.attendanceRate',
    'attendance.meetingDate',
  ]) {
    assert.ok(details.includes(`t('${key}')`), `${key} must be used on the session page`);
  }

  const list = await readFile(path.join(root, '..', 'frontend/src/pages/Attendance.jsx'), 'utf8');
  assert.match(list, /session\.meetingDate \|\| session\.attendanceDate \|\| session\.createdAt/);

  for (const language of ['en', 'fr', 'rw']) {
    const translations = await readFile(
      path.join(root, '..', `frontend/src/translations/${language}.js`),
      'utf8'
    );
    for (const key of ['presentCount:', 'absentCount:', 'excusedCount:', 'meetingDate:']) {
      assert.ok(translations.includes(key), `${language} must define ${key}`);
    }
  }
});

test('past recorded meetings finalize automatically and display as completed', async () => {
  const service = await readFile(path.join(root, 'src/services/attendanceService.js'), 'utf8');
  assert.match(service, /export async function autoFinalizePastSessions/);
  assert.match(service, /DATE\(MIN\(r\.recorded_at\)\) < CURDATE\(\)/);
  assert.match(service, /SET status = 'completed', finalized_by = \?, finalized_at = \?/);
  assert.match(service, /action: 'attendance\.session\.auto_finalize'/);
  assert.match(service, /await processCompletedSessions\(connection, null\)/);
  assert.ok((service.match(/await autoFinalizePastSessions\(\);/g) || []).length >= 5);

  const details = await readFile(
    path.join(root, '..', 'frontend/src/pages/SessionDetails.jsx'),
    'utf8'
  );
  assert.match(details, /t\('attendance\.autoFinalizedDescription'/);
  assert.match(details, /lockedMessage/);

  const list = await readFile(path.join(root, '..', 'frontend/src/pages/Attendance.jsx'), 'utf8');
  assert.match(list, /session\.status === 'completed' \? \(/);

  for (const language of ['en', 'fr', 'rw']) {
    const translations = await readFile(
      path.join(root, '..', `frontend/src/translations/${language}.js`),
      'utf8'
    );
    assert.match(translations, /autoFinalizedDescription:/);
    assert.match(translations, /attendance_session_auto_finalize:/);
  }
});

test('session creation reads the new session after commit and translates errors', async () => {
  const service = await readFile(path.join(root, 'src/services/attendanceService.js'), 'utf8');
  assert.match(service, /    return result\.insertId;\n  \}\);\n  return getSessionById\(sessionId\);/);
  assert.match(service, /  \}\);\n  return getSessionMembers\(sessionId\);/);

  const client = await readFile(
    path.join(root, '..', 'frontend/src/api/client.js'),
    'utf8'
  );
  assert.match(client, /'Attendance meeting not found': 'attendance\.sessionNotFound'/);
  assert.match(client, /translateMessage\(item\.message, 'errors\.validation'\)/);

  for (const language of ['en', 'fr', 'rw']) {
    const translations = await readFile(
      path.join(root, '..', `frontend/src/translations/${language}.js`),
      'utf8'
    );
    assert.match(translations, /errors: \{[\s\S]*attendanceRecordNotFound:/);
    assert.match(translations, /validation: \{[\s\S]*monthRange:/);
  }
});

test('attendance reasons are limited to absent and excused statuses', async () => {
  assert.equal(normalizeAttendanceReason('present', 'sick'), null);
  assert.equal(normalizeAttendanceReason('absent', '  illness  '), 'illness');
  assert.equal(normalizeAttendanceReason('excused', 'family matter'), 'family matter');
  assert.equal(normalizeAttendanceReason('absent', null), null);
  assert.equal(normalizeAttendanceReason('excused', '   '), null);

  const details = await readFile(
    path.join(root, '..', 'frontend/src/pages/SessionDetails.jsx'),
    'utf8'
  );
  assert.match(details, /\['absent', 'excused'\]\.includes\(record\.status\)/);
  assert.match(details, /editable && reasonAllowed \? \(/);
  assert.ok(!details.includes('setNotes('));

  for (const language of ['en', 'fr', 'rw']) {
    const translations = await readFile(
      path.join(root, '..', `frontend/src/translations/${language}.js`),
      'utf8'
    );
    assert.ok(translations.includes('reasonTooLong:'), `${language} must define reasonTooLong`);
  }
});

test('exports are limited to PDF and Word documents', async () => {
  const utility = await readFile(
    path.join(root, '..', 'frontend/src/utils/export.js'),
    'utf8'
  );
  assert.ok(!utility.includes('exportToExcel'));
  assert.ok(!utility.includes('exportMemberDeletionPdf'));
  assert.ok(!utility.includes('exportMemberDeletionWord'));
  assert.ok(!utility.includes('printPage'));
  assert.match(utility, /export function exportToWord/);
  for (const name of [
    'exportMembersPdf',
    'exportMembersWord',
    'exportFinesPdf',
    'exportFinesWord',
    'exportAnnualWord',
    'exportMemberWord',
    'exportMonthlyWord',
  ]) {
    assert.ok(utility.includes(`export function ${name}`), `${name} must exist`);
  }

  for (const page of [
    'Members',
    'Fines',
    'AnnualReports',
    'MemberReport',
    'SessionDetails',
    'MemberDetails',
  ]) {
    const source = await readFile(
      path.join(root, '..', `frontend/src/pages/${page}.jsx`),
      'utf8'
    );
    assert.ok(!source.includes('printPage'), `${page} must not print`);
    assert.ok(!source.includes('exportToExcel'), `${page} must not export Excel`);
    assert.ok(!source.includes('common.exportExcel'), `${page} must not offer Excel`);
    assert.ok(!source.includes('common.print'), `${page} must not offer print`);
  }

  const membersSource = await readFile(
    path.join(root, '..', 'frontend/src/pages/Members.jsx'),
    'utf8'
  );
  assert.match(membersSource, /exportMembersPdf/);
  assert.match(membersSource, /exportMembersWord/);
  const finesSource = await readFile(
    path.join(root, '..', 'frontend/src/pages/Fines.jsx'),
    'utf8'
  );
  assert.match(finesSource, /exportFinesPdf/);
  assert.match(finesSource, /exportFinesWord/);

  const packageJson = JSON.parse(
    await readFile(path.join(root, '..', 'frontend/package.json'), 'utf8')
  );
  assert.ok(!packageJson.dependencies.exceljs, 'exceljs must be removed');

  for (const language of ['en', 'fr', 'rw']) {
    const translations = await readFile(
      path.join(root, '..', `frontend/src/translations/${language}.js`),
      'utf8'
    );
    assert.ok(translations.includes('exportWord:'), `${language} must define exportWord`);
  }
});

test('family logo replaces N branding in app and all exports', async () => {
  const brandLogo = await readFile(
    path.join(root, '..', 'frontend/src/components/layout/BrandLogo.jsx'),
    'utf8'
  );
  assert.doesNotMatch(brandLogo, />\s*N\s*</);
  assert.match(brandLogo, /src="\/logo\.png"/);
  assert.match(brandLogo, /h-20 w-20/);
  assert.match(brandLogo, /rounded-full/);
  assert.match(brandLogo, /object-cover/);

  const indexHtml = await readFile(path.join(root, '..', 'frontend/index.html'), 'utf8');
  assert.match(indexHtml, /rel="icon" type="image\/png" href="\/logo\.png"/);

  const sidebar = await readFile(
    path.join(root, '..', 'frontend/src/components/layout/Sidebar.jsx'),
    'utf8'
  );
  assert.match(sidebar, /<BrandLogo collapsed=\{isCollapsed\} \/>/);
  assert.ok(sidebar.indexOf('<BrandLogo') < sidebar.indexOf("t('nav.mainMenu')"));
  assert.match(sidebar, /h-28 shrink-0/);
  assert.match(sidebar, /isCollapsed \? 'w-24' : 'w-64'/);
  assert.doesNotMatch(sidebar, /user\?\.fullName/);
  assert.match(sidebar, /onToggleCollapse/);
  assert.match(sidebar, /t\('nav\.collapseSidebar'\)/);
  assert.ok(sidebar.indexOf('</nav>') < sidebar.indexOf("t('nav.collapseSidebar')"));

  const authLayout = await readFile(
    path.join(root, '..', 'frontend/src/layouts/AuthLayout.jsx'),
    'utf8'
  );
  assert.match(authLayout, /<BrandLogo onDark \/>/);
  assert.match(authLayout, /<BrandLogo \/>/);
  assert.match(authLayout, /h-24 shrink-0/);

  const dashboardLayout = await readFile(
    path.join(root, '..', 'frontend/src/layouts/DashboardLayout.jsx'),
    'utf8'
  );
  assert.match(dashboardLayout, /nyakabaya-sidebar-collapsed/);
  assert.match(dashboardLayout, /onToggleCollapse/);
  assert.match(dashboardLayout, /lg:pl-24/);
  assert.match(dashboardLayout, /lg:pl-64/);

  const topbar = await readFile(
    path.join(root, '..', 'frontend/src/components/layout/Topbar.jsx'),
    'utf8'
  );
  assert.doesNotMatch(topbar, /PanelLeftClose|PanelLeftOpen|onToggleCollapse|collapseSidebar|expandSidebar/);

  const rw = await readFile(path.join(root, '..', 'frontend/src/translations/rw.js'), 'utf8');
  assert.match(rw, /collapseSidebar: "Hisha menu nyamukuru"/);

  const publicLogo = await readFile(path.join(root, '..', 'frontend/public/logo.png'));
  assert.ok(publicLogo.length > 0);
  assert.equal(publicLogo.subarray(1, 4).toString(), 'PNG');
  const inlineLogo = await readFile(
    path.join(root, '..', 'frontend/src/assets/logo-circle.png')
  );
  assert.ok(inlineLogo.length > 0);

  const utility = await readFile(
    path.join(root, '..', 'frontend/src/utils/export.js'),
    'utf8'
  );
  assert.match(utility, /import logoDataUrl from '\.\.\/assets\/logo-circle\.png\?inline'/);
  assert.match(utility, /const logoSize = 72;/);
  assert.match(utility, /const logoY = 10;/);
  assert.match(utility, /doc\.addImage\(logoDataUrl, 'PNG', logoX, logoY, logoSize, logoSize\)/);
  assert.match(utility, /doc\.circle\(logoX \+ logoSize \/ 2/);
  assert.match(utility, /\.document-logo \{[^}]*border-radius: 50%/s);
  assert.match(utility, /min-height: 80pt; padding-right: 88pt/);
  assert.match(utility, /width: 72pt; height: 72pt/);
  assert.match(utility, /<img class="document-logo" src="\$\{logoDataUrl\}"/);

  for (const name of [
    'exportAnnualPdf',
    'exportMemberPdf',
    'exportMonthlyPdf',
    'exportMembersPdf',
    'exportFinesPdf',
  ]) {
    const start = utility.indexOf(`export function ${name}`);
    assert.ok(start >= 0, `${name} must exist`);
    const next = utility.indexOf('\nexport function ', start + 1);
    const body = next === -1 ? utility.slice(start) : utility.slice(start, next);
    assert.match(body, /addDocumentHeader\(doc,/);
  }

  for (const name of [
    'exportAnnualWord',
    'exportMemberWord',
    'exportMonthlyWord',
    'exportMembersWord',
    'exportFinesWord',
  ]) {
    const start = utility.indexOf(`export function ${name}`);
    assert.ok(start >= 0, `${name} must exist`);
    const next = utility.indexOf('\nexport function ', start + 1);
    const body = next === -1 ? utility.slice(start) : utility.slice(start, next);
    assert.match(body, /exportToWord\(/);
  }
});

test('exports translate missing statuses instead of showing raw codes', async () => {
  const utility = await readFile(path.join(root, '..', 'frontend/src/utils/export.js'), 'utf8');
  assert.doesNotMatch(utility, /t\(`status\.\$\{/);
  assert.doesNotMatch(utility, /t\(`gender\.\$\{/);
  assert.match(utility, /function translated\(value, t, namespace, fallback/);
  assert.match(utility, /label === key \? t\(fallback\) : String\(label\)/);
  assert.match(utility, /function memberReportStatus\(row, t\)/);
  assert.ok(utility.includes('memberReportStatus(row, t)'));

  for (const language of ['en', 'fr', 'rw']) {
    const translations = await readFile(
      path.join(root, '..', `frontend/src/translations/${language}.js`),
      'utf8'
    );
    assert.ok(translations.includes('not_created:'), `${language} must define not_created`);
    assert.ok(translations.includes('not_recorded:'), `${language} must define not_recorded`);
    assert.ok(translations.includes('notAvailable:'), `${language} must define notAvailable`);
  }
});

test('dashboard supports year selection', async () => {
  const service = await readFile(path.join(root, 'src/services/dashboardService.js'), 'utf8');
  assert.match(service, /export async function getDashboard\(selectedYear\)/);
  assert.match(service, /getYearSessions\(year\)/);
  assert.match(service, /listSessions\(\{ page: 1, limit: 5, year \}\)/);
  assert.match(service, /WHERE s\.year = \?/);
  assert.match(service, /selectedYear: year/);

  const controller = await readFile(path.join(root, 'src/controllers/dashboardController.js'), 'utf8');
  assert.match(controller, /req\.query\.year/);

  const routes = await readFile(path.join(root, 'src/routes/dashboardRoutes.js'), 'utf8');
  assert.match(routes, /dashboardValidator/);
  assert.match(routes, /validate,/);

  const frontend = await readFile(path.join(root, '..', 'frontend/src/pages/Dashboard.jsx'), 'utf8');
  assert.match(frontend, /buildMeetingYearOptions\(currentYear\)/);
  assert.match(frontend, /dashboardService\.get\(year\)/);
  assert.match(frontend, /<Select/);
  assert.match(frontend, /dashboard\.selectYear/);

  const dashboardService = await readFile(
    path.join(root, '..', 'frontend/src/services/dashboardService.js'),
    'utf8'
  );
  assert.match(dashboardService, /async get\(year\)/);
  assert.match(dashboardService, /params: year \? \{ year \} : undefined/);

  for (const language of ['en', 'fr', 'rw']) {
    const translations = await readFile(
      path.join(root, '..', `frontend/src/translations/${language}.js`),
      'utf8'
    );
    assert.ok(translations.includes('selectYear:'), `${language} must define dashboard.selectYear`);
    assert.ok(translations.includes('selectedMonth:'), `${language} must define dashboard.selectedMonth`);
  }
});

test('kinyarwanda uses uko igaragara for theme labels', async () => {
  const translations = await readFile(
    path.join(root, '..', 'frontend/src/translations/rw.js'),
    'utf8'
  );
  assert.doesNotMatch(translations, /Insanganyamatsiko/);
  assert.match(translations, /theme: "Uko igaragara"/);
  assert.match(translations, /defaultTheme: "Uko igaragara gusanzwe"/);
  assert.match(translations, /Uko igaragara n'ururimi/);
});

test('settings expose public configuration and meeting rules', async () => {
  const service = await readFile(path.join(root, 'src/services/settingsService.js'), 'utf8');
  assert.match(service, /PUBLIC_SETTING_KEYS/);
  assert.match(service, /current_attendance_year/);
  assert.match(service, /export async function getPublicSettings/);

  const controller = await readFile(path.join(root, 'src/controllers/settingsController.js'), 'utf8');
  assert.match(controller, /getPublicSettingsData/);

  const routes = await readFile(path.join(root, 'src/routes/settingsRoutes.js'), 'utf8');
  assert.match(routes, /router\.get\('\/public', settingsController\.getPublicSettingsData\)/);

  const attendance = await readFile(path.join(root, 'src/services/attendanceService.js'), 'utf8');
  assert.match(attendance, /async function getAttendanceSettings/);
  assert.match(attendance, /A reason is required for absent or excused members/);
  assert.match(attendance, /Every active member must be recorded in this meeting/);
  assert.match(attendance, /!normalizeAttendanceReason\(/);

  const client = await readFile(
    path.join(root, '..', 'frontend/src/api/client.js'),
    'utf8'
  );
  assert.match(client, /'A reason is required for absent or excused members': 'errors\.absenceReasonRequired'/);
  assert.match(client, /'Every active member must be recorded in this meeting': 'errors\.allMembersRequired'/);

  const context = await readFile(
    path.join(root, '..', 'frontend/src/context/SettingsContext.jsx'),
    'utf8'
  );
  assert.match(context, /getPublic\(\)/);
  assert.match(context, /currentYear: Number\(settings\?\.current_attendance_year\)/);
  assert.match(context, /document\.title = settings\.system_name/);
});

test('configured attendance year drives meeting year selectors', async () => {
  const format = await readFile(
    path.join(root, '..', 'frontend/src/utils/format.js'),
    'utf8'
  );
  assert.match(format, /export function buildMeetingYearOptions/);

  for (const page of [
    'Attendance',
    'AnnualReports',
    'Dashboard',
    'MemberReport',
    'Fines',
    'MemberDetails',
    'Settings',
  ]) {
    const source = await readFile(
      path.join(root, '..', `frontend/src/pages/${page}.jsx`),
      'utf8'
    );
    assert.match(source, /useSettings/, `${page} must use configured settings`);
  }

  const attendance = await readFile(
    path.join(root, '..', 'frontend/src/pages/Attendance.jsx'),
    'utf8'
  );
  assert.match(attendance, /function defaultForm\(year\)/);
  assert.match(attendance, /buildMeetingYearOptions\(currentYear\)/);

  const settings = await readFile(
    path.join(root, '..', 'frontend/src/pages/Settings.jsx'),
    'utf8'
  );
  assert.match(settings, /buildSettingsYearOptions\(form\.current_attendance_year\)/);
  assert.match(settings, /currentAttendanceYearHint/);
  assert.match(settings, /await refreshSettings\(\)/);
});

test('settings year options cover 2024 to 2050 and system years stop at the configured year', async () => {
  assert.deepEqual(buildMeetingYearOptions(2027), [2024, 2025, 2026, 2027]);
  assert.deepEqual(buildMeetingYearOptions(2024), [2024]);

  const settingsYears = buildSettingsYearOptions(2027);
  assert.equal(settingsYears[0], 2024);
  assert.equal(settingsYears.at(-1), 2050);
  assert.equal(settingsYears.length, 27);
  assert.ok(settingsYears.includes(2027));

  const futureYears = buildSettingsYearOptions(2050);
  assert.equal(futureYears.at(-1), 2050);
  assert.deepEqual(buildMeetingYearOptions(2050), settingsYears);

  assert.equal(
    (await errorsFor(updateSettingsValidator, request({
      body: { settings: { current_attendance_year: 2023 } },
    }))).length,
    1
  );
  assert.equal(
    (await errorsFor(updateSettingsValidator, request({
      body: { settings: { current_attendance_year: 2051 } },
    }))).length,
    1
  );
  assert.equal(
    (await errorsFor(updateSettingsValidator, request({
      body: { settings: { current_attendance_year: 2050 } },
    }))).length,
    0
  );
});

test('meeting terminology replaces session wording in user-facing strings', async () => {
  const service = await readFile(path.join(root, 'src/services/attendanceService.js'), 'utf8');
  const controller = await readFile(path.join(root, 'src/controllers/attendanceController.js'), 'utf8');
  assert.doesNotMatch(service, /Attendance session/);
  assert.doesNotMatch(controller, /Attendance session/);

  const en = await readFile(path.join(root, '..', 'frontend/src/translations/en.js'), 'utf8');
  assert.doesNotMatch(en, /Attendance session/);
  assert.doesNotMatch(en, /Allow sessions/);
  assert.match(en, /attendance_session_create: 'Attendance meeting created'/);
  assert.match(en, /absenceReasonRequired:/);
  assert.match(en, /allMembersRequired:/);

  const fr = await readFile(path.join(root, '..', 'frontend/src/translations/fr.js'), 'utf8');
  assert.doesNotMatch(fr, /séance|Séance/);
  assert.match(fr, /absenceReasonRequired:/);
  assert.match(fr, /allMembersRequired:/);

  const rw = await readFile(path.join(root, '..', 'frontend/src/translations/rw.js'), 'utf8');
  assert.doesNotMatch(rw, /amateraniro/);
  assert.match(rw, /absenceReasonRequired:/);
  assert.match(rw, /allMembersRequired:/);
});
