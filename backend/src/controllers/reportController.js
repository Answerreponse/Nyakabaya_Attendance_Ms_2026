import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { logAudit } from '../utils/audit.js';
import * as reportService from '../services/reportService.js';

async function logReportAccess(req, action, details) {
  await logAudit({
    userId: req.user.id,
    action,
    entityType: 'report',
    entityId: String(details.year),
    details,
    ipAddress: req.ip,
  });
}

export const getAnnualReport = asyncHandler(async (req, res) => {
  const year = Number(req.params.year);
  const report = await reportService.getAnnualReport(year);
  await logReportAccess(req, 'report.annual', { year });
  return sendSuccess(res, { report });
});

export const getMemberReport = asyncHandler(async (req, res) => {
  const memberId = Number(req.params.memberId);
  const year = Number(req.params.year);
  const report = await reportService.getMemberAnnualReport(memberId, year);
  await logReportAccess(req, 'report.member', { memberId, year });
  return sendSuccess(res, { report });
});

export const getMonthlyReport = asyncHandler(async (req, res) => {
  const year = Number(req.params.year);
  const month = Number(req.params.month);
  const report = await reportService.getMonthlyReport(year, month);
  await logReportAccess(req, 'report.monthly', { year, month });
  return sendSuccess(res, { report });
});
