import { classNames } from '../../utils/format.js';
import Spinner from './Spinner.jsx';

const TONES = {
  brand: 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300',
  emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  rose: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  sky: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
  indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300',
};

export function StatCard({ title, value, icon: Icon, hint, tone = 'brand', loading = false, className }) {
  return (
    <div className={classNames('surface p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          {loading ? (
            <div className="mt-2 flex h-8 items-center">
              <Spinner className="h-5 w-5" />
            </div>
          ) : (
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {value ?? '—'}
            </p>
          )}
          {hint ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
        </div>
        {Icon ? (
          <span className={classNames('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', TONES[tone] || TONES.brand)}>
            <Icon className="h-5 w-5" />
          </span>
        ) : null}
      </div>
    </div>
  );
}

export default StatCard;
