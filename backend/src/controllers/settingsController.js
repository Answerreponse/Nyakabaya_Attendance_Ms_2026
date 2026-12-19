import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { logAudit } from '../utils/audit.js';
import { getPublicSettings, getSettingsMap, updateSettings } from '../services/settingsService.js';

export const getSettings = asyncHandler(async (_req, res) => {
  const settings = await getSettingsMap();
  return sendSuccess(res, { settings });
});

export const getPublicSettingsData = asyncHandler(async (_req, res) => {
  const settings = await getPublicSettings();
  return sendSuccess(res, { settings });
});

export const saveSettings = asyncHandler(async (req, res) => {
  const settings = await updateSettings(req.body.settings);
  await logAudit({
    userId: req.user.id,
    action: 'settings.update',
    entityType: 'system_settings',
    entityId: 'global',
    details: { changes: req.body.settings },
    ipAddress: req.ip,
  });
  return sendSuccess(res, { settings }, 'Settings saved successfully');
});
