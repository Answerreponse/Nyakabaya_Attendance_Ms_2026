import test from 'node:test';
import assert from 'node:assert/strict';
import { validationResult } from 'express-validator';
import { validate } from '../src/middleware/validate.js';
import { annualReportValidator, monthlyReportValidator } from '../src/validators/reportValidators.js';
import { bulkRecordsValidator } from '../src/validators/attendanceValidators.js';
import { createMemberValidator } from '../src/validators/memberValidators.js';

function request(values = {}) {
  return { body: {}, params: {}, query: {}, headers: {}, ...values };
}

async function errorsFor(validators, req) {
  for (const chain of validators) await chain.run(req);
  return validationResult(req).array({ onlyFirstError: true });
}

test('report validators reject invalid years and months', async () => {
  assert.equal((await errorsFor(annualReportValidator, request({ params: { year: 'abc' } }))).length, 1);
  assert.equal((await errorsFor(annualReportValidator, request({ params: { year: '1800' } }))).length, 1);
  assert.equal((await errorsFor(annualReportValidator, request({ params: { year: '2026' } }))).length, 0);

  const badMonth = await errorsFor(monthlyReportValidator, request({ params: { year: '2026', month: '13' } }));
  assert.equal(badMonth.length, 1);
  assert.equal(badMonth[0].path, 'month');
});

test('bulk attendance payload is bounded', async () => {
  const records = Array.from({ length: 1001 }, (_, index) => ({
    memberId: index + 1,
    status: 'present',
  }));
  assert.equal((await errorsFor(bulkRecordsValidator, request({ params: { id: '1' }, body: { records } }))).length, 1);

  const valid = records.slice(0, 10);
  assert.equal((await errorsFor(bulkRecordsValidator, request({ params: { id: '1' }, body: { records: valid } }))).length, 0);
});

test('member validators enforce enum values and email format', async () => {
  const invalid = await errorsFor(
    createMemberValidator,
    request({ body: { firstName: 'A', lastName: 'B', gender: 'unknown', email: 'not-an-email' } })
  );
  assert.ok(invalid.some((error) => error.path === 'gender'));
  assert.ok(invalid.some((error) => error.path === 'email'));
});

test('validate middleware returns a structured 422 with first errors', async () => {
  const req = { body: {}, params: { year: 'abc' }, query: {}, headers: {} };
  for (const chain of annualReportValidator) await chain.run(req);
  let forwarded = null;
  validate(req, {}, (error) => {
    forwarded = error;
  });
  assert.ok(forwarded);
  assert.equal(forwarded.statusCode, 422);
  assert.equal(forwarded.errors[0].field, 'year');
});
