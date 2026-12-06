import { CheckCircleFilled, EyeOutlined, HeartOutlined, RiseOutlined, SafetyOutlined, TeamOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { CtaBand, PageIntro } from '../SiteLayout';

const VALUES = [
  { key: 'v1', icon: <HeartOutlined />, tone: '#db2777' },
  { key: 'v2', icon: <RiseOutlined />, tone: '#5b4bdb' },
  { key: 'v3', icon: <EyeOutlined />, tone: '#0891b2' },
  { key: 'v4', icon: <SafetyOutlined />, tone: '#16a34a' },
] as const;

export const AboutPage = () => {
  const { t } = useTranslation();
  const teacherPoints = t('site.about.teachersPoints', { returnObjects: true }) as string[];
  return (
    <>
      <PageIntro eyebrow={t('site.nav.about')} title={t('site.about.title')} lead={t('site.about.lead')} />

      <section className="site-section" style={{ paddingTop: 24 }}>
        <div className="site-wrap site-split">
          <div>
            <h2>{t('site.about.storyTitle')}</h2>
            <p>{t('site.about.story1')}</p>
            <p>{t('site.about.story2')}</p>
          </div>
          <div className="site-panel">
            {(['m1', 'm2', 'm3'] as const).map((k, i) => (
              <div key={k} className="site-panel-row">
                <span className="site-icon" style={{ ['--tone' as string]: ['#5b4bdb', '#7c3aed', '#c026d3'][i] }}>{i + 1}</span>
                <div><b>{t(`site.about.method.${k}.t`)}</b><small>{t(`site.about.method.${k}.d`)}</small></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section site-section--tint">
        <div className="site-wrap">
          <div className="site-head"><h2>{t('site.about.valuesTitle')}</h2><p>{t('site.about.valuesLead')}</p></div>
          <div className="site-grid site-grid--4">
            {VALUES.map((v) => (
              <div key={v.key} className="site-card">
                <span className="site-icon" style={{ ['--tone' as string]: v.tone }}>{v.icon}</span>
                <h3>{t(`site.about.values.${v.key}.t`)}</h3>
                <p>{t(`site.about.values.${v.key}.d`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap site-split">
          <div className="site-panel" style={{ placeItems: 'center', minHeight: 260, background: 'linear-gradient(135deg, #eef0ff, #fdf2f8)' }}>
            <TeamOutlined style={{ fontSize: 96, color: '#5b4bdb' }} />
          </div>
          <div>
            <h2>{t('site.about.teachersTitle')}</h2>
            <p>{t('site.about.teachersText')}</p>
            <ul className="site-checks">{teacherPoints.map((p) => <li key={p}><CheckCircleFilled />{p}</li>)}</ul>
          </div>
        </div>
      </section>

      <CtaBand title={t('site.about.ctaTitle')} text={t('site.about.ctaText')} button={t('site.nav.trial')} />
    </>
  );
};
