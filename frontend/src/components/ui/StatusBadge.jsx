import { useTranslation } from 'react-i18next';
import { classNames } from '../../utils/format.js';
import { STATUS_BADGE_CLASSES } from '../../utils/constants.js';

export function StatusBadge({ status, label, className }) {
  const { t } = useTranslation();
  if (!status) return null;
  return (
    <span
      className={classNames(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize',
        STATUS_BADGE_CLASSES[status] || STATUS_BADGE_CLASSES.not_recorded,
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label || t(`status.${status}`)}
    </span>
  );
}

export default StatusBadge;
