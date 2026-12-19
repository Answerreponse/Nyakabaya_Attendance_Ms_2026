import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyRound, Palette, Save, ShieldCheck, UserCog } from 'lucide-react';
import authService from '../services/authService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage, getValidationErrors } from '../api/client.js';
import { LANGUAGES, THEMES } from '../utils/constants.js';
import { formatDateTime } from '../utils/format.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import { FormField, Input, Select } from '../components/ui/FormControls.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Badge from '../components/ui/Badge.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';

const EMPTY_PASSWORDS = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

export function Profile() {
  const { t, i18n } = useTranslation();
  const { user, updateUser, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { notify } = useToast();
  const [profile, setProfile] = useState({ fullName: '', email: '', username: '' });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setProfile({
        fullName: user.fullName || '',
        email: user.email || '',
        username: user.username || '',
      });
    }
  }, [user]);

  const setProfileField = (field) => (event) => {
    setProfile((current) => ({ ...current, [field]: event.target.value }));
    setProfileErrors((current) => ({ ...current, [field]: undefined }));
  };

  const setPasswordField = (field) => (event) => {
    setPasswords((current) => ({ ...current, [field]: event.target.value }));
    setPasswordErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!profile.fullName.trim() || profile.fullName.trim().length < 2) {
      errors.fullName = t('validation.required');
    }
    if (!profile.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) {
      errors.email = t('validation.email');
    }
    if (!profile.username.trim() || profile.username.trim().length < 3) {
      errors.username = t('validation.minLength', { min: 3 });
    }
    setProfileErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingProfile(true);
    try {
      const updated = await authService.updateProfile({
        fullName: profile.fullName.trim(),
        email: profile.email.trim(),
        username: profile.username.trim(),
      });
      updateUser(updated);
      await refreshUser();
      notify.success(t('profile.updated'));
    } catch (err) {
      const fieldErrors = getValidationErrors(err);
      if (Object.keys(fieldErrors).length > 0) setProfileErrors(fieldErrors);
      notify.error(getErrorMessage(err, t('errors.saveFailed')));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!passwords.currentPassword) errors.currentPassword = t('validation.required');
    if (!passwords.newPassword || passwords.newPassword.length < 8) {
      errors.newPassword = t('validation.passwordLength');
    } else if (!/[A-Za-z]/.test(passwords.newPassword) || !/[0-9]/.test(passwords.newPassword)) {
      errors.newPassword = t('validation.passwordComplexity');
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      errors.confirmPassword = t('profile.passwordMismatch');
    }
    setPasswordErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords(EMPTY_PASSWORDS);
      notify.success(t('profile.passwordChanged'));
    } catch (err) {
      const fieldErrors = getValidationErrors(err);
      if (Object.keys(fieldErrors).length > 0) setPasswordErrors(fieldErrors);
      notify.error(getErrorMessage(err, t('errors.saveFailed')));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <PageHeader title={t('profile.title')} subtitle={t('profile.subtitle')} icon={UserCog} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card>
          <div className="flex flex-col items-center px-6 pb-5 pt-7 text-center">
            <Avatar name={user?.fullName} src={user?.photoUrl} size="xl" />
            <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{user?.fullName}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">@{user?.username}</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <Badge tone="accent">{t(`roles.${user?.role}`)}</Badge>
              <StatusBadge status={user?.isActive ? 'active' : 'inactive'} />
            </div>
          </div>
          <dl className="space-y-2.5 border-t border-slate-100 px-5 py-4 text-sm dark:border-slate-800">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{t('profile.email')}</dt>
              <dd className="truncate font-medium text-slate-800 dark:text-slate-100">{user?.email}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{t('profile.role')}</dt>
              <dd className="font-medium text-slate-800 dark:text-slate-100">{t(`roles.${user?.role}`)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{t('profile.lastLogin')}</dt>
              <dd className="font-medium text-slate-800 dark:text-slate-100">
                {user?.lastLoginAt ? formatDateTime(user.lastLoginAt, i18n.language) : '—'}
              </dd>
            </div>
          </dl>
          <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {t('profile.adminNote')}
          </p>
        </Card>

        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title={t('profile.personalInformation')} icon={UserCog} />
            <form onSubmit={handleProfileSave} className="p-5" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  label={t('profile.fullName')}
                  htmlFor="profile-name"
                  required
                  error={profileErrors.fullName}
                  className="sm:col-span-2"
                >
                  <Input
                    id="profile-name"
                    value={profile.fullName}
                    onChange={setProfileField('fullName')}
                    error={Boolean(profileErrors.fullName)}
                  />
                </FormField>
                <FormField label={t('profile.email')} htmlFor="profile-email" required error={profileErrors.email}>
                  <Input
                    id="profile-email"
                    type="email"
                    value={profile.email}
                    onChange={setProfileField('email')}
                    error={Boolean(profileErrors.email)}
                  />
                </FormField>
                <FormField
                  label={t('profile.username')}
                  htmlFor="profile-username"
                  required
                  error={profileErrors.username}
                >
                  <Input
                    id="profile-username"
                    value={profile.username}
                    onChange={setProfileField('username')}
                    error={Boolean(profileErrors.username)}
                  />
                </FormField>
              </div>
              <div className="mt-5 flex justify-end">
                <Button type="submit" icon={Save} loading={savingProfile}>
                  {savingProfile ? t('common.saving') : t('profile.updateProfile')}
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <CardHeader title={t('profile.changePassword')} icon={KeyRound} />
            <form onSubmit={handlePasswordSave} className="p-5" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  label={t('profile.currentPassword')}
                  htmlFor="current-password"
                  required
                  error={passwordErrors.currentPassword}
                  className="sm:col-span-2"
                >
                  <Input
                    id="current-password"
                    type="password"
                    value={passwords.currentPassword}
                    onChange={setPasswordField('currentPassword')}
                    error={Boolean(passwordErrors.currentPassword)}
                    autoComplete="current-password"
                  />
                </FormField>
                <FormField
                  label={t('profile.newPassword')}
                  htmlFor="new-password"
                  required
                  error={passwordErrors.newPassword}
                  hint={t('profile.passwordHint')}
                >
                  <Input
                    id="new-password"
                    type="password"
                    value={passwords.newPassword}
                    onChange={setPasswordField('newPassword')}
                    error={Boolean(passwordErrors.newPassword)}
                    autoComplete="new-password"
                  />
                </FormField>
                <FormField
                  label={t('profile.confirmPassword')}
                  htmlFor="confirm-password"
                  required
                  error={passwordErrors.confirmPassword}
                >
                  <Input
                    id="confirm-password"
                    type="password"
                    value={passwords.confirmPassword}
                    onChange={setPasswordField('confirmPassword')}
                    error={Boolean(passwordErrors.confirmPassword)}
                    autoComplete="new-password"
                  />
                </FormField>
              </div>
              <div className="mt-5 flex justify-end">
                <Button type="submit" icon={ShieldCheck} loading={savingPassword}>
                  {savingPassword ? t('common.saving') : t('profile.changePassword')}
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <CardHeader title={t('profile.languagePreferences')} icon={Palette} />
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <FormField label={t('profile.language')} htmlFor="profile-language">
                <Select
                  id="profile-language"
                  value={i18n.language}
                  onChange={(event) => i18n.changeLanguage(event.target.value)}
                  options={LANGUAGES.map((language) => ({ value: language.code, label: language.label }))}
                />
              </FormField>
              <FormField label={t('profile.theme')} htmlFor="profile-theme">
                <Select
                  id="profile-theme"
                  value={theme}
                  onChange={(event) => setTheme(event.target.value)}
                  options={THEMES.map((value) => ({ value, label: t(`common.${value}`) }))}
                />
              </FormField>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default Profile;
