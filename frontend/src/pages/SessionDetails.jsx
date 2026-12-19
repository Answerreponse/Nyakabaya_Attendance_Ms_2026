import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CalendarCheck,
  CheckCircle2,
  Clock3,
  Download,
  Lock,
  FileText,
  Save,
  Search,
  Unlock,
  Users,
  XCircle,
} from 'lucide-react';
import attendanceService from '../services/attendanceService.js';
import reportService from '../services/reportService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage } from '../api/client.js';
import { PERMISSIONS } from '../utils/constants.js';
import {
  classNames,
  formatDate,
  formatDateTime,
  formatPercent,
  monthName,
} from '../utils/format.js';
import { exportMonthlyPdf, exportMonthlyWord } from '../utils/export.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/FormControls.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import StatCard from '../components/ui/StatCard.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';

const STATUS_OPTIONS = ['present', 'absent', 'excused'];

const ACTIVE_STATUS_CLASSES = {
  present: 'border-emerald-500 bg-emerald-500 text-white shadow-sm',
  absent: 'border-rose-500 bg-rose-500 text-white shadow-sm',
  excused: 'border-amber-500 bg-amber-500 text-white shadow-sm',
};

function toRecordMap(members) {
  const map = {};
  for (const member of members) {
    map[member.id] = {
      status: member.attendanceStatus || '',
      reason: ['absent', 'excused'].includes(member.attendanceStatus)
        ? member.attendanceReason || member.attendanceNotes || ''
        : '',
      recordedByName: member.recordedByName || null,
      recordedAt: member.recordedAt || null,
    };
  }
  return map;
}

