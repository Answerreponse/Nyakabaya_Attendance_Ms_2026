import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Download, Eye, FileText, Pencil, UserCheck, UserPlus, Users, UserX } from 'lucide-react';
import memberService from '../services/memberService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage } from '../api/client.js';
import { GENDERS, MEMBER_STATUSES, PERMISSIONS } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';
import { exportMembersPdf, exportMembersWord } from '../utils/export.js';
import { useDebounce } from '../hooks/useDebounce.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import SearchInput from '../components/ui/SearchInput.jsx';
import { Select } from '../components/ui/FormControls.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';

const LIMIT = 10;

const SORT_OPTIONS = [
  { value: 'newest', labelKey: 'common.newest' },
  { value: 'oldest', labelKey: 'common.oldest' },
  { value: 'nameAZ', labelKey: 'common.nameAZ' },
  { value: 'nameZA', labelKey: 'common.nameZA' },
];

function getSortParams(sort) {
  if (sort === 'oldest') return { sortBy: 'created_at', sortOrder: 'asc' };
  if (sort === 'nameAZ') return { sortBy: 'first_name', sortOrder: 'asc' };
  if (sort === 'nameZA') return { sortBy: 'first_name', sortOrder: 'desc' };
  return { sortBy: 'created_at', sortOrder: 'desc' };
}

