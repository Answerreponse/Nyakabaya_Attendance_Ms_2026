import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export function useDocumentTitle(titleKey) {
  const { t, i18n } = useTranslation();

  useEffect(() => {
    const appName = t('app.shortName');
    document.title = titleKey ? `${t(titleKey)} · ${appName}` : appName;
  }, [titleKey, t, i18n.language]);
}

export default useDocumentTitle;
