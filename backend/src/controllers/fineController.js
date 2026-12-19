import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { logAudit } from '../utils/audit.js';
import * as fineService from '../services/fineService.js';

export const listFines = asyncHandler(async (req, res) => {
  const fines = await fineService.listFines(req.query);
  return sendSuccess(res, { fines });
});

export const getFine = asyncHandler(async (req, res) => {
  const fine = await fineService.getFineById(req.params.id);
  return sendSuccess(res, { fine });
});

export const getFineHistory = asyncHandler(async (req, res) => {
  const history = await fineService.getFineHistory(req.params.id);
  return sendSuccess(res, { history });
});

export const confirmPayment = asyncHandler(async (req, res) => {
  const result = await fineService.confirmPayment(req.params.id, req.body, req.user, req.ip);
  return sendSuccess(res, result, 'Payment confirmed successfully');
});

export const confirmMemberPayments = asyncHandler(async (req, res) => {
  const result = await fineService.confirmMemberPayments(
    req.params.memberId,
    req.user,
    req.ip
  );
  return sendSuccess(res, result, 'Member fine payments confirmed successfully');
});

export const reverseFine = asyncHandler(async (req, res) => {
  const fine = await fineService.reverseFineById(req.params.id, req.body, req.user, req.ip);
  return sendSuccess(res, { fine }, 'Fine reversed successfully');
});

export const reinstateFine = asyncHandler(async (req, res) => {
  const fine = await fineService.reinstateFineById(req.params.id, req.body, req.user, req.ip);
  return sendSuccess(res, { fine }, 'Fine reinstated successfully');
});

export const resetFines = asyncHandler(async (req, res) => {
  const result = await fineService.resetFines(req.user, req.ip);
  return sendSuccess(res, result, 'Fines restarted from zero successfully');
});

export const processFines = asyncHandler(async (req, res) => {
  const result = await fineService.reconcileFines(req.user, req.ip);
  await logAudit({
    userId: req.user.id,
    action: 'fine.process',
    entityType: 'fine',
    details: { triggeredBy: req.user.id },
    ipAddress: req.ip,
  });
  return sendSuccess(res, result, 'Fine processing completed');
});
