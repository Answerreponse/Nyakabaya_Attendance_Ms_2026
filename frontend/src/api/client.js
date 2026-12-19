import axios from 'axios';
import i18n from '../translations/i18n.js';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const API_ORIGIN = /^https?:\/\//i.test(baseURL)
  ? baseURL.replace(/\/api\/?$/, '')
  : '';

export const TOKEN_KEY = 'nyakabaya-token';

const MESSAGE_TRANSLATIONS = {
  'A meeting already exists for this month': 'attendance.sessionExists',
  'A member with this email already exists': 'errors.emailExists',
  'A reason is required for absent or excused members': 'errors.absenceReasonRequired',
  'A valid fine is required': 'validation.validFine',
  'A valid member is required': 'validation.selectMember',
  'A valid payment amount is required': 'errors.paymentAmountRequired',
  'A valid role is required': 'validation.validRole',
  'A valid year is required': 'validation.yearRange',
  'At least one active administrator must remain': 'errors.atLeastOneAdmin',
  'Attendance record not found': 'errors.attendanceRecordNotFound',
  'Attendance meeting not found': 'attendance.sessionNotFound',
  'Authentication token is invalid or has expired': 'errors.tokenInvalid',
  'Authentication token is missing': 'errors.tokenMissing',
  'Between 1 and 1000 attendance records are required': 'validation.recordsRange',
  'Current password is incorrect': 'errors.passwordIncorrect',
  'Current password is required': 'validation.required',
  'Date of birth must be a valid date': 'validation.dobInvalid',
  'Email is already in use': 'errors.emailExists',
  'Email or username is required': 'validation.required',
  'Every active member must be recorded in this meeting': 'errors.allMembersRequired',
  'Fine not found': 'errors.fineNotFound',
  'Fine processing is already running. Please try again.': 'errors.fineProcessingBusy',
  'Gender must be male, female or other': 'validation.genderRequired',
  'Internal server error': 'errors.server',
  'Invalid credentials': 'auth.invalidCredentials',
  'Member not found': 'members.notFound',
  'Member registration is busy, please try again': 'errors.memberRegistrationBusy',
  'Month must be between 1 and 12': 'validation.monthRange',
  'Network Error': 'errors.network',
  'New password must be between 8 and 72 characters': 'validation.passwordLength',
  'New password must be different from the current password': 'errors.passwordSame',
  'New password must contain a letter': 'validation.passwordComplexity',
  'New password must contain a number': 'validation.passwordComplexity',
  'No changes were provided': 'errors.noChanges',
  'One or more selected members do not exist': 'errors.memberSelectionInvalid',
  'Only a reversed fine can be reinstated': 'errors.onlyReversedReinstate',
  'Only an authorized administrator may perform this financial action': 'errors.adminFinancialOnly',
  'Only an unpaid fine can be reversed': 'errors.onlyUnpaidReverse',
  'Password is required': 'validation.required',
  'Reopen this meeting before changing attendance': 'errors.reopenBeforeEdit',
  'Reopen this meeting before editing it': 'errors.reopenBeforeEdit',
  'Request failed with status code 500': 'errors.server',
  'Save attendance records before finalizing this meeting': 'attendance.saveFirst',
  'Settings must be an object': 'errors.generic',
  'Status must be active or inactive': 'validation.selectStatus',
  'Status must be present, absent or excused': 'validation.selectStatus',
  'The payment amount must be greater than zero': 'validation.paymentAmountRequired',
  'The requested resource was not found': 'errors.notFound',
  'The selected role does not exist': 'errors.roleNotFound',
  'This fine has already been paid or closed': 'errors.fineClosed',
  'This meeting can only be edited on the day attendance was recorded': 'errors.meetingDayLocked',
  'This member has no outstanding fines': 'errors.noOutstandingFines',
  'This session has ended. Please sign in again.': 'errors.sessionEnded',
  'Too many login attempts. Please try again later.': 'errors.tooManyLoginAttempts',
  'Too many requests. Please try again later.': 'errors.tooManyRequests',
  'User account is deactivated': 'errors.accountDeactivated',
  'User account no longer exists': 'errors.accountMissing',
  'User not found': 'errors.userNotFound',
  'Username is already in use': 'errors.usernameExists',
  'Username may only contain letters, numbers, dots, dashes and underscores': 'validation.usernameFormat',
  'You cannot deactivate your own account': 'errors.cannotDeactivateSelf',
  'You do not have permission to perform this action': 'errors.noPermissionAction',
  'Your role does not allow this action': 'errors.roleNotAllowed',
  'A reason is required': 'validation.correctionReasonRequired',
  'Reason must be 255 characters or fewer': 'validation.reasonTooLong',
  'Year must be between 1900 and 2200': 'validation.yearRange',
};

function translateMessage(message, fallbackKey) {
  const key = MESSAGE_TRANSLATIONS[message];
  if (key) return i18n.t(key);
  return message ? i18n.t(fallbackKey) : null;
}

const client = axios.create({
  baseURL,
  timeout: 25000,
  withCredentials: true,
  headers: { Accept: 'application/json' },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    if (status === 401 && !url.includes('/auth/login')) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new CustomEvent('nyakabaya:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const raw = error?.response?.data?.message || error?.message;
  return translateMessage(raw, 'errors.generic') || fallback;
}

export function getValidationErrors(error) {
  const errors = error?.response?.data?.errors;
  if (!Array.isArray(errors)) return {};
  return errors.reduce((acc, item) => {
    if (item?.field && !acc[item.field]) {
      acc[item.field] = translateMessage(item.message, 'errors.validation') || i18n.t('errors.validation');
    }
    return acc;
  }, {});
}

export function assetUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

export default client;
