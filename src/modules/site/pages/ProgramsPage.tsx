import { ArrowRightOutlined, CheckOutlined, DesktopOutlined, HomeOutlined, ReadOutlined, TeamOutlined } from '@ant-design/icons';
import { Button, Collapse } from 'antd';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CtaBand, PageIntro } from '../SiteLayout';
import { configAges, PROGRAMS, type Program, type ProgramContent } from '../programs';

export const programStyle = (p: Program) => ({ ['--pg-from' as string]: p.from, ['--pg-to' as string]: p.to }) as CSSProperties;

/** Texts of one programme from the catalog (site.catalog.<key>). */
export const useProgramContent = () => {
  const { t } = useTranslation();
  return (p: Program) => t(`site.catalog.${p.key}`, { returnObjects: true }) as ProgramContent;
};

const ProgramCard = ({ program, compact }: { program: Program; compact: boolean }) => {
  const { t } = useTranslation();
  const c = useProgramContent()(program);
  const ages = configAges(program.key);
  return (
    <article className="site-program" style={programStyle(program)}>
      <div className="site-program-tags">
        {ages && <span>{t('site.programs.ages', { ages })}</span>}
        <span>{c.tag}</span>
      </div>
      <h3>{c.name}</h3>
      <p>{c.summary}</p>
      {!compact && <ul>{c.highlights.map((h) => <li key={h}><CheckOutlined />{h}</li>)}</ul>}
      <Link to={`/programs/${program.slug}`}><Button size="large">{t('site.programs.more')} <ArrowRightOutlined /></Button></Link>
      <span className="site-program-big" aria-hidden="true">{program.symbol}</span>
    </article>
  );
};

/**
 * Programme cards. `audience` limits them to children's or teachers' programmes.
 * `compact` leaves out the highlights; `teacherTile` (home page) adds a tile leading to teacher training.
 */
export const ProgramCards = ({ audience, compact = false, exclude, teacherTile = false }: {
  audience?: Program['audience']; compact?: boolean; exclude?: Program['key']; teacherTile?: boolean;
}) => {
  const { t } = useTranslation();
  const list = PROGRAMS.filter((p) => (!audience || p.audience === audience) && p.key !== exclude);
  return (
    <div className="site-programs">
      {list.map((p) => <ProgramCard key={p.key} program={p} compact={compact} />)}
      {teacherTile && (
        <Link to="/programs#teachers" className="site-program site-program--more">
          <span className="site-icon"><ReadOutlined /></span>
          <h3>{t('site.programs.teachersTitle')}</h3>
          <p>{t('site.programs.teachersLead')}</p>
          <span className="site-program-more-link">{t('site.programs.more')} <ArrowRightOutlined /></span>
        </Link>
      )}
    </div>
  );
};

const FORMATS = [
  { key: 'online', icon: <DesktopOutlined />, tone: '#0891b2' },
  { key: 'class', icon: <HomeOutlined />, tone: '#7c3aed' },
  { key: 'groups', icon: <TeamOutlined />, tone: '#d97706' },
] as const;

export const ProgramsPage = () => {
  const { t } = useTranslation();
  const faq = t('site.programs.faq', { returnObjects: true }) as { q: string; a: string }[];
  return (
    <>
      <PageIntro eyebrow={t('site.nav.programs')} title={t('site.programs.title')} lead={t('site.programs.lead')} />
      <section className="site-wrap" style={{ paddingBottom: 80 }}>
        <div className="site-head"><h2>{t('site.programs.kidsTitle')}</h2><p>{t('site.programs.kidsLead')}</p></div>
        <ProgramCards audience="kids" />
      </section>

      <section id="teachers" className="site-section site-section--tint">
        <div className="site-wrap">
          <div className="site-head"><h2>{t('site.programs.teachersTitle')}</h2><p>{t('site.programs.teachersLead')}</p></div>
          <ProgramCards audience="teachers" />
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap">
          <div className="site-head"><h2>{t('site.programs.formatTitle')}</h2><p>{t('site.programs.formatLead')}</p></div>
          <div className="site-grid site-grid--3">
            {FORMATS.map((f) => (
              <div key={f.key} className="site-card">
                <span className="site-icon" style={{ ['--tone' as string]: f.tone }}>{f.icon}</span>
                <h3>{t(`site.programs.format.${f.key}.t`)}</h3>
                <p>{t(`site.programs.format.${f.key}.d`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section site-section--tint">
        <div className="site-wrap">
          <div className="site-head"><h2>{t('site.programs.faqTitle')}</h2></div>
          <div className="site-faq">
            <Collapse bordered={false} expandIconPosition="end" items={faq.map((f, i) => ({ key: i, label: f.q, children: <p>{f.a}</p> }))} />
          </div>
        </div>
      </section>

      <div style={{ paddingTop: 80 }}>
        <CtaBand title={t('site.programs.ctaTitle')} text={t('site.programs.ctaText')} button={t('site.nav.trial')} />
      </div>
    </>
  );
};
