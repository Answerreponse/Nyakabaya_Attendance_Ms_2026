import { Link, Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { FullPageLoader } from './Spinner.jsx';
import Button from './Button.jsx';

export function RequireAuth({ children }) {
  const { loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoader />;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return children;
}

export function RequirePermission({ permission, children }) {
  const { hasPermission } = useAuth();
  const { t } = useTranslation();

  if (permission && !hasPermission(permission)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="surface max-w-md p-8 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
            <ShieldAlert className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
            {t('common.noPermission')}
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('errors.forbidden')}</p>
          <Button as={Link} to="/" variant="primary" className="mt-6">
            {t('notFound.goHome')}
          </Button>
        </div>
      </div>
    );
  }

  return children;
}

export function PermissionGate({ permission, children, fallback = null }) {
  const { hasPermission } = useAuth();
  if (permission && !hasPermission(permission)) return fallback;
  return children;
}

export default RequireAuth;
