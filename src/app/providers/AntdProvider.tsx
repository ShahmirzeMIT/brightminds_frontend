import { ConfigProvider, App as AntApp } from 'antd';
import azAZ from 'antd/locale/az_AZ';
import enUS from 'antd/locale/en_US';
import ruRU from 'antd/locale/ru_RU';
import trTR from 'antd/locale/tr_TR';
import type { ReactNode } from 'react';
import { useLanguageStore } from '@/stores/language.store';

const locales = { az: azAZ, en: enUS, ru: ruRU, tr: trTR };
export const AntdProvider = ({ children }: { children: ReactNode }) => {
  const locale = useLanguageStore((s) => s.locale);
  return (
    <ConfigProvider locale={locales[locale]} theme={{ token: { colorPrimary: '#5b4bdb', colorLink: '#5b4bdb', colorLinkHover: '#7c6cf0', borderRadius: 10, fontFamily: 'Inter, system-ui, sans-serif' } }}>
      <AntApp>{children}</AntApp>
    </ConfigProvider>
  );
};