export function SessionDetails() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const { hasPermission } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [records, setRecords] = useState({});
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const canRecord = hasPermission(PERMISSIONS.attendanceRecord);
  const canFinalize = hasPermission(PERMISSIONS.attendanceFinalize);
  const canReopen = hasPermission(PERMISSIONS.attendanceReopen);
  const canExport = hasPermission(PERMISSIONS.reportsExport);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await attendanceService.getSession(id);
      setData(result);
      setRecords(toRecordMap(result.members));
      setDirty(false);
    } catch (err) {
      setError(getErrorMessage(err, t('attendance.sessionNotFound')));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!dirty) return undefined;
    const handler = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const session = data?.session;
  const members = data?.members || [];
  const finalized = session?.status === 'completed';
  const dayLocked = Boolean(session && !session.isEditableToday);
  const locked = finalized || dayLocked;
  const editable = canRecord && !locked;

  const computed = useMemo(() => {
    const statuses = members.map((member) => records[member.id]?.status).filter(Boolean);
    const present = statuses.filter((status) => status === 'present').length;
    const absent = statuses.filter((status) => status === 'absent').length;
    const excused = statuses.filter((status) => status === 'excused').length;
    const recorded = statuses.length;
    const total = members.length;
    return {
      total,
      recorded,
      present,
      absent,
      excused,
      notRecorded: Math.max(total - recorded, 0),
      completion: total > 0 ? Math.round((recorded / total) * 100) : 0,
      attendanceRate: recorded > 0 ? Math.round((present / recorded) * 100) : 0,
    };
  }, [members, records]);

  const filteredMembers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return members.filter((member) => {
      const status = records[member.id]?.status;
      if (filter === 'recorded' && !status) return false;
      if (filter === 'not_recorded' && status) return false;
      if (!term) return true;
      return (
        member.fullName.toLowerCase().includes(term) ||
        member.memberCode.toLowerCase().includes(term) ||
        (member.phone || '').toLowerCase().includes(term)
      );
    });
  }, [members, records, search, filter]);

  const setStatus = (memberId, status) => {
    setRecords((current) => ({
      ...current,
      [memberId]: {
        ...current[memberId],
        status,
        reason: status === 'present' || !status ? '' : current[memberId]?.reason || '',
      },
    }));
    setDirty(true);
  };

  const setReason = (memberId, reason) => {
    setRecords((current) => ({
      ...current,
      [memberId]: { ...current[memberId], reason },
    }));
    setDirty(true);
  };

  const applyBulk = (status) => {
    setRecords((current) => {
      const next = { ...current };
      for (const member of filteredMembers) {
        next[member.id] = {
          ...next[member.id],
          status: status || '',
          reason: status === 'absent' || status === 'excused' ? next[member.id]?.reason || '' : '',
        };
      }
      return next;
    });
    setDirty(true);
  };

  const handleSave = async () => {
    const payload = members
      .filter((member) => records[member.id]?.status)
      .map((member) => {
        const status = records[member.id].status;
        return {
          memberId: member.id,
          status,
          reason: ['absent', 'excused'].includes(status)
            ? records[member.id].reason?.trim() || undefined
            : undefined,
        };
      });

    if (payload.length === 0) {
      notify.warning(t('attendance.statusRequired'));
      return;
    }

    setSaving(true);
    try {
      const result = await attendanceService.saveRecords(id, payload);
      setData(result);
      setRecords(toRecordMap(result.members));
      setDirty(false);
      notify.success(t('attendance.saved'));
    } catch (err) {
      notify.error(getErrorMessage(err, t('errors.saveFailed')));
    } finally {
      setSaving(false);
    }
  };

  const handleFinalize = async () => {
    if (dirty) {
      notify.warning(t('attendance.saveFirst'));
      setConfirmAction(null);
      return;
    }
    setActionLoading(true);
    try {
      await attendanceService.finalizeSession(id);
      notify.success(t('attendance.finalized'));
      setConfirmAction(null);
      await load();
    } catch (err) {
      notify.error(getErrorMessage(err, t('attendance.finalizeFailed')));
    } finally {
      setActionLoading(false);
    }
  };

  const handleReopen = async () => {
    setActionLoading(true);
    try {
      await attendanceService.reopenSession(id);
      notify.success(t('attendance.reopened'));
      setConfirmAction(null);
      await load();
    } catch (err) {
      notify.error(getErrorMessage(err, t('errors.saveFailed')));
    } finally {
      setActionLoading(false);
    }
  };

  const handleExport = async (format) => {
    setExporting(true);
    try {
      const report = await reportService.monthly(session.year, session.month);
      if (format === 'word') {
        exportMonthlyWord(report, { t, locale: i18n.language });
      } else {
        exportMonthlyPdf(report, { t, locale: i18n.language });
      }
      notify.success(t('notifications.exportReady'));
    } catch (err) {
      notify.error(getErrorMessage(err, t('reports.exportFailed')));
    } finally {
      setExporting(false);
    }
  };

  if (loading) return <LoadingState className="py-24" />;
  if (error || !session) {
    return (
      <ErrorState
        title={t('attendance.sessionNotFound')}
        message={error}
        onRetry={() => navigate('/attendance')}
        className="py-24"
      />
    );
  }

  return (
    <div>
      <PageHeader
        title={`${monthName(session.month, i18n.language)} ${session.year}`}
        subtitle={`${t('attendance.sessionDetails')} · ${t(`status.${session.status}`)}`}
        backTo="/attendance"
        backLabel={t('attendance.backToSessions')}
        icon={CalendarCheck}
        actions={
          <div className="no-print flex flex-wrap items-center gap-2">
            {canExport ? (
              <>
                <Button variant="outline" icon={Download} onClick={() => handleExport('pdf')} loading={exporting}>
                  {t('common.exportPdf')}
                </Button>
                <Button variant="outline" icon={FileText} onClick={() => handleExport('word')} loading={exporting}>
                  {t('common.exportWord')}
                </Button>
              </>
            ) : null}
            {finalized && canReopen && !dayLocked ? (
              <Button variant="outline" icon={Unlock} onClick={() => setConfirmAction('reopen')}>
                {t('common.reopen')}
              </Button>
            ) : null}
            {!finalized && !dayLocked && canFinalize ? (
              <Button icon={Lock} onClick={() => setConfirmAction('finalize')}>
                {t('common.finalize')}
              </Button>
            ) : null}
          </div>
        }
      />

      {finalized ? (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">
              {t('attendance.lockedMessage')}
            </p>
            <p className="mt-0.5 text-xs text-emerald-700/80 dark:text-emerald-300/80">
              {dayLocked
                ? t('attendance.autoFinalizedDescription', {
                    date: formatDate(session.attendanceDate, i18n.language),
                  })
                : t('attendance.lockedDescription')}
            </p>
          </div>
        </div>
      ) : dayLocked ? (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 dark:border-amber-500/30 dark:bg-amber-500/10">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-200">
              {t('attendance.dayLockedMessage')}
            </p>
            <p className="mt-0.5 text-xs text-amber-700/80 dark:text-amber-300/80">
              {t('attendance.dayLockedDescription', {
                date: formatDate(session.attendanceDate, i18n.language),
              })}
            </p>
          </div>
        </div>
      ) : null}

      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
        <span>{t('attendance.meetingDate')}:</span>
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          {formatDate(session.meetingDate || session.attendanceDate || session.createdAt, i18n.language)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard title={t('attendance.totalMembers')} value={computed.total} icon={Users} tone="brand" />
        <StatCard title={t('attendance.presentCount')} value={computed.present} icon={CheckCircle2} tone="emerald" />
        <StatCard title={t('attendance.absentCount')} value={computed.absent} icon={XCircle} tone="rose" />
        <StatCard title={t('attendance.excusedCount')} value={computed.excused} icon={Clock3} tone="amber" />
        <StatCard
          title={t('attendance.attendanceRate')}
          value={formatPercent(computed.attendanceRate)}
          icon={CalendarCheck}
          tone="sky"
        />
      </div>

      <Card className="mt-6 print-area">
        <CardHeader
          title={t('attendance.recordTitle')}
          subtitle={t('attendance.recordSubtitle')}
          actions={
            <div className="no-print flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>
                {t('attendance.progress')}: {computed.recorded}/{computed.total}
              </span>
              <ProgressBar value={computed.completion} className="w-24" />
            </div>
          }
        />

        <div className="no-print flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 xl:flex-row xl:items-center">
          <div className="relative w-full xl:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('attendance.searchMember')}
              aria-label={t('attendance.searchMember')}
              className="pl-9"
            />
          </div>
          <Select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            aria-label={t('members.filterStatus')}
            options={[
              { value: 'all', label: t('attendance.filterAll') },
              { value: 'recorded', label: t('attendance.filterRecorded') },
              { value: 'not_recorded', label: t('attendance.filterNotRecorded') },
            ]}
            className="xl:w-48"
          />
          {editable ? (
            <div className="flex flex-wrap gap-2 xl:ml-auto">
              <Button size="sm" variant="outline" onClick={() => applyBulk('present')}>
                {t('attendance.markAllPresent')}
              </Button>
              <Button size="sm" variant="outline" onClick={() => applyBulk('absent')}>
                {t('attendance.markAllAbsent')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => applyBulk('')}>
                {t('attendance.clearAll')}
              </Button>
            </div>
          ) : null}
        </div>

        {members.length === 0 ? (
          <EmptyState
            icon={Users}
            title={t('attendance.noMembers')}
            description={t('attendance.noMembersDescription')}
          />
        ) : filteredMembers.length === 0 ? (
          <EmptyState
            icon={Search}
            title={t('common.noResults')}
            description={t('members.noResultsDescription')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <caption className="sr-only">{t('attendance.recordTitle')}</caption>
              <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th scope="col" className="w-72 px-4 py-3">
                    {t('attendance.member')}
                  </th>
                  <th scope="col" className="w-56 px-4 py-3">
                    {t('attendance.status')}
                  </th>
                  <th scope="col" className="px-4 py-3">
                    {t('attendance.reasonForAbsence')}
                  </th>
                  <th scope="col" className="w-40 px-4 py-3 text-right">
                    {t('attendance.recordedBy')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredMembers.map((member) => {
                  const record = records[member.id] || {};
                  const reasonAllowed = ['absent', 'excused'].includes(record.status);
                  return (
                    <tr key={member.id} className="align-middle">
                      <td className="px-4 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar name={member.fullName} src={member.photoUrl} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                              {member.fullName}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                {member.memberCode}
                              </span>
                              {member.memberStatus === 'inactive' ? (
                                <StatusBadge status="inactive" className="px-1.5 py-0 text-[9px]" />
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        {editable ? (
                          <div className="flex flex-wrap gap-1.5">
                            {STATUS_OPTIONS.map((status) => (
                              <button
                                key={status}
                                type="button"
                                onClick={() => setStatus(member.id, record.status === status ? '' : status)}
                                aria-pressed={record.status === status}
                                className={classNames(
                                  'rounded-lg border px-3 py-1.5 text-xs font-semibold transition',
                                  record.status === status
                                    ? ACTIVE_STATUS_CLASSES[status]
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                                )}
                              >
                                {t(`status.${status}`)}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <StatusBadge status={record.status || 'not_recorded'} />
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        {editable && reasonAllowed ? (
                          <Input
                            value={record.reason || ''}
                            onChange={(event) => setReason(member.id, event.target.value)}
                            placeholder={t('attendance.reasonForAbsence')}
                            aria-label={`${t('attendance.reasonForAbsence')} — ${member.fullName}`}
                            maxLength={255}
                            className="h-9 py-1.5 text-xs"
                          />
                        ) : (
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {reasonAllowed ? record.reason || '—' : '—'}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right text-[11px] text-slate-400">
                        {record.recordedByName ? (
                          <>
                            <p className="truncate">{record.recordedByName}</p>
                            <p>{formatDateTime(record.recordedAt, i18n.language)}</p>
                          </>
                        ) : (
                          <span>{t('common.notRecorded')}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {editable ? (
          <div className="no-print flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3.5 dark:border-slate-800 sm:flex-row">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {dirty ? t('attendance.unsavedChanges') : t('attendance.finalizeHint')}
            </p>
            <Button icon={Save} onClick={handleSave} loading={saving} disabled={!dirty}>
              {saving ? t('common.saving') : t('attendance.saveAttendance')}
            </Button>
          </div>
        ) : null}
      </Card>

      <ConfirmDialog
        open={confirmAction === 'finalize'}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleFinalize}
        loading={actionLoading}
        variant="primary"
        title={t('attendance.finalizeTitle')}
        message={t('attendance.finalizeMessage')}
        confirmLabel={t('common.finalize')}
      />
      <ConfirmDialog
        open={confirmAction === 'reopen'}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleReopen}
        loading={actionLoading}
        variant="primary"
        title={t('attendance.reopenTitle')}
        message={t('attendance.reopenMessage')}
        confirmLabel={t('common.reopen')}
      />
    </div>
  );
}

export default SessionDetails;
