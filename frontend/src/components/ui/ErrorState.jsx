import { useTranslation } from 'react-i18next';
import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './Button.jsx';

export function ErrorState({ title, message, onRetry, className = 'py-14' }) {
  const { t } = useTranslation();
  return (
    <div className={`flex flex-col items-center justify-center px-6 text-center ${className}`}>
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 dark:bg-rose-500/10 dark:text-rose-400">
        <AlertCircle className="h-7 w-7" />
      </span>
      <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
        {title || t('common.somethingWentWrong')}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
        {message || t('errors.generic')}
      </p>
      {onRetry ? (
        <Button variant="outline" className="mt-5" icon={RefreshCw} onClick={onRetry}>
          {t('common.retry')}
        </Button>
      ) : null}
    </div>
  );
}

export default ErrorState;
