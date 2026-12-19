import { cloneElement, isValidElement, useId } from 'react';
import { classNames } from '../../utils/format.js';

export function FormField({ label, htmlFor, error, hint, required, children, className }) {
  const messageId = useId();
  const message = error || hint;
  const childIsElement = isValidElement(children);
  const resolvedHtmlFor = htmlFor || (childIsElement ? children.props.id : undefined);
  const describedBy = [childIsElement ? children.props['aria-describedby'] : null, message ? messageId : null]
    .filter(Boolean)
    .join(' ');
  const field = childIsElement
    ? cloneElement(children, { 'aria-describedby': describedBy || undefined })
    : children;

  return (
    <div className={className}>
      {label ? (
        <label htmlFor={resolvedHtmlFor} className="label-base">
          {label}
          {required ? <span className="ml-0.5 text-rose-500">*</span> : null}
        </label>
      ) : null}
      {field}
      {message ? (
        <p
          id={messageId}
          className={classNames(
            'mt-1.5 text-xs font-medium',
            error ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'
          )}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}

export function Input({ id, error, className, ...props }) {
  const generatedId = useId();
  const inputId = id || generatedId;
  return (
    <input
      id={inputId}
      className={classNames(
        'input-base',
        error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500/60',
        className
      )}
      aria-invalid={error ? 'true' : undefined}
      {...props}
    />
  );
}

export function Select({ id, error, className, children, options, ...props }) {
  const generatedId = useId();
  const selectId = id || generatedId;
  return (
    <select
      id={selectId}
      className={classNames(
        'input-base appearance-none bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pr-10',
        error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500/60',
        className
      )}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E\")",
      }}
      aria-invalid={error ? 'true' : undefined}
      {...props}
    >
      {options
        ? options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))
        : children}
    </select>
  );
}

export function Textarea({ id, error, className, rows = 3, ...props }) {
  const generatedId = useId();
  const textareaId = id || generatedId;
  return (
    <textarea
      id={textareaId}
      rows={rows}
      className={classNames(
        'input-base resize-y',
        error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500/60',
        className
      )}
      aria-invalid={error ? 'true' : undefined}
      {...props}
    />
  );
}

export function Checkbox({ id, label, description, className, ...props }) {
  const generatedId = useId();
  const checkboxId = id || generatedId;
  const descriptionId = useId();
  const describedBy = [description ? descriptionId : null, props['aria-describedby']].filter(Boolean).join(' ') || undefined;
  return (
    <label
      htmlFor={checkboxId}
      className={classNames('flex cursor-pointer items-start gap-3', className)}
    >
      <input
        {...props}
        id={checkboxId}
        type="checkbox"
        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 dark:border-slate-600 dark:bg-slate-800"
        aria-describedby={describedBy}
      />
      <span className="text-sm">
        <span className="font-medium text-slate-700 dark:text-slate-200">{label}</span>
        {description ? (
          <span id={descriptionId} className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
            {description}
          </span>
        ) : null}
      </span>
    </label>
  );
}

export default FormField;
