import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  Download,
  FileText,
  TrendingUp,
  UserRoundSearch,
  Users,
} from 'lucide-react';
import reportService from '../services/reportService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { getErrorMessage } from '../api/client.js';
import { CHART_COLORS, PERMISSIONS } from '../utils/constants.js';
import {
  buildMeetingYearOptions,
  formatDate,
  formatFineAmountLabel,
  formatMoney,
  formatNumber,
  isShiftedFine,
  monthName,
  monthNameShort,
} from '../utils/format.js';
import { exportAnnualPdf, exportAnnualWord } from '../utils/export.js';
import { classNames } from '../utils/format.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import { Select } from '../components/ui/FormControls.jsx';
import StatCard from '../components/ui/StatCard.jsx';
import ChartCard from '../components/ui/ChartCard.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

const ATTENDANCE_CELL_STYLES = {
  present: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  absent: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  excused: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  not_recorded: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
  no_session: 'text-slate-300 dark:text-slate-600',
};

const ATTENDANCE_CELL_LABELS = {
  present: 'P',
  absent: 'A',
  excused: 'E',
  not_recorded: 'NR',
  no_session: '',
};

export function AnnualReports() {
  const { t, i18n } = useTranslation();
  const { hasPermission } = useAuth();
  const { notify } = useToast();
  const { resolvedTheme } = useTheme();
  const { currentYear } = useSettings();
  const years = useMemo(() => buildMeetingYearOptions(currentYear), [currentYear]);
  const [year, setYear] = useState(String(currentYear));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const canExport = hasPermission(PERMISSIONS.reportsExport);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await reportService.annual(year);
      setReport(result);
    } catch (err) {
      setError(getErrorMessage(err, t('errors.loadFailed')));
    } finally {
      setLoading(false);
    }
  }, [year, t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setYear(String(currentYear));
  }, [currentYear]);

  const chartData = useMemo(() => {
    if (!report) return [];
    return report.monthly.map((row) => ({
      name: monthNameShort(row.month, i18n.language),
      completion: row.completion,
      rate: row.attendanceRate ?? 0,
      present: row.present,
      absent: row.absent,
      excused: row.excused,
    }));
  }, [report, i18n.language]);

  const axisColor = resolvedTheme === 'dark' ? '#94a3b8' : '#64748b';
  const gridColor = resolvedTheme === 'dark' ? '#1e293b' : '#e2e8f0';
  const tooltipStyle = {
    backgroundColor: resolvedTheme === 'dark' ? '#0f172a' : '#ffffff',
    border: `1px solid ${gridColor}`,
    borderRadius: '12px',
    fontSize: '12px',
    color: resolvedTheme === 'dark' ? '#e2e8f0' : '#0f172a',
  };

  const handleExport = (format) => {
    if (!report) return;
    try {
      if (format === 'word') {
        exportAnnualWord(report, { t, locale: i18n.language });
      } else {
        exportAnnualPdf(report, { t, locale: i18n.language });
      }
      notify.success(t('notifications.exportReady'));
    } catch (err) {
      notify.error(getErrorMessage(err, t('reports.exportFailed')));
    }
  };

  return (
    <div>
      <PageHeader
        title={t('reports.title')}
        subtitle={t('reports.subtitle')}
        icon={BarChart3}
        actions={
          <>
            <Select
              value={year}
              onChange={(event) => setYear(event.target.value)}
              options={years.map((value) => ({ value: String(value), label: String(value) }))}
              className="w-28"
              aria-label={t('reports.selectYear')}
            />
            <Button as={Link} to="/reports/member" variant="outline" icon={UserRoundSearch}>
              {t('reports.memberReport')}
            </Button>
            {canExport && report ? (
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

      {loading ? (
        <LoadingState className="py-24" />
      ) : error ? (
        <ErrorState message={error} onRetry={load} className="py-24" />
      ) : !report || Number(report.totals?.sessionsCreated || 0) === 0 ? (
        <Card>
          <EmptyState
            icon={CalendarCheck}
            title={t('reports.noData')}
            description={t('reports.noSessionsYear', { year })}
            action={
              <Button as={Link} to="/attendance" icon={CalendarCheck}>
                {t('attendance.createSession')}
              </Button>
            }
            className="py-20"
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <StatCard title={t('reports.totalMembers')} value={report.members?.length ?? 0} icon={Users} tone="brand" />
            <StatCard
              title={t('reports.sessionsCreated')}
              value={report.totals?.sessionsCreated ?? 0}
              icon={CalendarCheck}
              tone="sky"
            />
            <StatCard
              title={t('reports.completedSessions')}
              value={report.totals?.completedSessions ?? 0}
              icon={CheckCircle2}
              tone="emerald"
            />
          </div>

          <ChartCard
            className="mt-6"
            title={t('reports.monthlyComparison')}
            subtitle={t('reports.annualReportFor', { year: report.year })}
            icon={BarChart3}
            height={300}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: axisColor }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: axisColor }} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
                <Tooltip contentStyle={tooltipStyle} formatter={(value) => `${value}%`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="completion" name={t('reports.completion')} fill={CHART_COLORS.brand} radius={[6, 6, 0, 0]} maxBarSize={24} />
                <Bar dataKey="rate" name={t('reports.attendanceRate')} fill={CHART_COLORS.accent} radius={[6, 6, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            className="mt-6"
            title={t('reports.attendanceTrend')}
            subtitle={t('reports.presentVsAbsent')}
            icon={TrendingUp}
            height={280}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: axisColor }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: axisColor }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="present" name={t('status.present')} stroke={CHART_COLORS.present} strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="absent" name={t('status.absent')} stroke={CHART_COLORS.absent} strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="excused" name={t('status.excused')} stroke={CHART_COLORS.excused} strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <Card className="mt-6 print-area">
            <CardHeader
              title={t('reports.monthlyDetails')}
              subtitle={t('reports.annualReportFor', { year: report.year })}
              actions={
                <Button as={Link} to="/reports/member" size="sm" variant="outline" icon={UserRoundSearch}>
                  {t('reports.viewMemberReport')}
                </Button>
              }
            />
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>{t('reports.month')}</th>
                    <th>{t('reports.sessionStatus')}</th>
                    <th>{t('status.present')}</th>
                    <th>{t('status.absent')}</th>
                    <th>{t('status.excused')}</th>
                    <th>{t('reports.notRecorded')}</th>
                    <th>{t('reports.completion')}</th>
                    <th>{t('reports.attendanceRate')}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.monthly.map((row) => (
                    <tr key={row.month}>
                      <td className="font-medium text-slate-800 dark:text-slate-100">
                        {row.hasSession ? (
                          <Link to={`/attendance/${row.sessionId}`} className="hover:text-brand-700 dark:hover:text-brand-300">
                            {monthName(row.month, i18n.language)}
                          </Link>
                        ) : (
                          monthName(row.month, i18n.language)
                        )}
                      </td>
                      <td>
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="font-semibold text-emerald-600 dark:text-emerald-400">{row.present}</td>
                      <td className="font-semibold text-rose-600 dark:text-rose-400">{row.absent}</td>
                      <td className="font-semibold text-amber-600 dark:text-amber-400">{row.excused}</td>
                      <td className="text-slate-500 dark:text-slate-400">{row.notRecorded}</td>
                      <td className="text-slate-600 dark:text-slate-300">{row.completion}%</td>
                      <td className="text-slate-600 dark:text-slate-300">
                        {row.attendanceRate === null ? '—' : `${row.attendanceRate}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="mt-6 print-area">
            <CardHeader
              title={t('reports.membersAttendance')}
              subtitle={t('reports.membersAttendanceHint', { year: report.year })}
              icon={Users}
            />
            {report.members?.length ? (
              <>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-100 px-5 py-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                  {['present', 'absent', 'excused', 'not_recorded'].map((status) => (
                    <span key={status} className="inline-flex items-center gap-1.5">
                      <span
                        className={classNames(
                          'inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold',
                          ATTENDANCE_CELL_STYLES[status]
                        )}
                      >
                        {ATTENDANCE_CELL_LABELS[status]}
                      </span>
                      {t(`status.${status}`)}
                    </span>
                  ))}
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold text-slate-300 dark:text-slate-600">
                      —
                    </span>
                    {t('status.no_session')}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="table-base min-w-max">
                    <thead>
                      <tr>
                        <th className="sticky left-0 z-20 bg-white dark:bg-slate-900">
                          {t('members.fullName')}
                        </th>
                        {report.monthly.map((column) => (
                          <th key={column.month} className="min-w-[92px] text-center">
                            <div>{monthNameShort(column.month, i18n.language)}</div>
                            <div className="mt-1 text-[10px] font-normal normal-case tracking-normal text-slate-500 dark:text-slate-400">
                              {column.hasSession
                                ? column.sessionDate
                                  ? formatDate(column.sessionDate, i18n.language)
                                  : t('status.not_created')
                                : t('status.no_session')}
                            </div>
                          </th>
                        ))}
                        <th className="text-center">{t('reports.attendanceRate')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.members.map((member) => (
                        <tr key={member.id}>
                          <td className="sticky left-0 z-10 bg-white dark:bg-slate-900">
                            <div className="font-medium text-slate-800 dark:text-slate-100">
                              {member.fullName}
                            </div>
                            <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {member.memberCode}
                            </div>
                          </td>
                          {member.attendance.map((cell) => {
                            const monthFines = (member.fines || []).filter(
                              (fine) =>
                                Number(fine.originalYear) === Number(report.year) &&
                                Number(fine.originalMonth) === Number(cell.month)
                            );
                            const shiftedFine = monthFines.find(isShiftedFine);
                            return (
                              <td key={cell.month} className="text-center">
                                {cell.status === 'no_session' ? (
                                  <span className="text-slate-300 dark:text-slate-600">—</span>
                                ) : (
                                  <div className="flex flex-col items-center gap-0.5">
                                    <span
                                      title={t(`status.${cell.status}`)}
                                      aria-label={t(`status.${cell.status}`)}
                                      className={classNames(
                                        'inline-flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold',
                                        ATTENDANCE_CELL_STYLES[cell.status]
                                      )}
                                    >
                                      {ATTENDANCE_CELL_LABELS[cell.status]}
                                    </span>
                                    {shiftedFine ? (
                                      <span className="text-[10px] font-medium leading-none text-amber-600 dark:text-amber-400">
                                        {t('fines.shifted')}
                                      </span>
                                    ) : null}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                          <td className="text-center font-semibold text-slate-700 dark:text-slate-200">
                            {member.summary.attendanceRate === null
                              ? '—'
                              : `${member.summary.attendanceRate}%`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <EmptyState
                icon={Users}
                title={t('members.emptyTitle')}
                description={t('members.emptyDescription')}
                className="py-16"
              />
            )}
          </Card>
        </>
      )}
    </div>
  );
}

export default AnnualReports;
