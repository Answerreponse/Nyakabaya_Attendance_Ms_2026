import { Loader2 } from 'lucide-react';
import { classNames } from '../../utils/format.js';

export function Spinner({ className = 'h-5 w-5' }) {
  return <Loader2 className={classNames('animate-spin text-brand-600 dark:text-brand-400', className)} />;
}

export function FullPageLoader({ label }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-700 text-white shadow-soft dark:bg-brand-600">
        <Spinner className="h-6 w-6 text-white" />
      </div>
      {label ? <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p> : null}
    </div>
  );
}

export default Spinner;
