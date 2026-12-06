import { CheckCircleFilled } from '@ant-design/icons';
import { Select } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useLanguageStore, type Locale } from '@/stores/language.store';

/** Decorative abacus: five rods with beads; purely visual. */
export const Abacus = () => {
  const rods = [[1, 3], [0, 2], [1, 4], [0, 1], [1, 2]]; // [upper bead down?, lower beads up]
  return (
    <svg className="bm-auth-abacus" viewBox="0 0 300 220" aria-hidden="true">
      <rect x="6" y="6" width="288" height="208" rx="22" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="6" />
      <line x1="6" y1="78" x2="294" y2="78" stroke="currentColor" strokeOpacity=".35" strokeWidth="6" />
      {rods.map(([up, low], i) => {
        const x = 50 + i * 50;
        return (
          <g key={i}>
            <line x1={x} y1="12" x2={x} y2="208" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
            <ellipse cx={x} cy={up ? 62 : 32} rx="20" ry="11" fill="#fde68a" />
            {Array.from({ length: 4 }, (_, b) => (
              <ellipse key={b} cx={x} cy={b < low ? 96 + b * 24 : 124 + b * 24} rx="20" ry="11" fill={b < low ? '#fff' : 'currentColor'} fillOpacity={b < low ? 0.95 : 0.3} />
            ))}
          </g>
        );
      })}
    </svg>
  );
};

/** Shared frame for the sign-in and sign-up screens: brand panel on the left, form on the right (stacked on phones). */
export const AuthLayout = ({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) => {
  const { t } = useTranslation();
  const { locale, setLocale } = useLanguageStore();
  return (
    <div className="bm-auth">
      <aside className="bm-auth-brand">
        <Link to="/" className="bm-auth-logo" style={{ color: 'inherit' }}><span>B</span>BrightMinds</Link>
        <div className="bm-auth-pitch">
          <h2>{t('auth.brandTitle')}</h2>
          <p>{t('auth.brandText')}</p>
          <ul>
            {(['feature1', 'feature2', 'feature3'] as const).map((k) => <li key={k}><CheckCircleFilled />{t(`auth.${k}`)}</li>)}
          </ul>
        </div>
        <Abacus />
      </aside>
      <main className="bm-auth-main">
        <div className="bm-auth-top">
          <Link to="/" className="bm-auth-logo bm-auth-logo--compact"><span>B</span>BrightMinds</Link>
          <Select<Locale> value={locale} onChange={setLocale} variant="borderless" popupMatchSelectWidth={false} aria-label="Language"
            options={(['az', 'en', 'ru', 'tr'] as Locale[]).map((l) => ({ value: l, label: l.toUpperCase() }))} />
        </div>
        <div className="bm-auth-form">
          <h1>{title}</h1>
          {subtitle && <p className="bm-auth-sub">{subtitle}</p>}
          {children}
          {footer && <div className="bm-auth-footer">{footer}</div>}
        </div>
      </main>
    </div>
  );
};
