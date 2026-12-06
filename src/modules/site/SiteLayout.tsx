import { FacebookFilled, InstagramFilled, MailOutlined, MenuOutlined, PhoneOutlined, WhatsAppOutlined } from '@ant-design/icons';
import { Button, Drawer, Select } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useLanguageStore, type Locale } from '@/stores/language.store';
import { SITE } from './site.config';
import './site.css';

export const SITE_PAGES = [
  { to: '/', key: 'home' },
  { to: '/about', key: 'about' },
  { to: '/programs', key: 'programs' },
  { to: '/for-parents', key: 'parents' },
  { to: '/contact', key: 'contact' },
] as const;

export const Logo = () => <Link to="/" className="site-logo"><span>B</span>BrightMinds</Link>;

/** Public website frame: sticky header with navigation, language switch and sign-in, plus the footer. */
export const SiteLayout = () => {
  const { t } = useTranslation();
  const { pathname, hash } = useLocation();
  const { locale, setLocale } = useLanguageStore();
  const signedIn = useAuthStore((s) => s.signedIn && !!s.profile);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    setMenu(false);
    // "/programs#teachers" → that section, anything else → top of the page
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
  }, [pathname, hash]);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);

  const links = SITE_PAGES.map((p) => (
    <NavLink key={p.to} to={p.to} end className={({ isActive }) => `site-nav-link ${isActive ? 'is-active' : ''}`}>{t(`site.nav.${p.key}`)}</NavLink>
  ));
  const account = signedIn
    ? <Link to="/app"><Button>{t('site.nav.openApp')}</Button></Link>
    : <Link to="/login"><Button>{t('site.nav.login')}</Button></Link>;
  const lang = (
    <Select<Locale> value={locale} onChange={setLocale} variant="borderless" popupMatchSelectWidth={false} aria-label="Language"
      options={(['az', 'en', 'ru', 'tr'] as Locale[]).map((l) => ({ value: l, label: l.toUpperCase() }))} />
  );

  return (
    <div className="site">
      <header className="site-header">
        <div className="site-wrap site-header-row">
          <Logo />
          <nav className="site-nav" aria-label="Main">{links}</nav>
          <div className="site-header-actions">
            {lang}
            {account}
            <Link to="/contact" className="site-hide-sm"><Button type="primary" className="site-btn-grad">{t('site.nav.trial')}</Button></Link>
            <Button className="site-burger" type="text" icon={<MenuOutlined />} aria-label={t('site.nav.menu')} onClick={() => setMenu(true)} />
          </div>
        </div>
      </header>
      <Drawer open={menu} onClose={() => setMenu(false)} placement="right" width={280} title={<Logo />}>
        <nav className="site-drawer-nav">{links}</nav>
        <Link to="/contact"><Button type="primary" block size="large" className="site-btn-grad">{t('site.nav.trial')}</Button></Link>
      </Drawer>

      <main><Outlet /></main>

      <footer className="site-footer">
        <div className="site-wrap site-footer-grid">
          <div>
            <Logo />
            <p>{t('site.footer.tagline')}</p>
            <div className="site-social">
              {SITE.instagram && <a href={SITE.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><InstagramFilled /></a>}
              {SITE.facebook && <a href={SITE.facebook} target="_blank" rel="noreferrer" aria-label="Facebook"><FacebookFilled /></a>}
            </div>
          </div>
          <div>
            <h4>{t('site.footer.pages')}</h4>
            {SITE_PAGES.map((p) => <Link key={p.to} to={p.to}>{t(`site.nav.${p.key}`)}</Link>)}
          </div>
          <div>
            <h4>{t('site.footer.platform')}</h4>
            <Link to="/login">{t('site.nav.login')}</Link>
            <Link to="/register">{t('site.footer.registerParent')}</Link>
          </div>
          <div>
            <h4>{t('site.footer.contact')}</h4>
            {SITE.phone && <a href={`tel:${SITE.phone.replace(/\s/g, '')}`}><PhoneOutlined /> {SITE.phone}</a>}
            {SITE.whatsapp && <a href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noreferrer"><WhatsAppOutlined /> WhatsApp</a>}
            {SITE.email && <a href={`mailto:${SITE.email}`}><MailOutlined /> {SITE.email}</a>}
            <Link to="/contact">{t('site.nav.trial')}</Link>
          </div>
        </div>
        <div className="site-wrap site-footer-bottom">© {new Date().getFullYear()} BrightMinds. {t('site.footer.rights')}</div>
      </footer>
    </div>
  );
};

/** Gradient call-to-action band used at the bottom of most pages. */
export const CtaBand = ({ title, text, button, to = '/contact' }: { title: string; text: string; button: string; to?: string }) => (
  <section className="site-wrap">
    <div className="site-cta">
      <div><h2>{title}</h2><p>{text}</p></div>
      <Link to={to}><Button size="large" className="site-cta-btn">{button}</Button></Link>
    </div>
  </section>
);

/** Page hero for inner pages. */
export const PageIntro = ({ eyebrow, title, lead }: { eyebrow: string; title: string; lead: string }) => (
  <section className="site-intro">
    <div className="site-wrap">
      <span className="site-eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{lead}</p>
    </div>
  </section>
);
