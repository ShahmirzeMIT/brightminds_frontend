import {
  BellOutlined, CameraOutlined, CheckCircleFilled, CheckSquareOutlined, LineChartOutlined, UsergroupAddOutlined, WalletOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { CtaBand, PageIntro } from '../SiteLayout';

const FEATURES = [
  { key: 'progress', icon: <LineChartOutlined />, tone: '#5b4bdb' },
  { key: 'reports', icon: <CameraOutlined />, tone: '#db2777' },
  { key: 'attendance', icon: <CheckSquareOutlined />, tone: '#16a34a' },
  { key: 'payments', icon: <WalletOutlined />, tone: '#d97706' },
  { key: 'notifications', icon: <BellOutlined />, tone: '#0891b2' },
  { key: 'children', icon: <UsergroupAddOutlined />, tone: '#7c3aed' },
] as const;

/** Illustrative preview of the parent panel (sample bars, no real data). */
const PanelPreview = () => {
  const { t } = useTranslation();
  return (
    <div className="site-panel" aria-hidden="true">
      {[{ k: 'speed', v: 78, tone: '#5b4bdb', icon: <LineChartOutlined /> }, { k: 'accuracy', v: 92, tone: '#16a34a', icon: <CheckSquareOutlined /> }, { k: 'homework', v: 65, tone: '#db2777', icon: <CameraOutlined /> }].map((r) => (
        <div key={r.k} className="site-panel-row">
          <span className="site-icon" style={{ ['--tone' as string]: r.tone }}>{r.icon}</span>
          <div style={{ flex: 1 }}><b>{t(`site.parents.preview.${r.k}`)}</b><div className="site-bar"><i style={{ width: `${r.v}%` }} /></div></div>
        </div>
      ))}
      <div className="site-panel-row">
        <span className="site-icon" style={{ ['--tone' as string]: '#0891b2' }}><BellOutlined /></span>
        <div><b>{t('site.parents.preview.reportTitle')}</b><small>{t('site.parents.preview.reportText')}</small></div>
      </div>
    </div>
  );
};

export const ParentsPage = () => {
  const { t } = useTranslation();
  const account = t('site.parents.accountPoints', { returnObjects: true }) as string[];
  return (
    <>
      <PageIntro eyebrow={t('site.nav.parents')} title={t('site.parents.title')} lead={t('site.parents.lead')} />

      <section className="site-wrap" style={{ paddingBottom: 80 }}>
        <div className="site-grid site-grid--3">
          {FEATURES.map((f) => (
            <div key={f.key} className="site-card">
              <span className="site-icon" style={{ ['--tone' as string]: f.tone }}>{f.icon}</span>
              <h3>{t(`site.parents.features.${f.key}.t`)}</h3>
              <p>{t(`site.parents.features.${f.key}.d`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="site-section site-section--tint">
        <div className="site-wrap site-split">
          <div>
            <h2>{t('site.parents.accountTitle')}</h2>
            <p>{t('site.parents.accountText')}</p>
            <ul className="site-checks">{account.map((p) => <li key={p}><CheckCircleFilled />{p}</li>)}</ul>
          </div>
          <PanelPreview />
        </div>
      </section>

      <div style={{ height: 80 }} />
      <CtaBand title={t('site.parents.ctaTitle')} text={t('site.parents.ctaText')} button={t('site.parents.register')} to="/register" />
    </>
  );
};
