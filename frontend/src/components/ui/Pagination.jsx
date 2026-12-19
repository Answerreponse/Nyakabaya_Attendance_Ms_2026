import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from './Button.jsx';

export function Pagination({ page, totalPages, total, limit, onPageChange }) {
  const { t } = useTranslation();
  const safeTotalPages = Math.max(totalPages || 0, 1);
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3.5 dark:border-slate-800 sm:flex-row">
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {t('common.showing')} <span className="font-semibold text-slate-700 dark:text-slate-200">{start}</span>{' '}
        {t('common.to')} <span className="font-semibold text-slate-700 dark:text-slate-200">{end}</span>{' '}
        {t('common.of')} <span className="font-semibold text-slate-700 dark:text-slate-200">{total}</span>{' '}
        {t('common.results')}
      </p>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          icon={ChevronLeft}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          {t('common.previous')}
        </Button>
        <span className="px-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          {t('common.pageInfo', { page, total: safeTotalPages })}
        </span>
        <Button
          size="sm"
          variant="outline"
          iconRight={ChevronRight}
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
        >
          {t('common.next')}
        </Button>
      </div>
    </div>
  );
}

export default Pagination;
