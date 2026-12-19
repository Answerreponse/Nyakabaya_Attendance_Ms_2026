import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { getDashboard } from '../services/dashboardService.js';

export const getDashboardData = asyncHandler(async (req, res) => {
  const data = await getDashboard(req.query.year ? Number(req.query.year) : undefined);
  return sendSuccess(res, { dashboard: data });
});
