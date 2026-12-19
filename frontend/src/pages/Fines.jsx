import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  History,
  RotateCw,
  RotateCcw,
  Search,
  Wallet,
  XCircle,
} from 'lucide-react';
import attendanceService from '../services/attendanceService.js';
import fineService from '../services/fineService.js';
import memberService from '../services/memberService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { getErrorMessage, getValidationErrors } from '../api/client.js';
import { PERMISSIONS } from '../utils/constants.js';
import { exportFinesPdf, exportFinesWord } from '../utils/export.js';
import {
  buildMeetingYearOptions,
  fineDisplayPeriod,
  formatDate,
  formatDateTime,
  formatFineAmountLabel,
  formatMoney,
  formatNumber,
  isShiftedFine,
  monthName,
  monthNameShort,
} from '../utils/format.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import { FormField, Input, Select } from '../components/ui/FormControls.jsx';
import StatCard from '../components/ui/StatCard.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import Modal from '../components/ui/Modal.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);
const CATEGORY_TONES = {
  paid: 'success',
  closed: 'neutral',
  upcoming: 'info',
  overdue: 'danger',
  payable: 'warning',
};

function sumAmount(items, getAmount) {
  return items.reduce((total, item) => total + Math.round(Number(getAmount(item) || 0) * 100), 0) / 100;
}

function FineAmountBadges({ fines, t, locale, align = 'center' }) {
  if (!fines || fines.length === 0) return <span className="text-slate-400">—</span>;
  return (
    <div className={`flex flex-wrap gap-1 ${align === 'right' ? 'justify-end' : 'justify-center'}`}>
      {fines.map((fine) => (
        <Badge
          key={fine.id}
          tone={fine.status === 'paid' ? 'success' : fine.status === 'unpaid' ? 'danger' : 'neutral'}
          dot
        >
          {formatFineAmountLabel(fine, t, locale)}
        </Badge>
      ))}
    </div>
  );
}

function ShiftedFineBadges({ fines, t }) {
  if (!fines || fines.length === 0) return <span className="text-slate-400">—</span>;
  return (
    <div className="flex flex-wrap justify-center gap-1">
      {fines.map((fine) => (
        <Badge key={`${fine.id}-shifted`} tone="warning" dot>
          {t('fines.shifted')}
        </Badge>
      ))}
    </div>
  );
}

