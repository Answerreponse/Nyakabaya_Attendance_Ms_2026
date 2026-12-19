import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  UserCheck,
  UserX,
  Users,
  XCircle,
} from 'lucide-react';
import memberService from '../services/memberService.js';
import reportService from '../services/reportService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { getErrorMessage } from '../api/client.js';
import { PERMISSIONS } from '../utils/constants.js';
import { formatDate, formatPercent, monthName } from '../utils/format.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import StatCard from '../components/ui/StatCard.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';

export function MemberDetails() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const { hasPermission, isAdmin } = useAuth();
  const { notify } = useToast();
  const { currentYear } = useSettings();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const year = currentYear;

  const canUpdate = hasPermission(PERMISSIONS.membersUpdate);
  const canViewReports = hasPermission(PERMISSIONS.reportsView);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [memberData, memberReport] = await Promise.all([
        memberService.get(id),
        canViewReports ? reportService.member(id, year).catch(() => null) : Promise.resolve(null),
      ]);
      setData(memberData);
      setReport(memberReport);
    } catch (err) {
      setError(getErrorMessage(err, t('members.notFound')));
    } finally {
      setLoading(false);
    }
  }, [id, canViewReports, year, t]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async () => {
    if (!data?.member) return;
    setActionLoading(true);
    try {
      const nextStatus = data.member.status === 'active' ? 'inactive' : 'active';
      await memberService.updateStatus(data.member.id, nextStatus);
      notify.success(nextStatus === 'active' ? t('members.reactivated') : t('members.deactivated'));
      setConfirmOpen(false);
      await load();
    } catch (err) {
      notify.error(getErrorMessage(err, t('errors.saveFailed')));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!data?.member) return;
    setDeleteLoading(true);
    try {
      await memberService.remove(data.member.id);
      notify.success(t('members.deleted'));
      setDeleteOpen(false);
      navigate('/members');
    } catch (err) {
      notify.error(getErrorMessage(err, t('errors.deleteFailed')));
    } finally {
      setDeleteLoading(false);
    }
  };

  if (loading) return <LoadingState className="py-24" />;
  if (error || !data) {
    return (
      <ErrorState
        title={t('members.notFound')}
        message={error}
        onRetry={() => navigate('/members')}
        className="py-24"
      />
    );
  }

  const { member, attendanceSummary } = data;
  const monthly = report?.months || [];
  const recordedMonths = monthly.filter((row) => ['present', 'absent', 'excused'].includes(row.status));

  return (
    <div>
      <PageHeader
        title={member.fullName}
        subtitle={`${member.memberCode} · ${t('members.memberProfile')}`}
        backTo="/members"
        backLabel={t('members.backToMembers')}
        icon={Users}
        actions={
          <>
            {canUpdate ? (
              <Button as={Link} to={`/members/${member.id}/edit`} variant="outline" icon={Pencil}>
                {t('common.edit')}
              </Button>
            ) : null}
            {canUpdate ? (
              <Button
                variant={member.status === 'active' ? 'danger' : 'success'}
                icon={member.status === 'active' ? UserX : UserCheck}
                onClick={() => setConfirmOpen(true)}
              >
                {member.status === 'active' ? t('common.deactivate') : t('common.reactivate')}
              </Button>
            ) : null}
            {isAdmin ? (
              <Button variant="danger" icon={Trash2} onClick={() => setDeleteOpen(true)}>
                {t('common.delete')}
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <div className="flex flex-col items-center px-6 pb-5 pt-7 text-center">
            <Avatar name={member.fullName} src={member.photoUrl} size="xl" />
            <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{member.fullName}</h2>
            <p className="mt-0.5 font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
              {member.memberCode}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <StatusBadge status={member.status} />
              <StatusBadge status={member.gender} label={member.gender ? t(`gender.${member.gender}`) : undefined} />
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              {t('members.memberSince')}: {formatDate(member.registeredAt, i18n.language)}
            </p>
          </div>
          <div className="border-t border-slate-100 p-5 dark:border-slate-800">
            <dl className="space-y-3.5 text-sm">
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{t('members.phone')}</dt>
                  <dd className="truncate font-medium text-slate-800 dark:text-slate-100">
                    {member.phone || '—'}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{t('members.email')}</dt>
                  <dd className="truncate font-medium text-slate-800 dark:text-slate-100">
                    {member.email || '—'}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{t('members.dateOfBirth')}</dt>
                  <dd className="font-medium text-slate-800 dark:text-slate-100">
                    {member.dateOfBirth ? formatDate(member.dateOfBirth, i18n.language) : '—'}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{t('members.address')}</dt>
                  <dd className="font-medium text-slate-800 dark:text-slate-100">{member.address || '—'}</dd>
                </div>
              </div>
            </dl>
            {member.notes ? (
              <div className="mt-5 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {t('members.notes')}
                </p>
                <p className="mt-1 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">
                  {member.notes}
                </p>
              </div>
            ) : null}
          </div>
        </Card>

        <div className="space-y-6 xl:col-span-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard
              title={t('status.present')}
              value={attendanceSummary.present}
              icon={CheckCircle2}
              tone="emerald"
              hint={t('members.totalRecords') + `: ${attendanceSummary.totalRecords}`}
            />
            <StatCard
              title={t('status.absent')}
              value={attendanceSummary.absent}
              icon={XCircle}
              tone="rose"
            />
            <StatCard
              title={t('status.excused')}
              value={attendanceSummary.excused}
              icon={CalendarDays}
              tone="amber"
            />
            <StatCard
              title={t('members.attendanceRate')}
              value={formatPercent(attendanceSummary.attendanceRate)}
              icon={BarChart3}
              tone="brand"
            />
          </div>

          <Card>
            <CardHeader
              title={t('members.attendanceSummary')}
              subtitle={`${t('reports.year')} ${year}`}
              actions={
                canViewReports ? (
                  <Button
                    as={Link}
                    to={`/reports/member/${member.id}?year=${year}`}
                    size="sm"
                    variant="outline"
                    icon={BarChart3}
                  >
                    {t('members.viewAnnualReport')}
                  </Button>
                ) : null
              }
            />
            {monthly.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title={t('members.noAttendanceYet')}
                description={t('reports.noSessionsYear', { year })}
                className="py-12"
              />
            ) : (
              <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-3 lg:grid-cols-4">
                {monthly.map((row) => (
                  <div
                    key={row.month}
                    className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {monthName(row.month, i18n.language)}
                      </p>
                      {row.sessionStatus === 'completed' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      ) : null}
                    </div>
                    <div className="mt-2">
                      <StatusBadge status={row.status} className="px-2 py-0.5 text-[10px]" />
                    </div>
                    {row.notes ? (
                      <p className="mt-1.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {row.notes}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
            {recordedMonths.length > 0 ? (
              <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                {t('reports.monthsRecorded')}: {recordedMonths.length} ·{' '}
                {t('reports.attendancePercentage')}: {formatPercent(report.summary.attendancePercentage)}
              </div>
            ) : null}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={toggleStatus}
        loading={actionLoading}
        variant={member.status === 'active' ? 'danger' : 'success'}
        title={member.status === 'active' ? t('members.deactivateTitle') : t('members.reactivateTitle')}
        message={
          member.status === 'active'
            ? t('members.deactivateMessage', { name: member.fullName })
            : t('members.reactivateMessage', { name: member.fullName })
        }
        confirmLabel={
          member.status === 'active' ? t('members.confirmDeactivate') : t('members.confirmReactivate')
        }
      />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        variant="danger"
        title={t('members.deleteTitle')}
        message={t('members.deleteMessage', { name: member.fullName })}
        confirmLabel={t('members.confirmDelete')}
      />
    </div>
  );
}

export default MemberDetails;
