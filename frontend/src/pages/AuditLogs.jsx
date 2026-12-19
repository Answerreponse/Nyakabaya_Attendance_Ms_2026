import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, Filter, ScrollText, ShieldCheck } from 'lucide-react';
import auditService from '../services/auditService.js';
import { getErrorMessage } from '../api/client.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { formatDateTime } from '../utils/format.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import SearchInput from '../components/ui/SearchInput.jsx';
import { Input, Select } from '../components/ui/FormControls.jsx';
import Modal from '../components/ui/Modal.jsx';
import Badge from '../components/ui/Badge.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

const LIMIT = 15;

const ENTITY_TYPES = ['member', 'attendance_session', 'attendance_record', 'user', 'system_settings'];

function parseDetails(details) {
  if (!details) return null;
  if (typeof details === 'object') return details;
  try {
    return JSON.parse(details);
  } catch {
    return details;
  }
}

function actionTone(action = '') {
  if (action.includes('create') || action.includes('register')) return 'success';
  if (action.includes('update') || action.includes('save') || action.includes('finalize')) return 'info';
  if (action.includes('deactivate') || action.includes('reopen')) return 'warning';
  if (action.includes('login') || action.includes('logout')) return 'brand';
  return 'neutral';
}

export function AuditLogs() {
  const { t, i18n } = useTranslation();
  const [logs, setLogs] = useState([]);
  const [actions, setActions] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1, limit: LIMIT });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);
  const debouncedSearch = useDebounce(search);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await auditService.list({
        page,
        limit: LIMIT,
        search: debouncedSearch || undefined,
        action: action || undefined,
        entityType: entityType || undefined,
        from: from || undefined,
        to: to ? `${to} 23:59:59` : undefined,
      });
      setLogs(result.logs);
      setActions(result.actions || []);
      setMeta(result.meta);
    } catch (err) {
      setError(getErrorMessage(err, t('errors.loadFailed')));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, action, entityType, from, to, t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, action, entityType, from, to]);

  const hasFilters = Boolean(debouncedSearch || action || entityType || from || to);

  const clearFilters = () => {
    setSearch('');
    setAction('');
    setEntityType('');
    setFrom('');
    setTo('');
  };

  const details = useMemo(() => parseDetails(selectedLog?.details), [selectedLog]);

  return (
    <div>
      <PageHeader
        title={t('audit.title')}
        subtitle={t('audit.subtitle')}
        icon={ScrollText}
        actions={
          <Badge tone="brand">
            {t('audit.totalEvents', { count: meta.total })}
          </Badge>
        }
      />

      <Card>
        <div className="space-y-3 border-b border-slate-100 p-4 dark:border-slate-800">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={t('audit.searchPlaceholder')}
              className="w-full lg:max-w-sm"
            />
            <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <Select
                value={action}
                onChange={(event) => setAction(event.target.value)}
                aria-label={t('audit.filterAction')}
                options={[
                  { value: '', label: `${t('audit.filterAction')}: ${t('common.all')}` },
                  ...actions.map((value) => ({ value, label: value })),
                ]}
              />
              <Select
                value={entityType}
                onChange={(event) => setEntityType(event.target.value)}
                aria-label={t('audit.filterEntity')}
                options={[
                  { value: '', label: `${t('audit.filterEntity')}: ${t('common.all')}` },
                  ...ENTITY_TYPES.map((value) => ({ value, label: value })),
                ]}
              />
              <Input
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                aria-label={t('audit.from')}
                title={t('audit.from')}
              />
              <Input
                type="date"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                aria-label={t('audit.to')}
                title={t('audit.to')}
              />
            </div>
          </div>
          {hasFilters ? (
            <div className="flex justify-end">
              <Button size="sm" variant="ghost" icon={Filter} onClick={clearFilters}>
                {t('audit.clearFilters')}
              </Button>
            </div>
          ) : null}
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title={t('audit.noLogs')}
            description={t('audit.noLogsDescription')}
            action={
              hasFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  {t('audit.clearFilters')}
                </Button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{t('audit.timestamp')}</th>
                  <th>{t('audit.user')}</th>
                  <th>{t('audit.action')}</th>
                  <th>{t('audit.entityType')}</th>
                  <th className="hidden lg:table-cell">{t('audit.entityId')}</th>
                  <th className="hidden xl:table-cell">{t('audit.ipAddress')}</th>
                  <th className="text-right">{t('common.details')}</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                      {formatDateTime(log.createdAt, i18n.language)}
                    </td>
                    <td className="font-medium text-slate-800 dark:text-slate-100">
                      {log.userName || t('audit.system')}
                    </td>
                    <td>
                      <Badge tone={actionTone(log.action)}>{log.action}</Badge>
                    </td>
                    <td className="text-slate-600 dark:text-slate-300">{log.entityType}</td>
                    <td className="hidden lg:table-cell font-mono text-xs text-slate-500 dark:text-slate-400">
                      {log.entityId || '—'}
                    </td>
                    <td className="hidden xl:table-cell font-mono text-xs text-slate-500 dark:text-slate-400">
                      {log.ipAddress || '—'}
                    </td>
                    <td>
                      <div className="flex justify-end">
                        <Button
                          size="icon"
                          variant="ghost"
                          icon={Eye}
                          title={t('audit.viewDetails')}
                          onClick={() => setSelectedLog(log)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && logs.length > 0 ? (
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
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={t('audit.detailsTitle')}
        size="lg"
      >
        {selectedLog ? (
          <div className="space-y-4">
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">{t('audit.action')}</dt>
                <dd className="mt-1 font-semibold text-slate-800 dark:text-slate-100">{selectedLog.action}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">{t('audit.user')}</dt>
                <dd className="mt-1 font-semibold text-slate-800 dark:text-slate-100">
                  {selectedLog.userName || t('audit.system')}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">{t('audit.entityType')}</dt>
                <dd className="mt-1 text-slate-700 dark:text-slate-200">{selectedLog.entityType}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">{t('audit.entityId')}</dt>
                <dd className="mt-1 font-mono text-slate-700 dark:text-slate-200">{selectedLog.entityId || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">{t('audit.timestamp')}</dt>
                <dd className="mt-1 text-slate-700 dark:text-slate-200">
                  {formatDateTime(selectedLog.createdAt, i18n.language)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">{t('audit.ipAddress')}</dt>
                <dd className="mt-1 font-mono text-slate-700 dark:text-slate-200">
                  {selectedLog.ipAddress || '—'}
                </dd>
              </div>
            </dl>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('audit.details')}
              </p>
              <pre className="max-h-80 overflow-auto rounded-xl bg-slate-950 p-4 text-xs leading-relaxed text-slate-200">
                {details ? JSON.stringify(details, null, 2) : '—'}
              </pre>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export default AuditLogs;
