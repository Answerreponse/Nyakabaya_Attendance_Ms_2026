import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../utils/response.js';
import * as attendanceService from '../services/attendanceService.js';

export const listSessions = asyncHandler(async (req, res) => {
  const result = await attendanceService.listSessions(req.query);
  return sendSuccess(res, { sessions: result.sessions }, 'OK', 200, result.meta);
});

export const createSession = asyncHandler(async (req, res) => {
  const session = await attendanceService.createSession(req.body, req.user, req.ip);
  return sendCreated(res, { session }, 'Attendance meeting created successfully');
});

export const getSession = asyncHandler(async (req, res) => {
  const data = await attendanceService.getSessionMembers(req.params.id);
  return sendSuccess(res, data);
});

export const getSessionRecords = asyncHandler(async (req, res) => {
  const data = await attendanceService.getSessionMembers(req.params.id);
  return sendSuccess(res, { session: data.session, records: data.members });
});

export const updateSession = asyncHandler(async (req, res) => {
  const session = await attendanceService.updateSession(req.params.id, req.body, req.user, req.ip);
  return sendSuccess(res, { session }, 'Attendance meeting updated successfully');
});

export const saveRecords = asyncHandler(async (req, res) => {
  const data = await attendanceService.saveRecords(req.params.id, req.body.records, req.user, req.ip);
  return sendSuccess(res, data, 'Attendance saved successfully');
});

export const updateRecord = asyncHandler(async (req, res) => {
  const data = await attendanceService.updateRecord(req.params.id, req.body, req.user, req.ip);
  return sendSuccess(res, data, 'Attendance record updated successfully');
});

export const finalizeSession = asyncHandler(async (req, res) => {
  const session = await attendanceService.finalizeSession(req.params.id, req.user, req.ip);
  return sendSuccess(res, { session }, 'Attendance meeting finalized successfully');
});

export const reopenSession = asyncHandler(async (req, res) => {
  const session = await attendanceService.reopenSession(req.params.id, req.user, req.ip);
  return sendSuccess(res, { session }, 'Attendance meeting reopened successfully');
});
