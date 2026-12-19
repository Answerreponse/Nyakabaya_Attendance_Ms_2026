import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { classNames } from '../../utils/format.js';

const OPTIONS = [
  { value: 'light', icon: Sun, labelKey: 'common.light' },
  { value: 'dark', icon: Moon, labelKey: 'common.dark' },
  { value: 'system', icon: Monitor, labelKey: 'common.system' },
];

export function ThemeToggle({ compact = false }) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        ref.current?.querySelector('button')?.focus();
      }
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const ActiveIcon = resolvedTheme === 'dark' ? Moon : Sun;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={classNames(
          'inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
          compact && 'px-2'
        )}
        aria-label={t('common.theme')}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <ActiveIcon className="h-4 w-4" aria-hidden="true" />
        {!compact ? <ChevronDown className="h-3.5 w-3.5 opacity-60" aria-hidden="true" /> : null}
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-40 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-soft animate-fade-in dark:border-slate-700 dark:bg-slate-900"
        >
          {OPTIONS.map((option) => {
            const Icon = option.icon;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={theme === option.value}
                onClick={() => {
                  setTheme(option.value);
                  setOpen(false);
                  ref.current?.querySelector('button')?.focus();
                }}
                className={classNames(
                  'flex w-full items-center gap-2.5 px-3 py-2 text-sm transition',
                  theme === option.value
                    ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                    : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {t(option.labelKey)}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export default ThemeToggle;
