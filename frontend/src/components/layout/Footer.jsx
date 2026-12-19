import { Copyright } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { classNames } from '../../utils/format.js';

export function Footer({ compact = false }) {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-slate-200/70 bg-white/60 dark:border-slate-800 dark:bg-slate-900/40">
      <div
        className={classNames(
          'mx-auto flex w-full flex-col items-center justify-center gap-1.5 px-4 text-center sm:flex-row sm:gap-3 sm:px-6',
          compact ? 'py-3' : 'py-4'
        )}
      >
        <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Copyright className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
          <span>
            {t('footer.owner')} · {t('footer.rights')}
          </span>
        </span>
        <span className="hidden h-3 w-px bg-slate-300 dark:bg-slate-700 sm:block" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {t('app.name')}
        </span>
      </div>
    </footer>
  );
}

export default Footer;
