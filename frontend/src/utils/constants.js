export const ATTENDANCE_STATUSES = ['present', 'absent', 'excused'];
export const SESSION_STATUSES = ['not_created', 'draft', 'in_progress', 'completed'];
export const MEMBER_STATUSES = ['active', 'inactive'];
export const GENDERS = ['male', 'female', 'other'];
export const LANGUAGES = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'fr', label: 'Français', short: 'FR' },
  { code: 'rw', label: 'Kinyarwanda', short: 'RW' },
];
export const THEMES = ['light', 'dark', 'system'];

export const PERMISSIONS = {
  membersView: 'members.view',
  membersCreate: 'members.create',
  membersUpdate: 'members.update',
  attendanceView: 'attendance.view',
  attendanceCreate: 'attendance.create',
  attendanceRecord: 'attendance.record',
  attendanceFinalize: 'attendance.finalize',
  attendanceReopen: 'attendance.reopen',
  finesView: 'fines.view',
  finesConfirm: 'fines.confirm',
  reportsView: 'reports.view',
  reportsExport: 'reports.export',
  usersManage: 'users.manage',
  auditView: 'audit.view',
  settingsView: 'settings.view',
  settingsManage: 'settings.manage',
};

export const STATUS_BADGE_CLASSES = {
  present: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  absent: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  excused: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  not_recorded: 'bg-slate-100 text-slate-600 dark:bg-slate-700/50 dark:text-slate-300',
  no_session: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
  not_created: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
  draft: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  in_progress: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  unpaid: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  paid: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  reversed: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  refunded: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  active: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  inactive: 'bg-slate-200 text-slate-600 dark:bg-slate-700/60 dark:text-slate-300',
  male: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  female: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-300',
  other: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
};

export const CHART_COLORS = {
  present: '#10b981',
  absent: '#f43f5e',
  excused: '#f59e0b',
  notRecorded: '#94a3b8',
  brand: '#2f8880',
  accent: '#f9b223',
};

export const CURRENT_YEAR = new Date().getFullYear();
