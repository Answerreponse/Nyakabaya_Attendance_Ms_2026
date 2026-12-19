import { useTranslation } from 'react-i18next';
import Spinner from './Spinner.jsx';

export function LoadingState({ label, className = 'py-16' }) {
  const { t } = useTranslation();
  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <Spinner className="h-7 w-7" />
      <p className="text-sm text-slate-500 dark:text-slate-400">{label || t('common.loading')}</p>
    </div>
  );
}

export default LoadingState;
