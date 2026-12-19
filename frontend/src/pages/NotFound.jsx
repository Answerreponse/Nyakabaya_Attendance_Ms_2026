import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Compass, Home } from 'lucide-react';
import Button from '../components/ui/Button.jsx';

export function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
          <Compass className="h-8 w-8" />
        </span>
        <p className="mt-5 text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">404</p>
        <h1 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">{t('notFound.title')}</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('notFound.description')}</p>
        <Button as={Link} to="/" icon={Home} className="mt-6">
          {t('notFound.goHome')}
        </Button>
      </div>
    </div>
  );
}

export default NotFound;
