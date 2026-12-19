import test from 'node:test';
import assert from 'node:assert/strict';
import ApiError from '../src/utils/ApiError.js';
import { sendSuccess, sendCreated } from '../src/utils/response.js';

test('ApiError factories set the expected status codes', () => {
  assert.equal(ApiError.badRequest().statusCode, 400);
  assert.equal(ApiError.unauthorized().statusCode, 401);
  assert.equal(ApiError.forbidden().statusCode, 403);
  assert.equal(ApiError.notFound().statusCode, 404);
  assert.equal(ApiError.conflict().statusCode, 409);
  assert.equal(ApiError.unprocessable().statusCode, 422);
});

function mockResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('success responses share one consistent envelope', () => {
  const res = mockResponse();
  sendSuccess(res, { user: { id: 1 } }, 'OK', 200, { total: 1 });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, {
    success: true,
    message: 'OK',
    data: { user: { id: 1 } },
    meta: { total: 1 },
  });

  const created = mockResponse();
  sendCreated(created, { id: 2 }, 'Created');
  assert.equal(created.statusCode, 201);
  assert.equal(created.body.success, true);
});