export function Fines() {
  const { t, i18n } = useTranslation();
  const { hasPermission } = useAuth();
  const { notify } = useToast();
  const { currentYear } = useSettings();
  const years = useMemo(() => buildMeetingYearOptions(currentYear), [currentYear]);
  const [fines, setFines] = useState([]);
  const [members, setMembers] = useState([]);
  const [meetingDates, setMeetingDates] = useState({});
  const [search, setSearch] = useState('');
  const [member, setMember] = useState('');
  const [year, setYear] = useState(String(currentYear));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [modal, setModal] = useState(null);
  const [activeMember, setActiveMember] = useState(null);
  const [activeFine, setActiveFine] = useState(null);
  const [historyYear, setHistoryYear] = useState('');
  const [form, setForm] = useState({ amount: '', reason: '' });
  const [formErrors, setFormErrors] = useState({});
  const [actionLoading, setActionLoading] = useState(false);
  const [history, setHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const canConfirm = hasPermission(PERMISSIONS.finesConfirm);
  const canExport = hasPermission(PERMISSIONS.reportsExport);

  useEffect(() => {
    let cancelled = false;
    async function loadMembers() {
      try {
        const result = await memberService.options();
        if (!cancelled) setMembers(result);
      } catch (err) {
        if (!cancelled) notify.error(getErrorMessage(err, t('errors.loadFailed')));
      }
    }
    loadMembers();
    return () => {
      cancelled = true;
    };
  }, [notify, t]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setFines(await fineService.list());
    } catch (err) {
      setError(getErrorMessage(err, t('errors.loadFailed')));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    let cancelled = false;
    async function loadMeetingDates() {
      try {
        const result = await attendanceService.listSessions({
          year: Number(year || currentYear),
          limit: 12,
        });
        if (cancelled) return;
        const dates = {};
        result.sessions.forEach((session) => {
          dates[Number(session.month)] = session.meetingDate || null;
        });
        setMeetingDates(dates);
      } catch (err) {
        if (!cancelled) {
          setMeetingDates({});
          notify.error(getErrorMessage(err, t('errors.loadFailed')));
        }
      }
    }
    loadMeetingDates();
    return () => {
      cancelled = true;
    };
  }, [year, currentYear, notify, t]);

  useEffect(() => {
    setYear(String(currentYear));
  }, [currentYear]);

  const activeMembers = useMemo(
    () => members.filter((entry) => (entry.status ?? 'active') === 'active'),
    [members]
  );

  const memberOptions = useMemo(
    () =>
      activeMembers.map((entry) => ({
        value: String(entry.id),
        label: `${entry.fullName} · ${entry.memberCode}`,
      })),
    [activeMembers]
  );

  const yearOptions = useMemo(() => {
    const options = new Set(years);
    fines.forEach((fine) => {
      const { year: displayYear } = fineDisplayPeriod(fine);
      if (displayYear) options.add(Number(displayYear));
      if (fine.originalYear) options.add(Number(fine.originalYear));
    });
    return [...options].sort((first, second) => second - first);
  }, [fines, years]);

  const visibleFines = useMemo(() => {
    const term = search.trim().toLowerCase();
    return fines.filter((fine) => {
      const { year: displayYear } = fineDisplayPeriod(fine);
      if (member && String(fine.memberId) !== member) return false;
      if (
        year &&
        String(displayYear) !== year &&
        String(fine.originalYear) !== year
      ) {
        return false;
      }
      if (!term) return true;
      return [fine.fullName, fine.memberCode, displayYear, fine.originalYear]
        .some((value) => String(value ?? '').toLowerCase().includes(term));
    });
  }, [fines, member, year, search]);

  const handleExport = (format) => {
    try {
      if (format === 'word') {
        exportFinesWord(visibleFines, { t, locale: i18n.language });
      } else {
        exportFinesPdf(visibleFines, { t, locale: i18n.language });
      }
      notify.success(t('notifications.exportReady'));
    } catch (err) {
      notify.error(getErrorMessage(err, t('reports.exportFailed')));
    }
  };

  const stats = useMemo(() => {
    const unpaid = fines.filter((fine) => fine.status === 'unpaid');
    return {
      membersWithFines: new Set(unpaid.map((fine) => String(fine.memberId))).size,
      total: sumAmount(fines, (fine) => fine.amount),
      paid: sumAmount(
        fines.filter((fine) => fine.status === 'paid'),
        (fine) => fine.amount
      ),
      remaining: sumAmount(unpaid, (fine) => fine.amount),
    };
  }, [fines]);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return activeMembers
      .filter((entry) => !member || String(entry.id) === member)
      .filter((entry) =>
        !term ||
        [entry.fullName, entry.memberCode]
          .some((value) => String(value ?? '').toLowerCase().includes(term))
      )
      .map((entry) => {
        const memberFines = visibleFines.filter(
          (fine) => String(fine.memberId) === String(entry.id)
        );
        const yearFines = memberFines.filter(
          (fine) =>
            !year ||
            Number(fine.originalYear) === Number(year) ||
            Number(fineDisplayPeriod(fine).year) === Number(year)
        );
        const shiftedFines = yearFines.filter(isShiftedFine);
        const monthCells = MONTHS.map((month) => {
          const amountFines = yearFines.filter((fine) => {
            if (Number(fine.originalYear) === Number(year) && Number(fine.originalMonth) === month) {
              return !isShiftedFine(fine);
            }
            const period = fineDisplayPeriod(fine);
            return isShiftedFine(fine) && Number(period.year) === Number(year) && Number(period.month) === month;
          });
          const shifted = yearFines.filter(
            (fine) =>
              isShiftedFine(fine) &&
              Number(fine.originalYear) === Number(year) &&
              Number(fine.originalMonth) === month
          );
          return { amountFines, shifted };
        });
        const displayFines = yearFines.filter((fine) => !isShiftedFine(fine));
        const unpaid = yearFines.filter((fine) => fine.status === 'unpaid');
        const paymentEntries = memberFines
          .map((fine) =>
            fine.payment ||
            (fine.confirmedAt
              ? { confirmedByName: fine.confirmedByName, confirmedAt: fine.confirmedAt }
              : null)
          )
          .filter(Boolean);
        const latestPayment = paymentEntries.reduce((latest, payment) => {
          const time = new Date(payment.confirmedAt || 0).getTime();
          if (!latest || time > latest.time) return { ...payment, time };
          return latest;
        }, null);
        return {
          member: entry,
          unpaid,
          paid: yearFines.filter((fine) => fine.status === 'paid'),
          months: monthCells,
          displayFines,
          shiftedFines,
          latestPayment,
        };
      });
  }, [activeMembers, member, search, visibleFines, year]);

  const memberFines = useMemo(
    () =>
      activeMember
        ? fines.filter((fine) => String(fine.memberId) === String(activeMember.id))
        : [],
    [activeMember, fines]
  );

  const memberYears = useMemo(
    () =>
      [
        ...new Set(
          memberFines.map((fine) => Number(fineDisplayPeriod(fine).year)).filter(Boolean)
        ),
      ].sort((first, second) => second - first),
    [memberFines]
  );

  const historyFines = useMemo(
    () =>
      memberFines.filter(
        (fine) => !historyYear || String(fineDisplayPeriod(fine).year) === historyYear
      ),
    [memberFines, historyYear]
  );

  const confirmTotal = useMemo(
    () =>
      sumAmount(
        fines.filter(
          (fine) =>
            activeMember &&
            String(fine.memberId) === String(activeMember.id) &&
            fine.status === 'unpaid'
        ),
        (fine) => fine.amount
      ),
    [fines, activeMember]
  );

  const hasFilters = Boolean(search || member || year);
  const paymentEntries = history?.payments || [];
  const increaseEntries = history?.increases || [];
  const fineLabel = activeFine
    ? `${activeFine.fullName} · ${activeFine.memberCode}`
    : activeMember
      ? `${activeMember.fullName} · ${activeMember.memberCode}`
      : '';
  const memberLabel = activeMember?.fullName || '';

  const resetFilters = () => {
    setSearch('');
    setMember('');
    setYear(String(currentYear));
  };

  const closeModal = () => {
    setFormErrors({});
    setActiveFine(null);
    setHistory(null);
    setHistoryError('');
    if (activeMember && modal !== 'memberHistory' && modal !== 'confirmAll') {
      setModal('memberHistory');
      return;
    }
    setModal(null);
    setActiveMember(null);
  };

  const openMemberHistory = (entry) => {
    const years = [
      ...new Set(
        fines
          .filter((fine) => String(fine.memberId) === String(entry.id))
          .map((fine) => Number(fineDisplayPeriod(fine).year))
          .filter(Boolean)
      ),
    ].sort((first, second) => second - first);
    setActiveMember(entry);
    setActiveFine(null);
    setHistory(null);
    setHistoryError('');
    setFormErrors({});
    setHistoryYear(String(years[0] || currentYear));
    setModal('memberHistory');
  };

  const openConfirmAll = (entry) => {
    setActiveMember(entry);
    setActiveFine(null);
    setFormErrors({});
    setModal('confirmAll');
  };

  const openFineModal = async (type, fine) => {
    setActiveFine(fine);
    setForm({ amount: String(fine.amount ?? ''), reason: '' });
    setFormErrors({});
    setHistory(null);
    setHistoryError('');
    setModal(type);
    if (type === 'history') {
      setHistoryLoading(true);
      try {
        setHistory(await fineService.history(fine.id));
      } catch (err) {
        setHistoryError(getErrorMessage(err, t('errors.loadFailed')));
      } finally {
        setHistoryLoading(false);
      }
    }
  };

  const applyFieldErrors = (err) => {
    const fieldErrors = getValidationErrors(err);
    if (Object.keys(fieldErrors).length > 0) setFormErrors(fieldErrors);
  };

  const getPaymentAmount = () => {
    const amount = Number(form.amount);
    if (!form.amount || !Number.isFinite(amount) || amount <= 0) {
      setFormErrors({ amount: t('validation.paymentAmountRequired') });
      return null;
    }
    return amount;
  };

  const getCorrectionReason = () => {
    const reason = form.reason.trim();
    if (reason.length < 3) {
      setFormErrors({ reason: t('validation.correctionReasonRequired') });
      return null;
    }
    return reason;
  };

  const handleProcess = async () => {
    setProcessing(true);
    try {
      await fineService.process();
      notify.success(t('notifications.finesProcessed'));
      await load();
    } catch (err) {
      notify.error(getErrorMessage(err, t('errors.saveFailed')));
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = async () => {
    setResetLoading(true);
    try {
      await fineService.reset();
      notify.success(t('notifications.finesReset'));
      setResetOpen(false);
      setSearch('');
      setMember('');
      setYear(String(currentYear));
      await load();
    } catch (err) {
      notify.error(getErrorMessage(err, t('errors.saveFailed')));
    } finally {
      setResetLoading(false);
    }
  };

  const handlePayment = async () => {
    const amount = getPaymentAmount();
    if (amount === null || !activeFine) return;
    setActionLoading(true);
    try {
      await fineService.confirmPayment(activeFine.id, amount);
      notify.success(t('notifications.paymentConfirmed'));
      closeModal();
      await load();
    } catch (err) {
      applyFieldErrors(err);
      notify.error(getErrorMessage(err, t('errors.saveFailed')));
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmAll = async () => {
    if (!activeMember) return;
    setActionLoading(true);
    try {
      await fineService.confirmMemberPayments(activeMember.id);
      notify.success(t('notifications.paymentConfirmed'));
      closeModal();
      await load();
    } catch (err) {
      notify.error(getErrorMessage(err, t('errors.saveFailed')));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCorrection = async (type) => {
    const reason = getCorrectionReason();
    if (reason === null || !activeFine) return;
    setActionLoading(true);
    try {
      const updated =
        type === 'reverse'
          ? await fineService.reverse(activeFine.id, reason)
          : await fineService.reinstate(activeFine.id, reason);
      notify.success(
        type === 'reverse' ? t('notifications.fineReversed') : t('notifications.fineReinstated')
      );
      closeModal();
      setFines((current) => current.map((fine) => (fine.id === updated.id ? updated : fine)));
      await load();
    } catch (err) {
      applyFieldErrors(err);
      notify.error(getErrorMessage(err, t('errors.saveFailed')));
    } finally {
      setActionLoading(false);
    }
  };

  const modalTitle =
    modal === 'memberHistory'
      ? t('fines.historyFor', { name: memberLabel })
      : modal === 'confirmAll'
        ? t('fines.confirmAll')
        : modal === 'payment'
          ? t('fines.paymentTitle')
          : modal === 'reverse'
            ? t('fines.reverseTitle')
            : modal === 'reinstate'
              ? t('fines.reinstateTitle')
              : t('fines.historyTitle');

  const modalDescription =
    modal === 'confirmAll'
      ? t('fines.paymentConfirmSubtitle', {
          name: memberLabel,
          amount: formatMoney(confirmTotal, i18n.language),
        })
      : modal === 'payment'
        ? t('fines.paymentSubtitle', {
            name: fineLabel,
            amount: formatMoney(activeFine?.amount, i18n.language),
          })
        : modal === 'reverse'
          ? t('fines.reverseSubtitle', { name: fineLabel })
          : modal === 'reinstate'
            ? t('fines.reinstateSubtitle', { name: fineLabel })
            : undefined;

  return (
    <div>
      <PageHeader
        title={t('fines.title')}
        subtitle={t('fines.subtitle')}
        icon={Wallet}
        actions={
          <>
            {canExport && visibleFines.length > 0 ? (
              <>
                <Button variant="outline" icon={Download} onClick={() => handleExport('pdf')}>
                  {t('common.exportPdf')}
                </Button>
                <Button variant="outline" icon={FileText} onClick={() => handleExport('word')}>
                  {t('common.exportWord')}
                </Button>
              </>
            ) : null}
            {canConfirm ? (
              <Button icon={RotateCw} onClick={handleProcess} loading={processing}>
                {processing ? t('fines.processing') : t('fines.process')}
              </Button>
            ) : null}
            {canConfirm ? (
              <Button
                variant="danger"
                icon={RotateCcw}
                onClick={() => setResetOpen(true)}
                disabled={resetLoading}
              >
                {t('fines.reset')}
              </Button>
            ) : null}
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          title={t('fines.membersWithFines')}
          value={formatNumber(stats.membersWithFines, i18n.language)}
          icon={Wallet}
          tone="brand"
          loading={loading}
        />
        <StatCard
          title={t('fines.totalFineAmount')}
          value={formatMoney(stats.total, i18n.language)}
          icon={RotateCw}
          tone="sky"
          loading={loading}
        />
        <StatCard
          title={t('fines.paidFines')}
          value={formatMoney(stats.paid, i18n.language)}
          icon={CheckCircle2}
          tone="emerald"
          loading={loading}
        />
        <StatCard
          title={t('fines.remained')}
          value={formatMoney(stats.remaining, i18n.language)}
          icon={XCircle}
          tone="rose"
          loading={loading}
        />
      </div>

      <Card>
        <CardHeader title={t('fines.allMembers')} subtitle={t('fines.listSubtitle')} icon={Wallet} />
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('fines.searchPlaceholder')}
              className="pl-9"
              aria-label={t('fines.searchPlaceholder')}
            />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:ml-auto">
            <Select
              value={member}
              onChange={(event) => setMember(event.target.value)}
              options={[{ value: '', label: t('fines.filterMember') }, ...memberOptions]}
              className="min-w-0 sm:min-w-[180px]"
              aria-label={t('fines.filterMember')}
            />
            <Select
              value={year}
              onChange={(event) => setYear(event.target.value)}
              options={[
                { value: '', label: t('fines.filterYear') },
                ...yearOptions.map((value) => ({ value: String(value), label: String(value) })),
              ]}
              className="min-w-0 sm:min-w-[140px]"
              aria-label={t('fines.filterYear')}
            />
          </div>
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title={t('fines.emptyTitle')}
            description={t('fines.emptyDescription')}
            action={
              hasFilters ? (
                <Button variant="outline" onClick={resetFilters}>
                  {t('common.reset')}
                </Button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base min-w-max">
              <thead>
                <tr>
                  <th>{t('fines.member')}</th>
                  {MONTHS.map((month) => (
                    <th key={month} className="min-w-[92px] text-center">
                      {monthNameShort(month, i18n.language).toUpperCase()}
                      <span className="mt-0.5 block text-[10px] font-normal text-slate-500 dark:text-slate-400">
                        {meetingDates[month]
                          ? formatDate(meetingDates[month], i18n.language)
                          : t('status.no_session')}
                      </span>
                    </th>
                  ))}
                  <th>{t('common.status')}</th>
                  <th>{t('fines.confirmedByName')}</th>
                  <th>{t('fines.confirmedAt')}</th>
                  <th className="text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.member.id}>
                    <td>
                      <p className="font-semibold text-slate-800 dark:text-slate-100">
                        {row.member.fullName}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {row.member.memberCode}
                      </p>
                    </td>
                    {row.months.map((cell, index) => (
                      <td key={MONTHS[index]} className="whitespace-nowrap px-1 text-center">
                        <div className="space-y-1">
                          <FineAmountBadges
                            fines={cell.amountFines}
                            t={t}
                            locale={i18n.language}
                          />
                          <ShiftedFineBadges fines={cell.shifted} t={t} />
                        </div>
                      </td>
                    ))}
                    <td>
                      {row.unpaid.length > 0 ? (
                        <Badge tone="danger" dot>
                          {t('fines.status.unpaid')}
                        </Badge>
                      ) : row.paid.length > 0 ? (
                        <Badge tone="success" dot>
                          {t('fines.status.paid')}
                        </Badge>
                      ) : (
                        <Badge tone="neutral">{t('fines.noFine')}</Badge>
                      )}
                    </td>
                    <td className="text-slate-600 dark:text-slate-300">
                      {row.latestPayment?.confirmedByName || '—'}
                    </td>
                    <td className="whitespace-nowrap text-slate-500 dark:text-slate-400">
                      {row.latestPayment?.confirmedAt
                        ? formatDateTime(row.latestPayment.confirmedAt, i18n.language)
                        : '—'}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        {canConfirm && row.unpaid.length > 0 ? (
                          <Button
                            size="icon"
                            variant="ghost"
                            icon={CheckCircle2}
                            title={t('fines.confirmAll')}
                            onClick={() => openConfirmAll(row.member)}
                          />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={resetOpen}
        onClose={() => {
          if (!resetLoading) setResetOpen(false);
        }}
        title={t('fines.resetTitle')}
        description={t('fines.resetSubtitle')}
        size="md"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setResetOpen(false)}
              disabled={resetLoading}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              icon={RotateCcw}
              onClick={handleReset}
              loading={resetLoading}
            >
              {t('fines.resetConfirm')}
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{t('fines.resetWarning')}</p>
        </div>
      </Modal>

      <Modal
        open={Boolean(modal)}
        onClose={closeModal}
        title={modalTitle}
        description={modalDescription}
        size={modal === 'memberHistory' ? 'xl' : modal === 'history' ? 'lg' : 'md'}
        footer={
          modal === 'memberHistory' ? (
            <Button variant="outline" onClick={closeModal}>
              {t('common.close')}
            </Button>
          ) : modal === 'confirmAll' ? (
            <>
              <Button variant="outline" onClick={closeModal} disabled={actionLoading}>
                {t('common.cancel')}
              </Button>
              <Button
                icon={CheckCircle2}
                onClick={handleConfirmAll}
                loading={actionLoading}
              >
                {t('fines.confirmAll')}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={closeModal} disabled={actionLoading}>
                {t('common.cancel')}
              </Button>
              <Button
                variant={modal === 'reverse' ? 'danger' : modal === 'reinstate' ? 'secondary' : 'primary'}
                icon={modal === 'payment' ? CheckCircle2 : modal === 'reverse' ? XCircle : RotateCw}
                onClick={modal === 'payment' ? handlePayment : () => handleCorrection(modal)}
                loading={actionLoading}
              >
                {modal === 'payment'
                  ? t('fines.confirmPayment')
                  : modal === 'reverse'
                    ? t('fines.reverse')
                    : t('fines.reinstate')}
              </Button>
            </>
          )
        }
      >
        {modal === 'memberHistory' ? (
          <div className="space-y-4">
            <FormField label={t('fines.selectYear')} htmlFor="member-history-year">
              <Select
                id="member-history-year"
                value={historyYear}
                onChange={(event) => setHistoryYear(event.target.value)}
                options={[
                  ...new Set([
                    ...memberYears,
                    ...(historyYear ? [Number(historyYear)] : []),
                  ]),
                ]
                  .sort((first, second) => second - first)
                  .map((value) => ({ value: String(value), label: String(value) }))}
                className="w-full sm:max-w-[180px]"
                aria-label={t('fines.selectYear')}
              />
            </FormField>
            {historyFines.length === 0 ? (
              <EmptyState icon={History} title={t('fines.noFinesForYear')} className="py-10" />
            ) : (
              <div className="overflow-x-auto">
                <table className="table-base min-w-max">
                  <thead>
                    <tr>
                      <th>{t('fines.originalMeeting')}</th>
                      <th className="text-right">{t('fines.amount')}</th>
                      <th>{t('common.status')}</th>
                      <th>{t('fines.category')}</th>
                      <th>{t('fines.confirmedByName')}</th>
                      <th>{t('fines.confirmedAt')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyFines.map((fine) => (
                      <tr key={fine.id}>
                        <td className="whitespace-nowrap text-slate-600 dark:text-slate-300">
                          {monthName(fine.originalMonth, i18n.language)} {fine.originalYear}
                        </td>
                        <td className="whitespace-nowrap text-right font-semibold text-slate-800 dark:text-slate-100">
                          {formatFineAmountLabel(fine, t, i18n.language)}
                        </td>
                        <td>
                          <StatusBadge status={fine.status} label={t(`fines.status.${fine.status}`)} />
                        </td>
                        <td>
                          <Badge tone={CATEGORY_TONES[fine.category] || 'neutral'}>
                            {t(`fines.categories.${fine.category}`)}
                          </Badge>
                        </td>
                        <td className="text-slate-600 dark:text-slate-300">
                          {fine.confirmedByName || fine.payment?.confirmedByName || '—'}
                        </td>
                        <td className="whitespace-nowrap text-slate-500 dark:text-slate-400">
                          {formatDateTime(
                            fine.confirmedAt || fine.payment?.confirmedAt,
                            i18n.language
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : modal === 'confirmAll' ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('fines.fields.amountDue')}
              </p>
              <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                {formatMoney(confirmTotal, i18n.language)}
              </p>
            </div>
          </div>
        ) : modal === 'history' ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60 sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('fines.originalAmount')}
                </p>
                <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-100">
                  {formatMoney(activeFine?.originalAmount, i18n.language)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('fines.currentAmount')}
                </p>
                <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-100">
                  {formatMoney(activeFine?.amount, i18n.language)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t('fines.amount')}</p>
                <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-100">
                  {formatMoney(activeFine?.payment?.amount ?? activeFine?.amount, i18n.language)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('fines.confirmedByName')}
                </p>
                <p className="mt-0.5 text-sm text-slate-700 dark:text-slate-200">
                  {activeFine?.confirmedByName || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('fines.confirmedAt')}
                </p>
                <p className="mt-0.5 text-sm text-slate-700 dark:text-slate-200">
                  {formatDateTime(activeFine?.confirmedAt, i18n.language)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('fines.reversalReason')}
                </p>
                <p className="mt-0.5 text-sm text-slate-700 dark:text-slate-200">
                  {activeFine?.reversalReason || '—'}
                </p>
              </div>
            </div>

            {historyLoading ? (
              <LoadingState />
            ) : historyError ? (
              <ErrorState message={historyError} onRetry={() => openFineModal('history', activeFine)} />
            ) : !history || (paymentEntries.length === 0 && increaseEntries.length === 0) ? (
              <EmptyState icon={History} title={t('fines.noHistory')} className="py-10" />
            ) : (
              <div className="space-y-4">
                <Card>
                  <CardHeader title={t('fines.payments')} icon={CheckCircle2} />
                  {paymentEntries.length > 0 ? (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {paymentEntries.map((payment) => (
                        <div
                          key={payment.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                        >
                          <div>
                            <p className="font-semibold text-slate-800 dark:text-slate-100">
                              {t('fines.paidAmountLabel', {
                                amount: formatNumber(payment.amount, i18n.language),
                              })}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {payment.confirmedByName || t('common.unknown')} ·{' '}
                              {formatDateTime(payment.confirmedAt, i18n.language)}
                            </p>
                          </div>
                          <Badge tone="success">{t('fines.status.paid')}</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="px-5 py-4 text-sm text-slate-500 dark:text-slate-400">—</p>
                  )}
                </Card>
                <Card>
                  <CardHeader title={t('fines.increases')} icon={RotateCw} />
                  {increaseEntries.length > 0 ? (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {increaseEntries.map((increase) => (
                        <div
                          key={increase.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                        >
                          <div>
                            <p className="font-semibold text-slate-800 dark:text-slate-100">
                              {formatMoney(increase.fromAmount, i18n.language)} →{' '}
                              {formatMoney(increase.toAmount, i18n.language)}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {monthName(increase.deadlineMonth, i18n.language)}{' '}
                              {increase.deadlineYear} ·{' '}
                              {formatDateTime(increase.createdAt, i18n.language)}
                            </p>
                          </div>
                          <Badge tone="warning" dot>
                            {t('fines.increased')}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="px-5 py-4 text-sm text-slate-500 dark:text-slate-400">—</p>
                  )}
                </Card>
              </div>
            )}
          </div>
        ) : modal === 'payment' ? (
          <div className="space-y-4">
            <FormField
              label={t('fines.fields.amountDue')}
              htmlFor="fine-payment-amount"
              required
              error={formErrors.amount}
            >
              <Input
                id="fine-payment-amount"
                type="number"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(event) =>
                  setForm((current) => ({ ...current, amount: event.target.value }))
                }
                autoComplete="off"
              />
            </FormField>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('fines.currentAmount')}: {formatMoney(activeFine?.amount, i18n.language)}
            </p>
          </div>
        ) : (
          <FormField
            label={t('fines.reversalReason')}
            htmlFor="fine-reason"
            required
            error={formErrors.reason}
          >
            <Input
              id="fine-reason"
              value={form.reason}
              onChange={(event) =>
                setForm((current) => ({ ...current, reason: event.target.value }))
              }
              autoComplete="off"
            />
          </FormField>
        )}
      </Modal>
    </div>
  );
}

export default Fines;
