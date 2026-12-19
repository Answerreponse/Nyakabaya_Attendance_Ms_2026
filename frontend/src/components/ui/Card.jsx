import { classNames } from '../../utils/format.js';

export function Card({ className, children, as: Component = 'div', ...props }) {
  return (
    <Component className={classNames('surface', className)} {...props}>
      {children}
    </Component>
  );
}

export function CardHeader({ title, subtitle, actions, className, icon: Icon }) {
  return (
    <div className={classNames('flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {Icon ? (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
            <Icon className="h-4 w-4" />
          </span>
        ) : null}
        <div className="min-w-0">
          {title ? <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-white">{title}</h2> : null}
          {subtitle ? <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p> : null}
        </div>
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function CardBody({ className, children }) {
  return <div className={classNames('p-5', className)}>{children}</div>;
}

export default Card;
