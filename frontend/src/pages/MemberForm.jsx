import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Camera, Save, UserPlus, X } from 'lucide-react';
import memberService from '../services/memberService.js';
import { useToast } from '../context/ToastContext.jsx';
import { assetUrl, getErrorMessage, getValidationErrors } from '../api/client.js';
import { GENDERS, MEMBER_STATUSES } from '../utils/constants.js';
import { getInitials, toInputDate } from '../utils/format.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import { FormField, Input, Select, Textarea } from '../components/ui/FormControls.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  gender: '',
  phone: '',
  email: '',
  dateOfBirth: '',
  address: '',
  notes: '',
  status: 'active',
};

export function MemberForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { t } = useTranslation();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [existingPhoto, setExistingPhoto] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isEdit) return undefined;
    let cancelled = false;
    async function loadMember() {
      setLoading(true);
      setLoadError('');
      try {
        const result = await memberService.get(id);
        if (cancelled) return;
        const member = result.member;
        setForm({
          firstName: member.firstName || '',
          lastName: member.lastName || '',
          gender: member.gender || '',
          phone: member.phone || '',
          email: member.email || '',
          dateOfBirth: toInputDate(member.dateOfBirth),
          address: member.address || '',
          notes: member.notes || '',
          status: member.status || 'active',
        });
        setExistingPhoto(member.photoUrl || '');
      } catch (err) {
        if (!cancelled) setLoadError(getErrorMessage(err, t('members.notFound')));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadMember();
    return () => {
      cancelled = true;
    };
  }, [id, isEdit, t]);

  useEffect(() => {
    if (!photo) {
      setPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const title = isEdit ? t('members.editTitle') : t('members.registerTitle');
  const subtitle = isEdit ? t('members.editSubtitle') : t('members.registerSubtitle');

  const setField = (field) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handlePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors((current) => ({ ...current, photo: t('members.invalidPhoto') }));
      event.target.value = '';
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setErrors((current) => ({ ...current, photo: t('members.photoTooLarge') }));
      event.target.value = '';
      return;
    }
    setPhoto(file);
    setErrors((current) => ({ ...current, photo: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.firstName.trim()) next.firstName = t('validation.firstNameRequired');
    if (!form.lastName.trim()) next.lastName = t('validation.lastNameRequired');
    if (!form.gender) next.gender = t('validation.genderRequired');
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = t('validation.email');
    }
    if (form.notes.length > 2000) next.notes = t('validation.notesTooLong');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = new FormData();
      payload.append('firstName', form.firstName.trim());
      payload.append('lastName', form.lastName.trim());
      payload.append('gender', form.gender);
      payload.append('phone', form.phone.trim());
      payload.append('email', form.email.trim());
      payload.append('dateOfBirth', form.dateOfBirth);
      payload.append('address', form.address.trim());
      payload.append('notes', form.notes.trim());
      payload.append('status', form.status);
      if (photo) payload.append('photo', photo);

      if (isEdit) {
        await memberService.update(id, payload);
        notify.success(t('members.updated'));
        navigate(`/members/${id}`);
      } else {
        const created = await memberService.create(payload);
        notify.success(t('members.registered'));
        navigate(`/members/${created.id}`);
      }
    } catch (err) {
      const fieldErrors = getValidationErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        notify.error(t('errors.validation'));
      } else {
        notify.error(getErrorMessage(err, t('errors.saveFailed')));
      }
    } finally {
      setSaving(false);
    }
  };

  const displayName = useMemo(
    () => `${form.firstName} ${form.lastName}`.trim() || t('members.fullName'),
    [form.firstName, form.lastName, t]
  );

  if (loading) return <LoadingState className="py-24" />;
  if (loadError) {
    return (
      <ErrorState
        title={t('members.notFound')}
        message={loadError}
        onRetry={() => navigate('/members')}
        className="py-24"
      />
    );
  }

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        backTo={isEdit ? `/members/${id}` : '/members'}
        backLabel={t('members.backToMembers')}
        icon={isEdit ? Save : UserPlus}
      />

      <form onSubmit={handleSubmit} noValidate>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader title={t('members.personalInformation')} />
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <FormField label={t('members.firstName')} htmlFor="firstName" required error={errors.firstName}>
                <Input
                  id="firstName"
                  value={form.firstName}
                  onChange={setField('firstName')}
                  error={Boolean(errors.firstName)}
                  placeholder={t('members.firstName')}
                  autoComplete="given-name"
                />
              </FormField>
              <FormField label={t('members.lastName')} htmlFor="lastName" required error={errors.lastName}>
                <Input
                  id="lastName"
                  value={form.lastName}
                  onChange={setField('lastName')}
                  error={Boolean(errors.lastName)}
                  placeholder={t('members.lastName')}
                  autoComplete="family-name"
                />
              </FormField>
              <FormField label={t('members.gender')} htmlFor="gender" required error={errors.gender}>
                <Select
                  id="gender"
                  value={form.gender}
                  onChange={setField('gender')}
                  error={Boolean(errors.gender)}
                  options={[
                    { value: '', label: t('members.selectGender') },
                    ...GENDERS.map((value) => ({ value, label: t(`gender.${value}`) })),
                  ]}
                />
              </FormField>
              <FormField label={t('members.dateOfBirth')} htmlFor="dateOfBirth" hint={t('common.optional')}>
                <Input
                  id="dateOfBirth"
                  type="date"
                  value={form.dateOfBirth}
                  onChange={setField('dateOfBirth')}
                  max={new Date().toISOString().slice(0, 10)}
                />
              </FormField>
              <FormField label={t('members.phone')} htmlFor="phone" hint={t('common.optional')}>
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={setField('phone')}
                  placeholder="+250 7xx xxx xxx"
                  autoComplete="tel"
                />
              </FormField>
              <FormField label={t('members.email')} htmlFor="email" error={errors.email} hint={t('common.optional')}>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={setField('email')}
                  error={Boolean(errors.email)}
                  placeholder="member@example.com"
                  autoComplete="email"
                />
              </FormField>
              <FormField
                label={t('members.address')}
                htmlFor="address"
                className="sm:col-span-2"
                hint={t('common.optional')}
              >
                <Input
                  id="address"
                  value={form.address}
                  onChange={setField('address')}
                  placeholder={t('members.addressPlaceholder')}
                  autoComplete="street-address"
                />
              </FormField>
              <FormField
                label={t('members.notes')}
                htmlFor="notes"
                className="sm:col-span-2"
                error={errors.notes}
                hint={t('common.optional')}
              >
                <Textarea
                  id="notes"
                  rows={4}
                  value={form.notes}
                  onChange={setField('notes')}
                  error={Boolean(errors.notes)}
                  placeholder={t('members.notes')}
                />
              </FormField>
            </div>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader title={t('members.photo')} subtitle={t('members.photoHint')} />
              <div className="flex flex-col items-center p-5">
                <div className="relative">
                  {photo && preview ? (
                    <img
                      src={preview}
                      alt={displayName}
                      className="h-24 w-24 rounded-full object-cover ring-2 ring-white dark:ring-slate-900"
                    />
                  ) : existingPhoto ? (
                    <img
                      src={assetUrl(existingPhoto)}
                      alt={displayName}
                      className="h-24 w-24 rounded-full object-cover ring-2 ring-white dark:ring-slate-900"
                    />
                  ) : (
                    <span className="flex h-24 w-24 items-center justify-center rounded-full bg-brand-100 text-2xl font-bold text-brand-700 ring-2 ring-white dark:bg-brand-500/20 dark:text-brand-200 dark:ring-slate-900">
                      {getInitials(displayName) || '?'}
                    </span>
                  )}
                </div>

                {errors.photo ? (
                  <p className="mt-3 text-center text-xs font-medium text-rose-600 dark:text-rose-400">
                    {errors.photo}
                  </p>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-within:ring-2 focus-within:ring-brand-500 focus-within:ring-offset-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-within:ring-offset-slate-900">
                    <Camera className="h-4 w-4" />
                    {t('members.uploadPhoto')}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="sr-only"
                      aria-label={t('members.uploadPhoto')}
                      onChange={handlePhoto}
                    />
                  </label>
                  {photo ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      icon={X}
                      onClick={() => setPhoto(null)}
                    >
                      {t('common.clear')}
                    </Button>
                  ) : null}
                </div>
              </div>
            </Card>

            <Card>
              <CardHeader title={t('common.status')} />
              <div className="p-5">
                <FormField label={t('members.status')} htmlFor="status">
                  <Select
                    id="status"
                    value={form.status}
                    onChange={setField('status')}
                    options={MEMBER_STATUSES.map((value) => ({ value, label: t(`status.${value}`) }))}
                  />
                </FormField>
                <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {t('members.historyPreserved')}
                </p>
              </div>
            </Card>

            <div className="flex flex-col-reverse gap-2 sm:flex-row xl:flex-col-reverse">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => navigate(isEdit ? `/members/${id}` : '/members')}
                disabled={saving}
                className="sm:flex-1 xl:w-full"
              >
                {t('common.cancel')}
              </Button>
              <Button type="submit" size="lg" loading={saving} icon={Save} className="sm:flex-1 xl:w-full">
                {saving ? t('common.saving') : isEdit ? t('common.saveChanges') : t('members.register')}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default MemberForm;
