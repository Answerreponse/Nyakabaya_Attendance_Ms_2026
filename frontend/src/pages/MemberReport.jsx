import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Download,
  FileText,
  UserRoundSearch,
  XCircle,
} from 'lucide-react';
import reportService from '../services/reportService.js';
import memberService from '../services/memberService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { getErrorMessage } from '../api/client.js';
import { PERMISSIONS } from '../utils/constants.js';
import {
  buildMeetingYearOptions,
  formatDate,
  formatFineAmountLabel,
  formatPercent,
  isShiftedFine,
  monthName,
} from '../utils/format.js';
import { exportMemberPdf, exportMemberWord } from '../utils/export.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import { FormField, Select } from '../components/ui/FormControls.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import Badge from '../components/ui/Badge.jsx';
import StatCard from '../components/ui/StatCard.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';

export function MemberReport() {
  const { memberId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, i18n } = useTranslation();
  const { hasPermission } = useAuth();
  const { notify } = useToast();
  const { currentYear } = useSettings();
  const years = useMemo(() => buildMeetingYearOptions(currentYear), [currentYear]);
  const navigate = useNavigate();
  const year = searchParams.get('year') || String(currentYear);

  const [members, setMembers] = useState([]);
  const [selectedMember, setSelectedMember] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(Boolean(memberId));
  const [optionsLoading, setOptionsLoading] = useState(!memberId);
  const [error, setError] = useState('');

  const canExport = hasPermission(PERMISSIONS.reportsExport);

  useEffect(() => {
    if (memberId) return undefined;
    let cancelled = false;
    async function loadOptions() {
      setOptionsLoading(true);
      try {
        const result = await memberService.options();
        if (!cancelled) setMembers(result);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, t('errors.loadFailed')));
      } finally {
        if (!cancelled) setOptionsLoading(false);
      }
    }
    loadOptions();
    return () => {
      cancelled = true;
    };
  }, [memberId, t]);

  const load = useCallback(async () => {
    if (!memberId) return;
    setLoading(true);
    setError('');
    try {
      const result = await reportService.member(memberId, year);
      setReport(result);
    } catch (err) {
      setError(getErrorMessage(err, t('errors.loadFailed')));
    } finally {
      setLoading(false);
    }
  }, [memberId, year, t]);

  useEffect(() => {
    load();
  }, [load]);

  const memberOptions = useMemo(
    () =>
      members.map((member) => ({
        value: String(member.id),
        label: `${member.fullName} · ${member.memberCode}`,
      })),
    [members]
  );

  const handleGenerate = () => {
    if (!selectedMember) return;
    navigate(`/reports/member/${selectedMember}?year=${year}`);
  };

  const handleExport = (format) => {
    if (!report) return;
    try {
      if (format === 'word') {
        exportMemberWord(report, { t, locale: i18n.language });
      } else {
        exportMemberPdf(report, { t, locale: i18n.language });
      }
      notify.success(t('notifications.exportReady'));
    } catch (err) {
      notify.error(getErrorMessage(err, t('reports.exportFailed')));
    }
  };

  if (!memberId) {
    return (
      <div>
        <PageHeader
          title={t('reports.memberReportTitle')}
          subtitle={t('reports.selectMemberHint')}
          backTo="/reports"
          backLabel={t('reports.backToReports')}
          icon={UserRoundSearch}
        />
        <Card className="mx-auto max-w-xl">
          <CardHeader title={t('reports.memberReport')} subtitle={t('reports.selectMemberHint')} />
          <div className="space-y-4 p-5">
            {optionsLoading ? (
              <LoadingState className="py-8" />
            ) : (
              <>
                <FormField label={t('reports.selectMember')} htmlFor="member-select">
                  <Select
                    id="member-select"
                    value={selectedMember}
                    onChange={(event) => setSelectedMember(event.target.value)}
                    options={[
                      { value: '', label: t('reports.memberSelectPlaceholder') },
                      ...memberOptions,
                    ]}
                  />
                </FormField>
                <FormField label={t('reports.selectYear')} htmlFor="member-year">
                  <Select
                    id="member-year"
                    value={year}
                    onChange={(event) => setSearchParams({ year: event.target.value })}
                    options={years.map((value) => ({ value: String(value), label: String(value) }))}
                  />
                </FormField>
                {error ? (
                  <p className="text-sm font-medium text-rose-600 dark:text-rose-400">{error}</p>
                ) : null}
                <Button onClick={handleGenerate} disabled={!selectedMember} icon={BarChart3} className="w-full">
                  {t('reports.generateReport')}
                </Button>
              </>
            )}
          </div>
        </Card>
      </div>
    );
  }

  if (loading) return <LoadingState className="py-24" />;
  if (error || !report) {
    return (
      <ErrorState
        title={t('reports.noData')}
        message={error}
        onRetry={() => navigate('/reports/member')}
        className="py-24"
      />
    );
  }

  const { member, summary, months } = report;

  return (
    <div>
      <PageHeader
        title={member.fullName}
        subtitle={t('reports.memberReportFor', { name: member.memberCode, year: report.year })}
        backTo="/reports"
        backLabel={t('reports.backToReports')}
        icon={UserRoundSearch}
        actions={
          <>
            <Select
              value={year}
              onChange={(event) => setSearchParams({ year: event.target.value })}
              options={years.map((value) => ({ value: String(value), label: String(value) }))}
              className="w-28"
              aria-label={t('reports.selectYear')}
            />
            {canExport ? (
              <>
                <Button variant="outline" icon={FileText} onClick={() => handleExport('word')}>
                  {t('common.exportWord')}
                </Button>
                <Button icon={Download} onClick={() => handleExport('pdf')}>
                  {t('common.exportPdf')}
                </Button>
              </>
            ) : null}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card>
          <div className="flex flex-col items-center px-6 pb-5 pt-7 text-center">
            <Avatar name={member.fullName} src={member.photoUrl} size="lg" />
            <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">{member.fullName}</h2>
            <p className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
              {member.memberCode}
            </p>
            <div className="mt-3">
              <StatusBadge status={member.status} />
            </div>
          </div>
          <dl className="space-y-2.5 border-t border-slate-100 px-5 py-4 text-sm dark:border-slate-800">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{t('members.gender')}</dt>
              <dd className="font-medium text-slate-800 dark:text-slate-100">{t(`gender.${member.gender}`)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{t('members.phone')}</dt>
              <dd className="font-medium text-slate-800 dark:text-slate-100">{member.phone || '—'}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{t('members.email')}</dt>
              <dd className="truncate font-medium text-slate-800 dark:text-slate-100">{member.email || '—'}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{t('members.memberSince')}</dt>
              <dd className="font-medium text-slate-800 dark:text-slate-100">
                {formatDate(member.registeredAt, i18n.language)}
              </dd>
            </div>
          </dl>
          <div className="border-t border-slate-100 p-4 dark:border-slate-800">
            <Button as={Link} to={`/members/${member.id}`} variant="outline" className="w-full">
              {t('members.memberProfile')}
            </Button>
          </div>
        </Card>

        <div className="space-y-6 xl:col-span-2">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard title={t('status.present')} value={summary.present} icon={CheckCircle2} tone="emerald" />
            <StatCard title={t('status.absent')} value={summary.absent} icon={XCircle} tone="rose" />
            <StatCard title={t('status.excused')} value={summary.excused} icon={CalendarDays} tone="amber" />
            <StatCard
              title={t('reports.attendancePercentage')}
              value={formatPercent(summary.attendancePercentage)}
              icon={BarChart3}
              tone="brand"
            />
          </div>

          <Card className="print-area">
            <CardHeader
              title={t('reports.monthlyDetails')}
              subtitle={`${t('reports.monthsRecorded')}: ${summary.monthsRecorded} / ${summary.sessionsAvailable}`}
            />
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>{t('reports.month')}</th>
                    <th>{t('reports.status')}</th>
                    <th>{t('fines.amount')}</th>
                    <th>{t('reports.sessionStatus')}</th>
                    <th>{t('reports.notes')}</th>
                    <th>{t('common.recordedAt')}</th>
                  </tr>
                </thead>
                <tbody>
                  {months.map((row) => {
                    const monthFines = (report?.fines || []).filter(
                      (fine) =>
                        Number(fine.originalYear) === Number(year) &&
                        Number(fine.originalMonth) === Number(row.month)
                    );
                    const shiftedFine = monthFines.find(isShiftedFine);
                    const activeFine = monthFines.find((fine) => !isShiftedFine(fine));
                    return (
                      <tr key={row.month}>
                        <td className="font-medium text-slate-800 dark:text-slate-100">
                          {monthName(row.month, i18n.language)}
                        </td>
                        <td>
                          <StatusBadge status={row.status} />
                        </td>
                        <td>
                          {shiftedFine ? (
                            <Badge tone="warning" dot>{t('fines.shifted')}</Badge>
                          ) : activeFine ? (
                            <Badge
                              tone={activeFine.status === 'paid' ? 'success' : 'danger'}
                              dot
                            >
                              {formatFineAmountLabel(activeFine, t, i18n.language)}
                            </Badge>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td>
                          {row.sessionId ? (
                            <Link
                              to={`/attendance/${row.sessionId}`}
                              className="text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
                            >
                              {t(`status.${row.sessionStatus}`)}
                            </Link>
                          ) : (
                            <span className="text-xs text-slate-400">{t('status.not_created')}</span>
                          )}
                        </td>
                        <td className="max-w-xs truncate text-slate-500 dark:text-slate-400">
                          {row.notes || '—'}
                        </td>
                        <td className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                          {row.recordedAt ? formatDate(row.recordedAt, i18n.language) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

        </div>
      </div>
    </div>
  );
}

export default MemberReport;
