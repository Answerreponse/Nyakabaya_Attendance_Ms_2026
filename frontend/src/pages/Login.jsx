import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, Lock, LogIn, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage } from '../api/client.js';
import { FormField, Input } from '../components/ui/FormControls.jsx';
import Button from '../components/ui/Button.jsx';

export function Login() {
  const { login } = useAuth();
  const { notify } = useToast();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!identifier.trim() || !password) {
      setError(t('errors.validation'));
      return;
    }

    setLoading(true);
    try {
      await login(identifier.trim(), password);
      notify.success(t('notifications.loginSuccess'));
      const destination = location.state?.from || '/';
      navigate(destination, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, t('auth.loginFailed')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_18px_40px_-24px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-100 px-6 py-6 sm:px-7 dark:border-slate-800">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700 dark:text-brand-300">
          {t('auth.welcomeBack')}
        </p>
        <h1 className="mt-2 text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {t('auth.signInTitle')}
        </h1>
        <p className="mt-1.5 text-sm leading-5 text-slate-500 dark:text-slate-400">
          {t('auth.signInSubtitle')}
        </p>
      </div>

      <div className="px-6 py-6 sm:px-7">
        {error ? (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2.5 text-[13px] leading-5 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" aria-hidden="true" />
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FormField label={t('auth.identifier')} htmlFor="identifier" required>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="identifier"
                type="text"
                autoComplete="username"
                className="h-11 rounded-lg pl-10 text-[13px]"
                placeholder={t('auth.identifierPlaceholder')}
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                required
              />
            </div>
          </FormField>

          <FormField label={t('auth.password')} htmlFor="password" required>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="h-11 rounded-lg pl-10 pr-11 text-[13px]"
                placeholder={t('auth.passwordPlaceholder')}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </FormField>

          <Button
            type="submit"
            loading={loading}
            icon={LogIn}
            className="h-11 w-full rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-brand-600 dark:hover:bg-brand-500"
            size="lg"
          >
            {loading ? t('auth.signingIn') : t('auth.signIn')}
          </Button>
        </form>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-4 text-center dark:border-slate-800 dark:bg-slate-900/60 sm:px-7">
        <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
          {t('auth.contactAdmin')}{' '}
          <span className="font-semibold text-brand-700 dark:text-brand-300">{t('app.familyName')}</span>
        </p>
      </div>
    </div>
  );
}

export default Login;
