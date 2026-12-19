import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePagination, buildPaginationMeta } from '../src/utils/pagination.js';

test('parsePagination applies defaults and bounds', () => {
  assert.deepEqual(parsePagination(), { page: 1, limit: 10, offset: 0 });
  assert.deepEqual(parsePagination({ page: '3', limit: '25' }), { page: 3, limit: 25, offset: 50 });
  assert.deepEqual(parsePagination({ page: '-2', limit: '1000' }), { page: 1, limit: 100, offset: 0 });
});

test('buildPaginationMeta reports empty and populated results', () => {
  assert.deepEqual(buildPaginationMeta(0, 1, 10), {
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });
  assert.deepEqual(buildPaginationMeta(21, 2, 10), {
    total: 21,
    page: 2,
    limit: 10,
    totalPages: 3,
    hasNextPage: true,
    hasPreviousPage: true,
  });
});
