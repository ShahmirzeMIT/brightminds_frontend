import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import az from './locales/az.json';
import en from './locales/en.json';
import ru from './locales/ru.json';
import tr from './locales/tr.json';
import siteAz from './locales/site/az.json';
import siteEn from './locales/site/en.json';
import siteRu from './locales/site/ru.json';
import siteTr from './locales/site/tr.json';
import catalogAz from './locales/site/catalog/az.json';
import catalogEn from './locales/site/catalog/en.json';
import catalogRu from './locales/site/catalog/ru.json';
import catalogTr from './locales/site/catalog/tr.json';
import { useLanguageStore } from '@/stores/language.store';

i18n.use(initReactI18next).init({
  // public website texts live in locales/site/* and are mounted under the `site.` prefix;
  // the programme pages' texts (locales/site/catalog/*) under `site.catalog.`
  resources: {
    az: { translation: { ...az, site: { ...siteAz, catalog: catalogAz } } }, en: { translation: { ...en, site: { ...siteEn, catalog: catalogEn } } },
    ru: { translation: { ...ru, site: { ...siteRu, catalog: catalogRu } } }, tr: { translation: { ...tr, site: { ...siteTr, catalog: catalogTr } } },
  },
  lng: useLanguageStore.getState().locale, fallbackLng: 'en', interpolation: { escapeValue: false },
});
useLanguageStore.subscribe((s) => { if (i18n.language !== s.locale) i18n.changeLanguage(s.locale); });
export default i18n;
