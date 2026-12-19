import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { LANGUAGES } from '../../utils/constants.js';
import { classNames } from '../../utils/format.js';

function normalizeLanguage(language) {
  return (language || 'en').split('-')[0];
}

export function LanguageSelector({ compact = false }) {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const current = normalizeLanguage(i18n.language);
  const currentLanguage = LANGUAGES.find((language) => language.code === current) || LANGUAGES[0];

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

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={classNames(
          'inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
          compact && 'px-2'
        )}
        aria-label={t('common.language')}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <Globe className="h-4 w-4" aria-hidden="true" />
        {!compact ? <span className="text-xs font-semibold">{currentLanguage.short}</span> : null}
        <ChevronDown className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-soft animate-fade-in dark:border-slate-700 dark:bg-slate-900"
        >
          {LANGUAGES.map((language) => (
            <button
              key={language.code}
              type="button"
              role="menuitemradio"
              aria-checked={current === language.code}
              onClick={() => {
                i18n.changeLanguage(language.code);
                setOpen(false);
                ref.current?.querySelector('button')?.focus();
              }}
              className={classNames(
                'flex w-full items-center justify-between px-3 py-2 text-sm transition',
                current === language.code
                  ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                  : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
              )}
            >
              <span>{language.label}</span>
              {current === language.code ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default LanguageSelector;
