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
  Activity,
  BarChart3,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  TrendingUp,
  UserPlus,
  UserX,
  Users,
  XCircle,
} from 'lucide-react';
import dashboardService from '../services/dashboardService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { getErrorMessage } from '../api/client.js';
import { CHART_COLORS, PERMISSIONS } from '../utils/constants.js';
import { buildMeetingYearOptions, classNames, formatPercent, monthName, monthNameShort } from '../utils/format.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import StatCard from '../components/ui/StatCard.jsx';
import Button from '../components/ui/Button.jsx';
import { Select } from '../components/ui/FormControls.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import ChartCard from '../components/ui/ChartCard.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';

const CALENDAR_CLASSES = {
  completed: 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10',
  in_progress: 'border-indigo-200 bg-indigo-50/70 dark:border-indigo-500/30 dark:bg-indigo-500/10',
  draft: 'border-sky-200 bg-sky-50/70 dark:border-sky-500/30 dark:bg-sky-500/10',
  not_created: 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
};

export function Dashboard() {
  const { t, i18n } = useTranslation();
  const { user, hasPermission } = useAuth();
  const { resolvedTheme } = useTheme();
  const { currentYear } = useSettings();
  const years = useMemo(() => buildMeetingYearOptions(currentYear), [currentYear]);
  const [data, setData] = useState(null);
  const [year, setYear] = useState(String(currentYear));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await dashboardService.get(year);
      setData(result);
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
    if (!data) return [];
    return data.calendar.map((row) => ({
      name: monthNameShort(row.month, i18n.language),
      month: row.month,
      completion: row.completion,
      rate: row.attendanceRate ?? 0,
      present: row.present,
      absent: row.absent,
      excused: row.excused,
    }));
  }, [data, i18n.language]);

  const axisColor = resolvedTheme === 'dark' ? '#94a3b8' : '#64748b';
  const gridColor = resolvedTheme === 'dark' ? '#1e293b' : '#e2e8f0';
  const tooltipStyle = {
    backgroundColor: resolvedTheme === 'dark' ? '#0f172a' : '#ffffff',
    border: `1px solid ${gridColor}`,
    borderRadius: '12px',
    fontSize: '12px',
    color: resolvedTheme === 'dark' ? '#e2e8f0' : '#0f172a',
  };

  if (loading && !data) {
    return <LoadingState className="py-24" />;
  }

  if (error && !data) {
    return <ErrorState message={error} onRetry={load} className="py-24" />;
  }

  const stats = data.statistics;

  return (
    <div>
      <PageHeader
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle')}
        icon={LayoutDashboard}
        actions={
          <>
            <Select
              value={year}
              onChange={(event) => setYear(event.target.value)}
              options={years.map((value) => ({ value: String(value), label: String(value) }))}
              className="w-28"
              aria-label={t('dashboard.selectYear')}
            />
            {hasPermission(PERMISSIONS.membersCreate) ? (
              <Button as={Link} to="/members/new" variant="outline" icon={UserPlus}>
                {t('dashboard.registerMember')}
              </Button>
            ) : null}
            {hasPermission(PERMISSIONS.attendanceRecord) ? (
              <Button as={Link} to="/attendance" icon={CalendarCheck}>
                {t('dashboard.recordAttendance')}
              </Button>
            ) : null}
          </>
        }
      />

      <div className="mb-6 rounded-2xl bg-gradient-to-r from-brand-800 to-brand-600 px-5 py-4 text-white shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-brand-50">
              {t('dashboard.welcomeUser', { name: user?.fullName?.split(' ')[0] || user?.username })}
            </p>
            <p className="mt-0.5 text-xs text-brand-100/80">
              {t('dashboard.overviewSubtitle', { year: data.currentYear })}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium">
            <CalendarDays className="h-4 w-4 text-accent-300" />
            {t('dashboard.selectedMonth')}: {monthName(data.currentMonth, i18n.language)} {data.currentYear}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title={t('dashboard.totalMembers')}
          value={stats.totalMembers}
          icon={Users}
          tone="brand"
        />
        <StatCard
          title={t('dashboard.activeMembers')}
          value={stats.activeMembers}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title={t('dashboard.inactiveMembers')}
          value={stats.inactiveMembers}
          icon={UserX}
          tone="rose"
        />
        <StatCard
          title={t('dashboard.completedSessions')}
          value={`${stats.completedSessions}/${stats.sessionsCreated}`}
          icon={CalendarCheck}
          tone="indigo"
        />
        <StatCard
          title={t('dashboard.latestAttendance')}
          value={formatPercent(stats.latestAttendanceRate)}
          icon={TrendingUp}
          tone="sky"
          hint={stats.latestSessionLabel || t('dashboard.noSessions')}
        />
      </div>

      <div className="mt-6">
        <ChartCard
          title={t('dashboard.monthlyAttendance')}
          subtitle={t('dashboard.overviewSubtitle', { year: data.currentYear })}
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
              <Bar dataKey="completion" name={t('common.completion')} fill={CHART_COLORS.brand} radius={[6, 6, 0, 0]} maxBarSize={26} />
              <Bar dataKey="rate" name={t('dashboard.attendanceRate')} fill={CHART_COLORS.accent} radius={[6, 6, 0, 0]} maxBarSize={26} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title={t('dashboard.trend')}
          subtitle={t('dashboard.presentVsAbsent')}
          icon={Activity}
          height={260}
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

        <Card>
          <CardHeader title={t('dashboard.quickActions')} subtitle={t('dashboard.quickActionHint')} />
          <div className="grid grid-cols-2 gap-3 p-4">
            {[
              { to: '/members/new', label: t('dashboard.registerMember'), icon: UserPlus, permission: PERMISSIONS.membersCreate },
              { to: '/attendance', label: t('dashboard.recordAttendance'), icon: CalendarCheck, permission: PERMISSIONS.attendanceView },
              { to: '/members', label: t('dashboard.viewMembers'), icon: Users, permission: PERMISSIONS.membersView },
              { to: '/reports', label: t('dashboard.viewReports'), icon: BarChart3, permission: PERMISSIONS.reportsView },
            ]
              .filter((action) => !action.permission || hasPermission(action.permission))
              .map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.to + action.label}
                    to={action.to}
                    className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3.5 text-sm font-medium text-slate-700 transition hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-brand-500/40 dark:hover:bg-brand-500/10"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="leading-snug">{action.label}</span>
                  </Link>
                );
              })}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader
          title={t('dashboard.calendar')}
          subtitle={t('dashboard.yearTotals', { year: data.currentYear })}
          actions={
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              {['completed', 'in_progress', 'draft', 'not_created'].map((status) => (
                <span key={status} className="inline-flex items-center gap-1.5">
                  <span className={classNames('h-2.5 w-2.5 rounded-full', {
                    'bg-emerald-500': status === 'completed',
                    'bg-indigo-500': status === 'in_progress',
                    'bg-sky-500': status === 'draft',
                    'bg-slate-300 dark:bg-slate-600': status === 'not_created',
                  })} />
                  {t(`status.${status}`)}
                </span>
              ))}
            </div>
          }
        />
        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {data.calendar.map((month) => (
            <Link
              key={month.month}
              to={month.sessionId ? `/attendance/${month.sessionId}` : '/attendance'}
              className={classNames(
                'rounded-xl border p-3 transition hover:-translate-y-0.5 hover:shadow-soft',
                CALENDAR_CLASSES[month.status] || CALENDAR_CLASSES.not_created
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {monthNameShort(month.month, i18n.language)}
                </span>
                {month.status === 'completed' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : month.status === 'in_progress' ? (
                  <Clock className="h-4 w-4 text-indigo-500" />
                ) : month.status === 'draft' ? (
                  <CalendarDays className="h-4 w-4 text-sky-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-slate-300 dark:text-slate-600" />
                )}
              </div>
              <p className="mt-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {month.hasSession
                  ? t('dashboard.sessionProgress', { recorded: month.recorded, total: month.totalEligible })
                  : t('status.not_created')}
              </p>
              {month.hasSession ? (
                <ProgressBar value={month.completion} className="mt-2" />
              ) : null}
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default Dashboard;
