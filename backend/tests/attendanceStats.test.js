import test from 'node:test';
import assert from 'node:assert/strict';
import { computeStats } from '../src/services/attendanceService.js';

test('computeStats derives completion, rate and remaining records', () => {
  assert.deepEqual(computeStats({ eligible: 10, recorded: 7, present: 5, absent: 1, excused: 1 }), {
    totalEligible: 10,
    recorded: 7,
    present: 5,
    absent: 1,
    excused: 1,
    notRecorded: 3,
    completion: 70,
    attendanceRate: 71,
  });
});

test('computeStats handles empty sessions and stale recorded counts', () => {
  assert.deepEqual(computeStats({}), {
    totalEligible: 0,
    recorded: 0,
    present: 0,
    absent: 0,
    excused: 0,
    notRecorded: 0,
    completion: 0,
    attendanceRate: 0,
  });
  assert.equal(computeStats({ eligible: 3, recorded: 9 }).notRecorded, 0);
});
