import { classNames } from '../../utils/format.js';

const TONES = {
  brand: 'bg-brand-600',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  indigo: 'bg-indigo-500',
};

export function ProgressBar({ value = 0, tone = 'brand', className, showLabel = false }) {
  const clamped = Math.min(Math.max(Number(value) || 0, 0), 100);
  return (
    <div className={classNames('flex items-center gap-3', className)}>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className={classNames('h-full rounded-full transition-all duration-500', TONES[tone] || TONES.brand)}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel ? (
        <span className="w-10 text-right text-xs font-semibold text-slate-600 dark:text-slate-300">
          {clamped}%
        </span>
      ) : null}
    </div>
  );
}

export default ProgressBar;
