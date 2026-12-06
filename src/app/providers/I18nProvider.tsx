import dayjs from 'dayjs';
import 'dayjs/locale/az';
import 'dayjs/locale/ru';
import 'dayjs/locale/tr';
import { useEffect, type ReactNode } from 'react';
import '@/i18n';
import { useLanguageStore } from '@/stores/language.store';
export const I18nProvider = ({ children }: { children: ReactNode }) => {
  const locale = useLanguageStore((s) => s.locale);
  // Set during render (not in an effect) so weekday / month names are right on the very first paint.
  if (dayjs.locale() !== locale) dayjs.locale(locale);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  return <>{children}</>;
};
