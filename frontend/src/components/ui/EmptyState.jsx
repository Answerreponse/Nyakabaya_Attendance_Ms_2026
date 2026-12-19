import { Inbox } from 'lucide-react';

export function EmptyState({ icon: Icon = Inbox, title, description, action, className = 'py-14' }) {
  return (
    <div className={`flex flex-col items-center justify-center px-6 text-center ${className}`}>
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
        <Icon className="h-7 w-7" />
      </span>
      {title ? <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">{title}</h3> : null}
      {description ? (
        <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export default EmptyState;
