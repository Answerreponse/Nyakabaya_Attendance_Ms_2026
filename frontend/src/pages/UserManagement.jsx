import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, Pencil, Plus, ShieldCheck, UserCheck, UserCog, UserX, Users } from 'lucide-react';
import userService from '../services/userService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage, getValidationErrors } from '../api/client.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { formatDateTime } from '../utils/format.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import SearchInput from '../components/ui/SearchInput.jsx';
import { Checkbox, FormField, Input, Select } from '../components/ui/FormControls.jsx';
import Modal from '../components/ui/Modal.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Badge from '../components/ui/Badge.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';

const LIMIT = 10;

const ROLE_TONES = {
  administrator: 'accent',
  attendance_recorder: 'info',
  viewer: 'neutral',
};

const EMPTY_FORM = {
  fullName: '',
  email: '',
  username: '',
  password: '',
  roleId: '',
  isActive: true,
  photoFile: null,
  photoPreview: '',
};

export function UserManagement() {
  const { t, i18n } = useTranslation();
  const { user: currentUser } = useAuth();
  const { notify } = useToast();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1, limit: LIMIT });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState({ open: false, user: null });
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmUser, setConfirmUser] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const photoInputRef = useRef(null);
  const debouncedSearch = useDebounce(search);

  const isEditing = Boolean(modal.user);
  const isSelf = modal.user?.id === currentUser?.id;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await userService.list({
        page,
        limit: LIMIT,
        search: debouncedSearch || undefined,
        role: role || undefined,
        status: status || undefined,
      });
      setUsers(result.users);
      setMeta(result.meta);
    } catch (err) {
      setError(getErrorMessage(err, t('errors.loadFailed')));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, role, status, t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, role, status]);

  useEffect(() => {
    let cancelled = false;
    async function loadRoles() {
      try {
        const result = await userService.roles();
        if (!cancelled) setRoles(result);
      } catch {
        // roles will be unavailable if the request fails
      }
    }
    loadRoles();
    return () => {
      cancelled = true;
    };
  }, []);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModal({ open: true, user: null });
  };

  const openEdit = (user) => {
    setForm({
      fullName: user.fullName,
      email: user.email,
      username: user.username,
      password: '',
      roleId: String(user.roleId),
      isActive: Boolean(user.isActive),
      photoFile: null,
      photoPreview: user.photoUrl || '',
    });
    setFormErrors({});
    setModal({ open: true, user });
  };

  const closeModal = () => {
    if (saving) return;
    setModal({ open: false, user: null });
    setFormErrors({});
  };

  const setField = (field) => (event) => {
    const value = field === 'isActive' ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [field]: value }));
    setFormErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormErrors((current) => ({ ...current, photo: t('validation.imageFile') || 'Invalid image file' }));
      return;
    }
    const preview = URL.createObjectURL(file);
    setForm((current) => ({ ...current, photoFile: file, photoPreview: preview }));
    setFormErrors((current) => ({ ...current, photo: undefined }));
  };

  const validate = () => {
    const errors = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      errors.fullName = t('validation.required');
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errors.email = t('validation.email');
    }
    if (!form.username.trim() || form.username.trim().length < 3) {
      errors.username = t('validation.minLength', { min: 3 });
    }
    if (!form.roleId) errors.roleId = t('users.selectRole');
    if (!isEditing || form.password) {
      if (!form.password || form.password.length < 8) {
        errors.password = t('validation.passwordLength');
      } else if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
        errors.password = t('validation.passwordComplexity');
      }
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = new FormData();
      payload.append('fullName', form.fullName.trim());
      payload.append('email', form.email.trim());
      payload.append('username', form.username.trim());
      payload.append('roleId', String(form.roleId));
      payload.append('isActive', form.isActive ? '1' : '0');
      if (form.password) payload.append('password', form.password);
      if (form.photoFile) payload.append('photo', form.photoFile);

      if (isEditing) {
        await userService.update(modal.user.id, payload);
        notify.success(t('users.updated'));
      } else {
        await userService.create(payload);
        notify.success(t('users.created'));
      }
      setModal({ open: false, user: null });
      await load();
    } catch (err) {
      const fieldErrors = getValidationErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setFormErrors(fieldErrors);
        notify.error(t('errors.validation'));
      } else {
        notify.error(getErrorMessage(err, t('errors.saveFailed')));
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async () => {
    if (!confirmUser) return;
    setActionLoading(true);
    try {
      if (confirmUser.isActive) {
        await userService.remove(confirmUser.id);
        notify.success(t('users.deactivated'));
      } else {
        await userService.update(confirmUser.id, { isActive: true });
        notify.success(t('users.updated'));
      }
      setConfirmUser(null);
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
        title={t('users.title')}
        subtitle={t('users.subtitle')}
        icon={UserCog}
        actions={
          <Button icon={Plus} onClick={openCreate}>
            {t('users.addUser')}
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t('users.searchPlaceholder')}
            className="w-full lg:max-w-sm"
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:ml-auto lg:w-auto">
            <Select
              value={role}
              onChange={(event) => setRole(event.target.value)}
              aria-label={t('users.filterRole')}
              options={[
                { value: '', label: `${t('users.filterRole')}: ${t('common.all')}` },
                ...roles.map((item) => ({ value: item.name, label: t(`roles.${item.name}`) })),
              ]}
              className="min-w-0 sm:min-w-[150px]"
            />
            <Select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              aria-label={t('users.filterStatus')}
              options={[
                { value: '', label: `${t('users.filterStatus')}: ${t('common.all')}` },
                { value: 'active', label: t('status.active') },
                { value: 'inactive', label: t('status.inactive') },
              ]}
              className="min-w-0 sm:min-w-[140px]"
            />
          </div>
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : users.length === 0 ? (
          <EmptyState
            icon={Users}
            title={t('users.noUsers')}
            description={t('users.noUsersDescription')}
            action={
              <Button icon={Plus} onClick={openCreate}>
                {t('users.addUser')}
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{t('common.name')}</th>
                  <th>{t('users.role')}</th>
                  <th>{t('users.status')}</th>
                  <th className="hidden lg:table-cell">{t('users.lastLogin')}</th>
                  <th className="hidden xl:table-cell">{t('users.createdAt')}</th>
                  <th className="text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={user.fullName} src={user.photoUrl} size="sm" />
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 truncate font-semibold text-slate-800 dark:text-slate-100">
                            {user.fullName}
                            {user.id === currentUser?.id ? (
                              <Badge tone="brand" className="px-1.5 py-0 text-[9px]">
                                {t('common.current')}
                              </Badge>
                            ) : null}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {user.email} · @{user.username}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <Badge tone={ROLE_TONES[user.role] || 'neutral'}>
                        {t(`roles.${user.role}`)}
                      </Badge>
                    </td>
                    <td>
                      <StatusBadge status={user.isActive ? 'active' : 'inactive'} />
                    </td>
                    <td className="hidden lg:table-cell text-slate-500 dark:text-slate-400">
                      {user.lastLoginAt ? formatDateTime(user.lastLoginAt, i18n.language) : t('common.notAvailable')}
                    </td>
                    <td className="hidden xl:table-cell text-slate-500 dark:text-slate-400">
                      {formatDateTime(user.createdAt, i18n.language)}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          icon={Pencil}
                          title={t('users.editUser')}
                          aria-label={t('users.editUser')}
                          onClick={() => openEdit(user)}
                        />
                        <Button
                          size="icon"
                          variant="ghost"
                          icon={user.isActive ? UserX : UserCheck}
                          title={user.isActive ? t('common.deactivate') : t('common.reactivate')}
                          aria-label={user.isActive ? t('common.deactivate') : t('common.reactivate')}
                          disabled={user.id === currentUser?.id}
                          onClick={() => setConfirmUser(user)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && users.length > 0 ? (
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
        open={modal.open}
        onClose={closeModal}
        title={isEditing ? t('users.editTitle') : t('users.createTitle')}
        description={t('users.userManagementHint')}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={closeModal} disabled={saving}>
              {t('common.cancel')}
            </Button>
            <Button onClick={handleSave} loading={saving} icon={ShieldCheck}>
              {saving ? t('common.saving') : isEditing ? t('common.saveChanges') : t('users.addUser')}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2 flex items-center gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <Avatar name={form.fullName || modal.user?.fullName} src={form.photoPreview} size="lg" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{t('profile.photo', { defaultValue: 'Profile photo' })}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('users.photoHint', { defaultValue: 'Admin can upload or update user profile picture.' })}</p>
              <div className="mt-2 flex gap-2">
                <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                <Button type="button" variant="outline" size="sm" icon={Camera} onClick={() => photoInputRef.current?.click()}>
                  {t('common.upload', { defaultValue: 'Upload' })}
                </Button>
              </div>
              {formErrors.photo ? <p className="mt-1 text-xs text-red-600">{formErrors.photo}</p> : null}
            </div>
          </div>
          <FormField
            label={t('users.fullName')}
            htmlFor="user-fullname"
            required
            error={formErrors.fullName}
            className="sm:col-span-2"
          >
            <Input
              id="user-fullname"
              value={form.fullName}
              onChange={setField('fullName')}
              error={Boolean(formErrors.fullName)}
              placeholder="Jean Nyakabaya"
            />
          </FormField>
          <FormField label={t('users.email')} htmlFor="user-email" required error={formErrors.email}>
            <Input
              id="user-email"
              type="email"
              value={form.email}
              onChange={setField('email')}
              error={Boolean(formErrors.email)}
              placeholder="user@example.com"
            />
          </FormField>
          <FormField label={t('users.username')} htmlFor="user-username" required error={formErrors.username}>
            <Input
              id="user-username"
              value={form.username}
              onChange={setField('username')}
              error={Boolean(formErrors.username)}
              placeholder="jnyakabaya"
            />
          </FormField>
          <FormField
            label={t('users.password')}
            htmlFor="user-password"
            required={!isEditing}
            error={formErrors.password}
            hint={isEditing ? t('users.passwordOptional') : t('users.passwordHint')}
          >
            <Input
              id="user-password"
              type="password"
              value={form.password}
              onChange={setField('password')}
              error={Boolean(formErrors.password)}
              placeholder="••••••••"
              autoComplete="new-password"
            />
          </FormField>
          <FormField label={t('users.role')} htmlFor="user-role" required error={formErrors.roleId}>
            <Select
              id="user-role"
              value={form.roleId}
              onChange={setField('roleId')}
              error={Boolean(formErrors.roleId)}
              options={[
                { value: '', label: t('users.selectRole') },
                ...roles.map((item) => ({ value: String(item.id), label: t(`roles.${item.name}`) })),
              ]}
            />
          </FormField>
          <div className="sm:col-span-2">
            <Checkbox
              id="user-active"
              label={t('users.activeAccount')}
              description={t('users.accountStatus')}
              checked={form.isActive}
              onChange={setField('isActive')}
              disabled={isSelf}
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmUser)}
        onClose={() => setConfirmUser(null)}
        onConfirm={toggleStatus}
        loading={actionLoading}
        variant={confirmUser?.isActive ? 'danger' : 'success'}
        title={confirmUser?.isActive ? t('users.deactivateTitle') : t('users.reactivateTitle')}
        message={
          confirmUser?.isActive
            ? t('users.deactivateMessage', { name: confirmUser?.fullName })
            : t('users.reactivateMessage', { name: confirmUser?.fullName })
        }
        confirmLabel={confirmUser?.isActive ? t('users.confirmDeactivate') : t('common.reactivate')}
      />
    </div>
  );
}

export default UserManagement;
