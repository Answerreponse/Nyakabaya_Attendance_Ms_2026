import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { classNames } from '../../utils/format.js';

export function BrandLogo({ collapsed = false, to = '/', onDark = false }) {
  const { t } = useTranslation();

  return (
    <Link to={to} className="flex min-w-0 items-center gap-3">
      <span
        className={classNames(
          'flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-700 shadow-soft ring-2',
          onDark ? 'ring-brand-950' : 'ring-white dark:ring-slate-900'
        )}
      >
        <img
          src="/logo.png"
          alt={collapsed ? t('app.shortName') : ''}
          className="h-full w-full rounded-full object-cover"
        />
      </span>
      {!collapsed ? (
        <span className="min-w-0">
          <span
            className={classNames(
              'block truncate text-sm font-bold leading-tight',
              onDark ? 'text-white' : 'text-slate-900 dark:text-white'
            )}
          >
            {t('app.shortName')}
          </span>
          <span
            className={classNames(
              'block truncate text-[11px] font-medium',
              onDark ? 'text-brand-100/80' : 'text-slate-500 dark:text-slate-400'
            )}
          >
            {t('app.familyName')}
          </span>
        </span>
      ) : null}
    </Link>
  );
}

export default BrandLogo;