export function Members() {
  const { t, i18n } = useTranslation();
  const { hasPermission } = useAuth();
  const { notify } = useToast();
  const [members, setMembers] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1, limit: LIMIT });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [gender, setGender] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmMember, setConfirmMember] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const debouncedSearch = useDebounce(search);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await memberService.list({
        page,
        limit: LIMIT,
        search: debouncedSearch || undefined,
        status,
        gender: gender || undefined,
        ...getSortParams(sort),
      });
      setMembers(result.members);
      setMeta(result.meta);
    } catch (err) {
      setError(getErrorMessage(err, t('errors.loadFailed')));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, gender, sort, t]);

  const loadAllForExport = useCallback(async () => {
    const params = {
      limit: 100,
      page: 1,
      search: debouncedSearch || undefined,
      status,
      gender: gender || undefined,
      ...getSortParams(sort),
    };
    const first = await memberService.list(params);
    const all = [...first.members];
    for (let nextPage = 2; nextPage <= first.meta.totalPages; nextPage += 1) {
      const next = await memberService.list({ ...params, page: nextPage });
      all.push(...next.members);
    }
    return all;
  }, [debouncedSearch, status, gender, sort]);

  const handleExport = async (format) => {
    setExporting(true);
    try {
      const allMembers = await loadAllForExport();
      if (format === 'word') {
        exportMembersWord(allMembers, { t, locale: i18n.language });
      } else {
        exportMembersPdf(allMembers, { t, locale: i18n.language });
      }
      notify.success(t('notifications.exportReady'));
    } catch (err) {
      notify.error(getErrorMessage(err, t('reports.exportFailed')));
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, gender, sort]);

  const hasFilters = Boolean(debouncedSearch || status !== 'all' || gender);
  const canCreate = hasPermission(PERMISSIONS.membersCreate);
  const canUpdate = hasPermission(PERMISSIONS.membersUpdate);
  const canExport = hasPermission(PERMISSIONS.reportsExport);

  const toggleStatus = async () => {
    if (!confirmMember) return;
    setActionLoading(true);
    try {
      const nextStatus = confirmMember.status === 'active' ? 'inactive' : 'active';
      await memberService.updateStatus(confirmMember.id, nextStatus);
      notify.success(
        nextStatus === 'active' ? t('members.reactivated') : t('members.deactivated')
      );
      setConfirmMember(null);
      await load();
    } catch (err) {
      notify.error(getErrorMessage(err, t('errors.saveFailed')));
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('members.title')}
        subtitle={t('members.subtitle')}
        icon={Users}
        actions={
          <>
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
            {canCreate ? (
              <Button as={Link} to="/members/new" icon={UserPlus}>
                {t('members.register')}
              </Button>
            ) : null}
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t('members.searchPlaceholder')}
            className="w-full lg:max-w-md"
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:ml-auto lg:w-auto">
            <Select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              aria-label={t('members.filterStatus')}
              options={[
                { value: 'all', label: `${t('members.filterStatus')}: ${t('common.all')}` },
                ...MEMBER_STATUSES.map((value) => ({ value, label: t(`status.${value}`) })),
              ]}
              className="min-w-0 sm:min-w-[130px]"
            />
            <Select
              value={gender}
              onChange={(event) => setGender(event.target.value)}
              aria-label={t('members.filterGender')}
              options={[
                { value: '', label: `${t('members.filterGender')}: ${t('common.all')}` },
                ...GENDERS.map((value) => ({ value, label: t(`gender.${value}`) })),
              ]}
              className="min-w-0 sm:min-w-[130px]"
            />
            <Select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              aria-label={t('common.sortBy')}
              options={SORT_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
              className="min-w-0 sm:min-w-[140px]"
            />
          </div>
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : members.length === 0 ? (
          <EmptyState
            icon={Users}
            title={hasFilters ? t('members.noResultsTitle') : t('members.emptyTitle')}
            description={hasFilters ? t('members.noResultsDescription') : t('members.emptyDescription')}
            action={
              hasFilters ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setStatus('all');
                    setGender('');
                    setSort('newest');
                  }}
                >
                  {t('common.reset')}
                </Button>
              ) : canCreate ? (
                <Button as={Link} to="/members/new" icon={UserPlus}>
                  {t('members.register')}
                </Button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{t('common.memberCode')}</th>
                  <th>{t('common.name')}</th>
                  <th className="hidden md:table-cell">{t('common.gender')}</th>
                  <th className="hidden lg:table-cell">{t('common.phone')}</th>
                  <th>{t('common.status')}</th>
                  <th className="hidden xl:table-cell">{t('members.registeredAt')}</th>
                  <th className="text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.id}>
                    <td className="whitespace-nowrap font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {member.memberCode}
                    </td>
                    <td>
                      <Link to={`/members/${member.id}`} className="flex items-center gap-3">
                        <Avatar
                          name={`${member.firstName} ${member.lastName}`.trim()}
                          src={member.photoUrl}
                          size="sm"
                        />
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-slate-800 hover:text-brand-700 dark:text-slate-100 dark:hover:text-brand-300">
                            {`${member.firstName} ${member.lastName}`.trim()}
                          </span>
                          <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                            {member.email || member.phone || t('common.notAvailable')}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="hidden md:table-cell">
                      <span className="text-slate-600 dark:text-slate-300">{t(`gender.${member.gender}`)}</span>
                    </td>
                    <td className="hidden lg:table-cell text-slate-600 dark:text-slate-300">
                      {member.phone || '—'}
                    </td>
                    <td>
                      <StatusBadge status={member.status} />
                    </td>
                    <td className="hidden xl:table-cell text-slate-500 dark:text-slate-400">
                      {formatDate(member.registeredAt, i18n.language)}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          as={Link}
                          to={`/members/${member.id}`}
                          size="icon"
                          variant="ghost"
                          icon={Eye}
                          title={t('common.view')}
                        />
                        {canUpdate ? (
                          <Button
                            as={Link}
                            to={`/members/${member.id}/edit`}
                            size="icon"
                            variant="ghost"
                            icon={Pencil}
                            title={t('common.edit')}
                          />
                        ) : null}
                        {canUpdate ? (
                          <Button
                            size="icon"
                            variant="ghost"
                            icon={member.status === 'active' ? UserX : UserCheck}
                            title={member.status === 'active' ? t('common.deactivate') : t('common.reactivate')}
                            onClick={() => setConfirmMember(member)}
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

        {!loading && !error && members.length > 0 ? (
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            onPageChange={setPage}
          />
        ) : null}
      </Card>

      <ConfirmDialog
        open={Boolean(confirmMember)}
        onClose={() => setConfirmMember(null)}
        onConfirm={toggleStatus}
        loading={actionLoading}
        variant={confirmMember?.status === 'active' ? 'danger' : 'success'}
        title={
          confirmMember?.status === 'active' ? t('members.deactivateTitle') : t('members.reactivateTitle')
        }
        message={
          confirmMember?.status === 'active'
            ? t('members.deactivateMessage', { name: confirmMember?.fullName })
            : t('members.reactivateMessage', { name: confirmMember?.fullName })
        }
        confirmLabel={
          confirmMember?.status === 'active' ? t('members.confirmDeactivate') : t('members.confirmReactivate')
        }
      />
    </div>
  );
}

export default Members;
