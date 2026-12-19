import fs from 'node:fs';
import path from 'node:path';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../utils/response.js';
import { uploadRoot } from '../middleware/upload.js';
import * as memberService from '../services/memberService.js';

function removeOldPhoto(photoUrl) {
  if (!photoUrl || !photoUrl.startsWith('/uploads/')) return;
  const filePath = path.join(uploadRoot, path.basename(photoUrl));
  fs.promises.unlink(filePath).catch(() => {});
}

function buildPhotoUrl(req) {
  return req.file ? `/uploads/${req.file.filename}` : undefined;
}

export const listMembers = asyncHandler(async (req, res) => {
  const result = await memberService.listMembers(req.query);
  return sendSuccess(res, { members: result.members }, 'OK', 200, result.meta);
});

export const getMember = asyncHandler(async (req, res) => {
  const member = await memberService.getMemberById(req.params.id);
  const attendanceSummary = await memberService.getMemberAttendanceSummary(req.params.id);
  return sendSuccess(res, { member, attendanceSummary });
});

export const getMemberOptions = asyncHandler(async (_req, res) => {
  const members = await memberService.getMemberOptions();
  return sendSuccess(res, { members });
});

export const createMember = asyncHandler(async (req, res) => {
  const payload = { ...req.body, photoUrl: buildPhotoUrl(req) };
  const member = await memberService.createMember(payload, req.user, req.ip);
  return sendCreated(res, { member }, 'Member registered successfully');
});

export const updateMember = asyncHandler(async (req, res) => {
  const existing = await memberService.getMemberById(req.params.id);
  const payload = { ...req.body };

  const photoUrl = buildPhotoUrl(req);
  if (photoUrl) payload.photoUrl = photoUrl;

  const member = await memberService.updateMember(req.params.id, payload, req.user, req.ip);
  if (photoUrl && existing.photoUrl && existing.photoUrl !== photoUrl) {
    removeOldPhoto(existing.photoUrl);
  }
  return sendSuccess(res, { member }, 'Member updated successfully');
});

export const updateMemberStatus = asyncHandler(async (req, res) => {
  const member = await memberService.updateMemberStatus(
    req.params.id,
    req.body.status,
    req.user,
    req.ip
  );
  return sendSuccess(res, { member }, 'Member status updated successfully');
});

export const deleteMember = asyncHandler(async (req, res) => {
  const member = await memberService.deleteMember(req.params.id, req.user, req.ip);
  removeOldPhoto(member.photoUrl);
  return sendSuccess(res, { member }, 'Member deleted permanently');
});
