import { assetUrl } from '../../api/client.js';
import { classNames, getInitials } from '../../utils/format.js';

const SIZES = {
  xs: 'h-8 w-8 text-xs',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-24 w-24 text-2xl',
};

export function Avatar({ name, src, size = 'md', className }) {
  const resolved = assetUrl(src);
  const sizeClass = SIZES[size] || SIZES.md;

  if (resolved) {
    return (
      <img
        src={resolved}
        alt={name || 'Avatar'}
        className={classNames('shrink-0 rounded-full object-cover ring-2 ring-white dark:ring-slate-900', sizeClass, className)}
      />
    );
  }

  return (
    <span
      className={classNames(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700 ring-2 ring-white dark:bg-brand-500/20 dark:text-brand-200 dark:ring-slate-900',
        sizeClass,
        className
      )}
      aria-hidden="true"
    >
      {getInitials(name) || '?'}
    </span>
  );
}

export default Avatar;
