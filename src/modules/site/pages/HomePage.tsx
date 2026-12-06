import {
  AimOutlined, ArrowRightOutlined, BarChartOutlined, BulbOutlined, CalendarOutlined, CheckCircleFilled, FileTextOutlined, FolderOpenOutlined,
  FormOutlined, SmileOutlined, ThunderboltOutlined, TrophyOutlined,
} from '@ant-design/icons';
import { Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Abacus } from '@/modules/auth/components/AuthLayout';
import { CtaBand } from '../SiteLayout';
import { ProgramCards } from './ProgramsPage';

const BENEFITS = [
  { key: 'focus', icon: <AimOutlined />, tone: '#5b4bdb' },
  { key: 'speed', icon: <ThunderboltOutlined />, tone: '#d97706' },
  { key: 'memory', icon: <BulbOutlined />, tone: '#db2777' },
  { key: 'confidence', icon: <SmileOutlined />, tone: '#16a34a' },
] as const;
const PLATFORM = [
  { key: 'trainer', icon: <ThunderboltOutlined />, tone: '#5b4bdb' },
  { key: 'homework', icon: <FormOutlined />, tone: '#0891b2' },
  { key: 'tournaments', icon: <TrophyOutlined />, tone: '#d97706' },
  { key: 'lessons', icon: <CalendarOutlined />, tone: '#7c3aed' },
  { key: 'reports', icon: <FileTextOutlined />, tone: '#db2777' },
  { key: 'materials', icon: <FolderOpenOutlined />, tone: '#16a34a' },
] as const;

export const HomePage = () => {
  const { t } = useTranslation();
  return (
    <>
      <section className="site-hero">
        <div className="site-wrap site-hero-grid">
          <div>
            <span className="site-eyebrow">{t('site.home.eyebrow')}</span>
            <h1>{t('site.home.title')} <em>{t('site.home.titleAccent')}</em></h1>
            <p className="site-hero-lead">{t('site.home.lead')}</p>
            <div className="site-hero-ctas">
              <Link to="/contact"><Button type="primary" className="site-btn-grad">{t('site.nav.trial')}</Button></Link>
              <Link to="/programs"><Button>{t('site.home.ctaPrograms')} <ArrowRightOutlined /></Button></Link>
            </div>
            <div className="site-hero-points">
              {(['point1', 'point2', 'point3'] as const).map((k) => <span key={k}><CheckCircleFilled />{t(`site.home.${k}`)}</span>)}
            </div>
          </div>
          <div className="site-hero-art" aria-hidden="true">
            <Abacus />
            <div className="site-float site-float--a"><span className="site-flash">+7 −3 +5</span></div>
            <div className="site-float site-float--b"><i><TrophyOutlined /></i><div>{t('site.home.chipTournament')}<small>{t('site.home.chipTournamentSub')}</small></div></div>
            <div className="site-float site-float--c"><i><BarChartOutlined /></i><div>{t('site.home.chipProgress')}<small>{t('site.home.chipProgressSub')}</small></div></div>
          </div>
        </div>
      </section>

      <section className="site-section site-section--tint">
        <div className="site-wrap">
          <div className="site-head"><h2>{t('site.home.benefitsTitle')}</h2><p>{t('site.home.benefitsLead')}</p></div>
          <div className="site-grid site-grid--4">
            {BENEFITS.map((b) => (
              <div key={b.key} className="site-card">
                <span className="site-icon" style={{ ['--tone' as string]: b.tone }}>{b.icon}</span>
                <h3>{t(`site.home.benefits.${b.key}.t`)}</h3>
                <p>{t(`site.home.benefits.${b.key}.d`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap">
          <div className="site-head"><h2>{t('site.home.programsTitle')}</h2><p>{t('site.home.programsLead')}</p></div>
          <ProgramCards audience="kids" compact teacherTile />
        </div>
      </section>

      <section className="site-section site-section--tint">
        <div className="site-wrap">
          <div className="site-head"><h2>{t('site.home.stepsTitle')}</h2><p>{t('site.home.stepsLead')}</p></div>
          <div className="site-grid site-grid--4 site-steps">
            {(['s1', 's2', 's3', 's4'] as const).map((k) => (
              <div key={k} className="site-step"><h3>{t(`site.home.steps.${k}.t`)}</h3><p>{t(`site.home.steps.${k}.d`)}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap">
          <div className="site-head"><h2>{t('site.home.platformTitle')}</h2><p>{t('site.home.platformLead')}</p></div>
          <div className="site-grid site-grid--3">
            {PLATFORM.map((p) => (
              <div key={p.key} className="site-card">
                <span className="site-icon" style={{ ['--tone' as string]: p.tone }}>{p.icon}</span>
                <h3>{t(`site.home.platform.${p.key}.t`)}</h3>
                <p>{t(`site.home.platform.${p.key}.d`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaBand title={t('site.home.ctaTitle')} text={t('site.home.ctaText')} button={t('site.nav.trial')} />
    </>
  );
};
