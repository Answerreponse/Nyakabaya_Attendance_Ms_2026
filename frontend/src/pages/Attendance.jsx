import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Lock,
} from 'lucide-react';
import attendanceService from '../services/attendanceService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { getErrorMessage, getValidationErrors } from '../api/client.js';
import { PERMISSIONS, SESSION_STATUSES } from '../utils/constants.js';
import { buildMeetingYearOptions, formatDate, monthName } from '../utils/format.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import { FormField, Input, Select, Textarea } from '../components/ui/FormControls.jsx';
import Modal from '../components/ui/Modal.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

const LIMIT = 9;

function defaultForm(year) {
  const now = new Date();
  return {
    year: String(year),
    month: String(now.getMonth() + 1),
    notes: '',
  };
}

export function Attendance() {
  const { t, i18n } = useTranslation();
  const { hasPermission } = useAuth();
  const { notify } = useToast();
  const { currentYear } = useSettings();
  const navigate = useNavigate();
  const years = useMemo(() => buildMeetingYearOptions(currentYear), [currentYear]);
  const [sessions, setSessions] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1, limit: LIMIT });
  const [page, setPage] = useState(1);
  const [year, setYear] = useState(String(currentYear));
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(() => defaultForm(currentYear));
  const [formErrors, setFormErrors] = useState({});
  const [creating, setCreating] = useState(false);

  const canCreate = hasPermission(PERMISSIONS.attendanceCreate);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await attendanceService.listSessions({
        page,
        limit: LIMIT,
        year: year || undefined,
        status,
      });
      setSessions(result.sessions);
      setMeta(result.meta);
    } catch (err) {
      setError(getErrorMessage(err, t('errors.loadFailed')));
    } finally {
      setLoading(false);
    }
  }, [page, year, status, t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [year, status]);

  useEffect(() => {
    setYear(String(currentYear));
    setForm((current) => ({ ...current, year: String(currentYear) }));
  }, [currentYear]);

  const openCreate = () => {
    setForm(defaultForm(currentYear));
    setFormErrors({});
    setModalOpen(true);
  };

  const handleCreate = async () => {
    const errors = {};
    if (!form.year) errors.year = t('validation.yearRange');
    if (!form.month) errors.month = t('validation.required');
    if (form.notes.length > 255) errors.notes = t('validation.notesTooLong');
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setCreating(true);
    try {
      const session = await attendanceService.createSession({
        year: Number(form.year),
        month: Number(form.month),
        notes: form.notes.trim() || undefined,
      });
      notify.success(t('notifications.sessionCreated'));
      setModalOpen(false);
      navigate(`/attendance/${session.id}`);
    } catch (err) {
      const fieldErrors = getValidationErrors(err);
      if (Object.keys(fieldErrors).length > 0) setFormErrors(fieldErrors);
      notify.error(getErrorMessage(err, t('errors.saveFailed')));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('attendance.title')}
        subtitle={t('attendance.subtitle')}
        icon={CalendarCheck}
        actions={
          canCreate ? (
            <Button icon={CalendarPlus} onClick={openCreate}>
              {t('attendance.createSession')}
            </Button>
          ) : null
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300">
            <CalendarDays className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            {t('attendance.monthlySessions')}
          </div>
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:justify-end">
            <Select
              value={year}
              onChange={(event) => setYear(event.target.value)}
              options={years.map((value) => ({ value: String(value), label: String(value) }))}
              className="sm:w-32"
              aria-label={t('reports.year')}
            />
            <Select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              options={[
                { value: 'all', label: `${t('common.status')}: ${t('common.all')}` },
                ...SESSION_STATUSES.filter((value) => value !== 'not_created').map((value) => ({
                  value,
                  label: t(`status.${value}`),
                })),
              ]}
              className="sm:w-44"
              aria-label={t('common.status')}
            />
          </div>
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : sessions.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title={t('attendance.noSessions')}
            description={t('attendance.noSessionsDescription')}
            action={
              canCreate ? (
                <Button icon={CalendarPlus} onClick={openCreate}>
                  {t('attendance.createSession')}
                </Button>
              ) : null
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
            {sessions.map((session) => {
              const dayLocked = session.isEditableToday === false;
              return (
              <Link
                key={session.id}
                to={`/attendance/${session.id}`}
                className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-500/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                      <span className="text-[10px] font-semibold uppercase leading-none">
                        {i18n.language === 'en' ? monthName(session.month, 'en').slice(0, 3) : monthName(session.month, i18n.language).slice(0, 3)}
                      </span>
                      <span className="text-xs font-bold leading-tight">{session.year}</span>
                    </span>
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-100">
                        {monthName(session.month, i18n.language)} {session.year}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {`${t('attendance.meetingDate')}: ${formatDate(
                          session.meetingDate || session.attendanceDate || session.createdAt,
                          i18n.language
                        )}`}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-brand-600 dark:text-slate-600 dark:group-hover:text-brand-400" />
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <StatusBadge status={session.status} />
                  {session.status === 'completed' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : dayLocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                      <Lock className="h-3 w-3" />
                      {t('attendance.dayLockedShort')}
                    </span>
                  ) : session.status === 'in_progress' ? (
                    <Clock className="h-4 w-4 text-indigo-500" />
                  ) : (
                    <FileText className="h-4 w-4 text-sky-500" />
                  )}
                </div>

                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{t('attendance.completion')}</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {session.stats.completion}%
                    </span>
                  </div>
                  <ProgressBar value={session.stats.completion} />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center dark:border-slate-800">
                  <div>
                    <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {session.stats.present}
                    </p>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      {t('status.present')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-rose-600 dark:text-rose-400">{session.stats.absent}</p>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      {t('status.absent')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
                      {session.stats.excused}
                    </p>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      {t('status.excused')}
                    </p>
                  </div>
                </div>
              </Link>
              );
            })}
          </div>
        )}

        {!loading && !error && sessions.length > 0 ? (
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            onPageChange={setPage}
          />
        ) : null}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('attendance.createTitle')}
        description={t('attendance.createSubtitle')}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={creating}>
              {t('common.cancel')}
            </Button>
            <Button icon={CalendarPlus} onClick={handleCreate} loading={creating}>
              {creating ? t('common.processing') : t('attendance.createSession')}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label={t('attendance.year')} htmlFor="session-year" required error={formErrors.year}>
              <Select
                id="session-year"
                value={form.year}
                onChange={(event) => setForm((current) => ({ ...current, year: event.target.value }))}
                options={years.map((value) => ({ value: String(value), label: String(value) }))}
              />
            </FormField>
            <FormField label={t('attendance.month')} htmlFor="session-month" required error={formErrors.month}>
              <Select
                id="session-month"
                value={form.month}
                onChange={(event) => setForm((current) => ({ ...current, month: event.target.value }))}
                options={Array.from({ length: 12 }, (_, index) => ({
                  value: String(index + 1),
                  label: monthName(index + 1, i18n.language),
                }))}
              />
            </FormField>
          </div>
          <FormField
            label={t('attendance.notes')}
            htmlFor="session-notes"
            hint={t('common.optional')}
            error={formErrors.notes}
          >
            <Textarea
              id="session-notes"
              rows={3}
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              placeholder={t('attendance.notes')}
            />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}

export default Attendance;
