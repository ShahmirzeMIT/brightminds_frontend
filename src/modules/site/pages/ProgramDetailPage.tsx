import { ArrowLeftOutlined, BulbOutlined, CheckOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useParams } from 'react-router-dom';
import { CtaBand } from '../SiteLayout';
import { configAges, programBySlug, type ProgramBlock } from '../programs';
import { ProgramCards, programStyle, useProgramContent } from './ProgramsPage';

const Head = ({ title, lead }: { title?: string; lead?: string }) =>
  title ? <div className="site-head"><h2>{title}</h2>{lead && <p>{lead}</p>}</div> : null;

/** One content block of a programme page; the catalog JSON decides which blocks a programme has. */
const Block = ({ block }: { block: ProgramBlock }) => {
  const { t } = useTranslation();
  switch (block.type) {
    case 'cards':
      return (
        <>
          <Head title={block.title} lead={block.lead} />
          <div className="site-pd-cards">
            {block.items.map((c) => <div key={c.t} className="site-card"><h3>{c.t}</h3><p>{c.d}</p></div>)}
          </div>
        </>
      );
    case 'table':
      return (
        <>
          <Head title={block.title} lead={block.lead} />
          <dl className="site-pd-table">
            {block.items.map((r) => <Fragment key={r.k}><dt>{r.k}</dt><dd>{r.v}</dd></Fragment>)}
          </dl>
        </>
      );
    case 'facts':
      return (
        <>
          <Head title={block.title} lead={block.lead} />
          <div className="site-pd-facts">
            {block.items.map((r) => <div key={r.k}><small>{r.k}</small><b>{r.v}</b></div>)}
          </div>
        </>
      );
    case 'list':
      return (
        <>
          <Head title={block.title} lead={block.lead} />
          <ul className="site-pd-list">{block.items.map((i) => <li key={i}><CheckOutlined />{i}</li>)}</ul>
        </>
      );
    case 'steps':
      return (
        <>
          <Head title={block.title} lead={block.lead} />
          <ol className="site-pd-steps">{block.items.map((i) => <li key={i}>{i}</li>)}</ol>
        </>
      );
    case 'curriculum': {
      let week = 0; // weeks are numbered across months
      return (
        <>
          <Head title={block.title} />
          {block.months.map((m) => (
            <div key={m.t} className="site-pd-month">
              <h3>{m.t}</h3>
              <div className="site-pd-weeks">
                {m.weeks.map((w) => {
                  week += 1;
                  return (
                    <div key={w.t} className="site-pd-week">
                      <span>{t('site.programs.week', { n: week })}</span>
                      <h4>{w.t}</h4>
                      <ul>{w.items.map((i) => <li key={i}>{i}</li>)}</ul>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </>
      );
    }
    case 'note':
      return (
        <div className="site-pd-note">
          <BulbOutlined />
          <div>
            {block.title && <h3>{block.title}</h3>}
            <p>{block.text}</p>
            {block.formula && <p className="site-pd-formula">{block.formula}</p>}
          </div>
        </div>
      );
  }
};

export const ProgramDetailPage = () => {
  const { t } = useTranslation();
  const { slug } = useParams();
  const content = useProgramContent();
  const program = programBySlug(slug);
  if (!program) return <Navigate to="/programs" replace />;

  const c = content(program);
  const ages = configAges(program.key);
  const teachers = program.audience === 'teachers';
  const enroll = `/contact?program=${program.key}`;
  return (
    <>
      <section className="site-pd-hero" style={programStyle(program)}>
        <div className="site-wrap">
          <Link to="/programs" className="site-pd-back"><ArrowLeftOutlined /> {t('site.programs.all')}</Link>
          <div className="site-program-tags">
            <span>{t(`site.programs.audience.${program.audience}`)}</span>
            {ages && <span>{t('site.programs.ages', { ages })}</span>}
            <span>{c.tag}</span>
          </div>
          <h1>{c.name}</h1>
          {c.headline && <p className="site-pd-headline">{c.headline}</p>}
          <Link to={enroll}><Button size="large" className="site-cta-btn">{t(teachers ? 'site.programs.enrollTeacher' : 'site.nav.trial')}</Button></Link>
          <span className="site-program-big" aria-hidden="true">{program.symbol}</span>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap site-pd-intro">{c.intro.map((p) => <p key={p}>{p}</p>)}</div>
      </section>

      {c.blocks.map((b, i) => (
        <section key={i} className={`site-section site-pd-section ${i % 2 === 0 ? 'site-section--tint' : ''}`}>
          <div className="site-wrap"><Block block={b} /></div>
        </section>
      ))}

      <section className="site-section">
        <div className="site-wrap">
          <div className="site-head"><h2>{t(teachers ? 'site.programs.teachersTitle' : 'site.programs.kidsTitle')}</h2></div>
          <ProgramCards audience={program.audience} exclude={program.key} compact />
        </div>
      </section>

      <CtaBand
        title={t(teachers ? 'site.programs.teacherCtaTitle' : 'site.home.ctaTitle')}
        text={t(teachers ? 'site.programs.teacherCtaText' : 'site.programs.ctaText')}
        button={t(teachers ? 'site.programs.enrollTeacher' : 'site.nav.trial')} to={enroll} />
    </>
  );
};
