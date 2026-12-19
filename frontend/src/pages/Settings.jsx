import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Save, Settings as SettingsIcon, ShieldCheck } from 'lucide-react';
import settingsService from '../services/settingsService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

import { getErrorMessage, getValidationErrors } from '../api/client.js';
import { buildSettingsYearOptions } from '../utils/format.js';
import { LANGUAGES, PERMISSIONS, THEMES } from '../utils/constants.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import { Checkbox, FormField, Input, Select } from '../components/ui/FormControls.jsx';
import LoadingState from '../components/ui/LoadingState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';

const EMPTY_SETTINGS = {
  system_name: '',
  default_language: 'en',
  default_theme: 'system',
  current_attendance_year: String(new Date().getFullYear()),
  allow_draft_attendance: 'true',
  require_notes_for_absence: 'false',
  allow_member_self_registration: 'false',
};

function asBool(value) {
  return value === true || value === 'true';
}

export function Settings() {
  const { t } = useTranslation();
  const { hasPermission } = useAuth();
  const { notify } = useToast();
  const { currentYear, refreshSettings } = useSettings();
  const [form, setForm] = useState(() => ({
    ...EMPTY_SETTINGS,
    current_attendance_year: String(currentYear),
  }));
  const [savedForm, setSavedForm] = useState(() => ({
    ...EMPTY_SETTINGS,
    current_attendance_year: String(currentYear),
  }));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formErrors, setFormErrors] = useState({});

  const canManage = hasPermission(PERMISSIONS.settingsManage);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await settingsService.get();
      const next = { ...EMPTY_SETTINGS, ...result };
      setForm(next);
      setSavedForm(next);
    } catch (err) {
      setError(getErrorMessage(err, t('errors.loadFailed')));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const setField = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? (event.target.checked ? 'true' : 'false') : event.target.value;
    setForm((current) => ({ ...current, [field]: value }));
    setFormErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSave = async () => {
    const errors = {};
    if (!form.system_name.trim()) errors.system_name = t('validation.required');
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const result = await settingsService.update(form);
      const next = { ...EMPTY_SETTINGS, ...result };
      setForm(next);
      setSavedForm(next);
      await refreshSettings();
      notify.success(t('settings.saved'));
    } catch (err) {
      const fieldErrors = getValidationErrors(err);
      const mappedErrors = {};
      Object.entries(fieldErrors).forEach(([key, message]) => {
        const field = key.startsWith('settings.') ? key.slice('settings.'.length) : key;
        if (field in EMPTY_SETTINGS) mappedErrors[field] = message;
      });
      if (Object.keys(mappedErrors).length > 0) setFormErrors(mappedErrors);
      notify.error(getErrorMessage(err, t('errors.saveFailed')));
    } finally {
      setSaving(false);
    }
  };

  const dirty = JSON.stringify(form) !== JSON.stringify(savedForm);

  const yearOptions = useMemo(() => {
    const years = buildSettingsYearOptions(form.current_attendance_year).map(String);
    const selected = String(form.current_attendance_year);
    return selected && !years.includes(selected) ? [selected, ...years] : years;
  }, [form.current_attendance_year]);

  if (loading) return <LoadingState className="py-24" />;
  if (error) return <ErrorState message={error} onRetry={load} className="py-24" />;

  return (
    <div>
      <PageHeader
        title={t('settings.title')}
        subtitle={t('settings.subtitle')}
        icon={SettingsIcon}
        actions={
          canManage ? (
            <div className="flex items-center gap-3">
              {dirty ? (
                <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                  {t('settings.unsavedChanges')}
                </span>
              ) : null}
              <Button icon={Save} onClick={handleSave} loading={saving} disabled={!dirty}>
                {saving ? t('common.saving') : t('settings.saveSettings')}
              </Button>
            </div>
          ) : null
        }
      />

      <div className="space-y-6">
        <Card>
          <CardHeader title={t('settings.general')} subtitle={t('settings.hint')} icon={SettingsIcon} />
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <FormField
              label={t('settings.systemName')}
              htmlFor="system-name"
              required
              error={formErrors.system_name}
              className="sm:col-span-2"
            >
              <Input
                id="system-name"
                value={form.system_name}
                onChange={setField('system_name')}
                disabled={!canManage}
                error={Boolean(formErrors.system_name)}
              />
            </FormField>
            <FormField label={t('settings.defaultLanguage')} htmlFor="default-language">
              <Select
                id="default-language"
                value={form.default_language}
                onChange={setField('default_language')}
                disabled={!canManage}
                options={LANGUAGES.map((language) => ({ value: language.code, label: language.label }))}
              />
            </FormField>
            <FormField label={t('settings.defaultTheme')} htmlFor="default-theme">
              <Select
                id="default-theme"
                value={form.default_theme}
                onChange={setField('default_theme')}
                disabled={!canManage}
                options={THEMES.map((theme) => ({ value: theme, label: t(`common.${theme}`) }))}
              />
            </FormField>
            <FormField
              label={t('settings.currentAttendanceYear')}
              htmlFor="current-year"
              hint={t('settings.currentAttendanceYearHint')}
              className="sm:col-span-2"
            >
              <Select
                id="current-year"
                value={form.current_attendance_year}
                onChange={setField('current_attendance_year')}
                disabled={!canManage}
                options={yearOptions.map((value) => ({ value, label: value }))}
              />
            </FormField>
          </div>
        </Card>

        <Card>
          <CardHeader title={t('settings.attendanceRules')} icon={ShieldCheck} />
          <div className="space-y-5 p-5">
            <Checkbox
              id="allow-draft"
              label={t('settings.allowDraftAttendance')}
              description={t('settings.allowDraftHint')}
              checked={asBool(form.allow_draft_attendance)}
              onChange={setField('allow_draft_attendance')}
              disabled={!canManage}
            />
            <Checkbox
              id="require-notes"
              label={t('settings.requireNotesForAbsence')}
              description={t('settings.requireNotesHint')}
              checked={asBool(form.require_notes_for_absence)}
              onChange={setField('require_notes_for_absence')}
              disabled={!canManage}
            />
            <Checkbox
              id="self-registration"
              label={t('settings.allowSelfRegistration')}
              description={t('settings.selfRegistrationHint')}
              checked={asBool(form.allow_member_self_registration)}
              onChange={setField('allow_member_self_registration')}
              disabled={!canManage}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}

export default Settings;
