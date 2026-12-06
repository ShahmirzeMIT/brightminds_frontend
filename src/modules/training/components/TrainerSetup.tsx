import {
  AimOutlined, AppstoreOutlined, CalculatorOutlined, ClockCircleOutlined, NumberOutlined,
  SettingOutlined, TeamOutlined, ThunderboltOutlined, UserOutlined,
} from '@ant-design/icons';
import { Button, Segmented, Select, Slider, Switch, Tabs, Tag, Tooltip } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { FIVE_LAWS, TEN_LAWS, lawFormula, type Group, type LawSelection, type Student, type TrainingConfig } from '@brightminds/shared';

/** Homework or a tournament attempt: the run uses this task's settings, not the trainer's. */
export interface FixedTask { kind: 'assignment' | 'tournament'; id: string; title: string; note?: string; config: TrainingConfig }
import { useTrainingStore } from '@/stores/training.store';
import { GAUGE_MAX, GAUGE_MIN, SpeedGauge, zoneColor } from './SpeedGauge';

const sec = (ms: number) => +(ms / 1000).toFixed(2);

/** Same formula the backend uses for its per-session time budget. */
export const estimateMs = (c: TrainingConfig) => {
  const frames = c.operation === 'addsub' ? c.count : 2;
  return c.examples * (c.startPauseMs + frames * c.intervalMs + c.answerPauseSec * 1000 + c.resultPauseMs);
};

const Card = ({ title, icon, children, className = '' }: { title: string; icon: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`bm-card ${className}`}>
    <h3 className="bm-card-title"><span className="bm-card-icon">{icon}</span>{title}</h3>
    {children}
  </section>
);

const Field = ({ label, value, children }: { label: string; value?: ReactNode; children: ReactNode }) => (
  <div className="bm-field">
    <div className="bm-field-head"><span>{label}</span>{value !== undefined && <span className="bm-pill">{value}</span>}</div>
    {children}
  </div>
);

const Toggle = ({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <label className="bm-toggle">
    <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
    <Switch checked={checked} onChange={onChange} />
  </label>
);

/**
 * «Законы на 5 / 10» multi-select, same behaviour as the reference trainer:
 * "Any" and specific laws exclude each other; empty = without these laws.
 */
const LawPicker = ({ kind, label, anyLabel, noneLabel, value, onChange }: {
  kind: 'five' | 'ten'; label: string; anyLabel: string; noneLabel: string; value: LawSelection | 'allow' | 'forbid'; onChange: (v: LawSelection) => void;
}) => {
  const sel: LawSelection = value === 'allow' ? 'any' : value === 'forbid' ? [] : value; // legacy saved configs
  const tokens = sel === 'any' ? ['any'] : sel.map(String);
  const codes = kind === 'five' ? FIVE_LAWS : TEN_LAWS;
  const change = (next: string[]) => {
    const added = next.find((x) => !tokens.includes(x));
    if (added === 'any') return onChange('any');
    onChange(next.filter((x) => x !== 'any').map(Number));
  };
  return (
    <div className="bm-field">
      <div className="bm-field-head">
        <span>{label}</span>
        <Button size="small" type={tokens.length ? 'default' : 'primary'} ghost={!tokens.length} onClick={() => onChange([])}>{noneLabel}</Button>
      </div>
      <Select mode="multiple" size="large" className="w-full" allowClear value={tokens} onChange={change} placeholder={noneLabel}
        optionFilterProp="label" maxTagCount="responsive"
        options={[{ value: 'any', label: anyLabel }, ...codes.map((code) => ({ value: String(code), label: lawFormula(kind, code) }))]} />
    </div>
  );
};

export type TrainMode = 'individual' | 'group';
interface Props {
  students: Student[] | undefined;
  studentsLoading: boolean;
  onStart: () => void;
  error?: string | null;
  mode: TrainMode;
  onModeChange: (m: TrainMode) => void;
  canGroup: boolean;            // teachers and admins only
  groups?: Group[];
  groupId?: string;
  onGroupChange: (id: string) => void;
  assignment?: FixedTask | null; // homework or a tournament: settings are fixed by the teacher
  onClearAssignment?: () => void;
  selfStudent?: boolean;          // signed in as the student: no picker, trains as themselves
}

export const TrainerSetup = ({ students, studentsLoading, onStart, error, mode, onModeChange, canGroup, groups, groupId, onGroupChange, assignment, onClearAssignment, selfStudent }: Props) => {
  const { t } = useTranslation();
  const { config: stored, setConfig, selectedStudentId, selectStudent, resetConfig } = useTrainingStore();
  const c = assignment?.config ?? stored;
  const est = Math.round(estimateMs(c) / 1000);
  const group = groups?.find((g) => g.id === groupId);
  const ready = mode === 'group' ? !!group?.studentIds.length : !!selectedStudentId;
  const hasStudents = !!students?.length;
  const isAddSub = c.operation === 'addsub';

  const calc = (
    <div className="bm-calc">
      <Field label={t('trainer.examplesCount')} value={c.examples}>
        <Slider min={1} max={40} value={c.examples} onChange={(v) => setConfig({ examples: v })} marks={{ 1: '1', 10: '10', 20: '20', 30: '30', 40: '40' }} />
      </Field>

      <Segmented block size="large" className="bm-ops" value={c.operation} onChange={(v) => setConfig({ operation: v as TrainingConfig['operation'] })}
        options={[
          { value: 'addsub', label: <span className="bm-op"><b>±</b>{t('training.addsub')}</span> },
          { value: 'multiply', label: <span className="bm-op"><b>×</b>{t('training.multiply')}</span> },
          { value: 'divide', label: <span className="bm-op"><b>÷</b>{t('training.divide')}</span> },
        ]} />

      <div className="bm-grid-2">
        <div className="bm-modes">
          {isAddSub ? (
            <>
              <div className="bm-mode is-active">
                <div className="bm-mode-head"><span className="bm-dot" />{t('trainer.laws')}</div>
                <LawPicker kind="five" label={t('trainer.lawsFive')} noneLabel={t('trainer.noLawsFive')} anyLabel={t('trainer.anyLaw')}
                  value={c.lawsFive} onChange={(v) => setConfig({ lawsFive: v })} />
                <LawPicker kind="ten" label={t('trainer.lawsTen')} noneLabel={t('trainer.noLawsTen')} anyLabel={t('trainer.anyLaw')}
                  value={c.lawsTen} onChange={(v) => setConfig({ lawsTen: v })} />
                <Toggle label={t('training.negative')} checked={c.allowNegativeResult} onChange={(v) => setConfig({ allowNegativeResult: v })} />
              </div>
              <div className="bm-mode is-disabled"><div className="bm-mode-head"><span className="bm-dot" />{t('trainer.movements')}<Tag>{t('trainer.soon')}</Tag></div></div>
              <div className="bm-mode is-disabled"><div className="bm-mode-head"><span className="bm-dot" />{t('trainer.abacusShow')}<Tag color="magenta">{t('trainer.new')}</Tag><Tag>{t('trainer.soon')}</Tag></div></div>
            </>
          ) : (
            <div className="bm-mode is-active"><div className="bm-mode-head"><span className="bm-dot" />{c.operation === 'multiply' ? t('training.multiply') : t('training.divide')}</div>
              <p className="bm-muted">{t('trainer.twoNumbersHint')}</p></div>
          )}
        </div>
        <div>
          {isAddSub && (
            <Field label={t('trainer.numbersInExample')} value={c.count}>
              <Slider min={2} max={20} value={c.count} onChange={(v) => setConfig({ count: v })} marks={{ 2: '2', 5: '5', 10: '10', 15: '15', 20: '20' }} />
            </Field>
          )}
          <Field label={t('trainer.digits')}>
            <Segmented block size="large" value={c.digits} onChange={(v) => setConfig({ digits: v as number })}
              options={[1, 2, 3].map((d) => ({ value: d, label: <span className="bm-digits"><b>{d}</b><small>{'9'.repeat(d)}</small></span> }))} />
          </Field>
        </div>
      </div>
    </div>
  );

  const speed = (
    <div className="bm-grid-2">
      <Field label={t('trainer.startPause')} value={`${sec(c.startPauseMs)} ${t('trainer.s')}`}>
        <Slider min={0} max={10000} step={100} value={c.startPauseMs} onChange={(v) => setConfig({ startPauseMs: v })} tooltip={{ formatter: (v) => `${sec(v ?? 0)} ${t('trainer.s')}` }} />
      </Field>
      <Field label={t('trainer.answerPause')} value={`${c.answerPauseSec} ${t('trainer.s')}`}>
        <Slider min={3} max={120} value={c.answerPauseSec} onChange={(v) => setConfig({ answerPauseSec: v })} />
      </Field>
      <Field label={t('trainer.resultPause')} value={`${sec(c.resultPauseMs)} ${t('trainer.s')}`}>
        <Slider min={0} max={10000} step={100} value={c.resultPauseMs} onChange={(v) => setConfig({ resultPauseMs: v })} tooltip={{ formatter: (v) => `${sec(v ?? 0)} ${t('trainer.s')}` }} />
      </Field>
    </div>
  );

  const display = (
    <div className="bm-grid-2">
      <div>
        <Toggle label={t('training.randomColor')} checked={c.randomColor} onChange={(v) => setConfig({ randomColor: v })} />
        <Toggle label={t('training.randomFont')} checked={c.randomFont} onChange={(v) => setConfig({ randomFont: v })} />
        <Toggle label={t('trainer.hideResult')} hint={t('trainer.hideResultHint')} checked={c.hideResult} onChange={(v) => setConfig({ hideResult: v })} />
      </div>
      <div>
        <Field label={t('training.fontSize')} value={`${c.fontSize}px`}>
          <Slider min={24} max={320} step={4} value={c.fontSize} onChange={(v) => setConfig({ fontSize: v })} />
        </Field>
        <div className="bm-preview"><span style={{ fontSize: Math.min(c.fontSize, 140) }}>27</span></div>
      </div>
    </div>
  );

  return (
    <div className="bm-setup">
      <div className="bm-top">
        <Card title={t('trainer.method')} icon={<UserOutlined />}>
          <div className={`bm-option ${mode === 'individual' ? 'is-active' : ''}`} onClick={() => onModeChange('individual')} role="radio" aria-checked={mode === 'individual'}>
            <div className="bm-option-head"><span className="bm-radio" /><b>{t('trainer.individual')}</b></div>
            {mode === 'individual' && <>
              <p className="bm-muted">{t('trainer.individualHint')}</p>
              {selfStudent ? (
                <div className="bm-self"><span className="bm-kid-avatar lg">{students?.[0]?.firstName?.[0] ?? '…'}</span><b>{students?.[0] ? `${students[0].firstName} ${students[0].lastName}` : ''}</b></div>
              ) : hasStudents || studentsLoading ? (
                <Select size="large" className="w-full" suffixIcon={<UserOutlined />} placeholder={t('trainer.pickStudent')}
                  loading={studentsLoading} value={selectedStudentId ?? undefined} onChange={selectStudent}
                  options={students?.map((x) => ({ value: x.id, label: `${x.firstName} ${x.lastName}` }))} />
              ) : (
                <Link to="/app/students"><Button block>{t('trainer.addStudent')}</Button></Link>
              )}
            </>}
          </div>
          {canGroup && !assignment ? (
            <div className={`bm-option ${mode === 'group' ? 'is-active' : ''}`} onClick={() => onModeChange('group')} role="radio" aria-checked={mode === 'group'}>
              <div className="bm-option-head"><span className="bm-radio" /><TeamOutlined /><b>{t('trainer.group')}</b></div>
              {mode === 'group' && <>
                <p className="bm-muted">{t('group.modeHint')}</p>
                <Select size="large" className="w-full" placeholder={t('group.pickGroup')} value={groupId} onChange={onGroupChange}
                  options={groups?.map((g) => ({ value: g.id, label: `${g.name} · ${g.studentIds.length} ${t('group.studentsShort')}` }))} />
                {group && !group.studentIds.length && <p className="bm-muted">{t('group.emptyGroup')}</p>}
              </>}
            </div>
          ) : !assignment && !selfStudent && (
            <Tooltip title={t('group.teachersOnly')}>
              <div className="bm-option is-disabled">
                <div className="bm-option-head"><span className="bm-radio" /><TeamOutlined /><b>{t('trainer.group')}</b></div>
              </div>
            </Tooltip>
          )}
        </Card>

        <Card title={t('trainer.pauseTitle')} icon={<ThunderboltOutlined />}>
          <div className="bm-speed-value" style={{ color: zoneColor(c.intervalMs) === '#dcd8fb' ? '#6d5dfc' : zoneColor(c.intervalMs) }}>
            {sec(c.intervalMs)}<small> {t('trainer.s')}</small>
          </div>
          <SpeedGauge value={c.intervalMs} />
          <Slider reverse disabled={!!assignment} min={GAUGE_MIN} max={GAUGE_MAX} step={50} value={c.intervalMs} onChange={(v) => setConfig({ intervalMs: v })}
            tooltip={{ formatter: (v) => `${sec(v ?? 0)} ${t('trainer.s')}` }} />
          <div className="bm-speed-legend"><span>🐢 {t('trainer.slow')}</span><span>{t('trainer.fast')} 🚀</span></div>
        </Card>

        <Card title={t('trainer.stats')} icon={<ClockCircleOutlined />}>
          <div className="bm-est-label">{t('trainer.estTime')}</div>
          <div className="bm-est">{Math.floor(est / 60)}<small> {t('trainer.min')}</small> {est % 60}<small> {t('trainer.s')}</small></div>
          <div className="bm-chips">
            <div><AimOutlined /><b>{c.examples}</b><span>{t('trainer.examplesShort')}</span></div>
            <div><NumberOutlined /><b>{isAddSub ? c.count : 2}</b><span>{t('trainer.numbersShort')}</span></div>
            <div><CalculatorOutlined /><b>{c.digits}</b><span>{t('trainer.digitsShort')}</span></div>
          </div>
          {!assignment && <Button type="link" size="small" onClick={resetConfig} className="bm-reset">{t('trainer.reset')}</Button>}
        </Card>
      </div>

      {assignment ? (
        <div className="bm-card bm-assignment-banner">
          <div><Tag color={assignment.kind === 'tournament' ? 'gold' : 'purple'}>{assignment.kind === 'tournament' ? `🏆 ${t('tour.badge')}` : t('assign.homework')}</Tag><h3>{assignment.title}</h3>
            {assignment.note && <p className="bm-muted">{assignment.note}</p>}
            <p className="bm-muted">{t('assign.fixedSettings')}</p></div>
          {onClearAssignment && <Button onClick={onClearAssignment}>{t('assign.freeTraining')}</Button>}
        </div>
      ) : (
      <div className="bm-card bm-settings">
        <Tabs size="large" items={[
          { key: 'calc', label: <span><CalculatorOutlined /> {t('trainer.sections.calc')}</span>, children: calc },
          { key: 'speed', label: <span><ThunderboltOutlined /> {t('trainer.sections.speed')}</span>, children: speed },
          { key: 'display', label: <span><SettingOutlined /> {t('trainer.sections.display')}</span>, children: display },
        ]} />
      </div>
      )}

      {error && <div className="bm-error">{error}</div>}
      <div className="bm-launch">
        <Button type="primary" size="large" className="bm-launch-btn" disabled={!ready} onClick={onStart} icon={<ThunderboltOutlined />}>
          {t('trainer.start')}
        </Button>
        {!ready && <div className="bm-muted">{mode === 'group' ? t('group.pickGroupFirst') : t('trainer.pickStudentFirst')}</div>}
      </div>
    </div>
  );
};

export const GamesPlaceholder = () => {
  const { t } = useTranslation();
  return <div className="bm-card bm-empty"><AppstoreOutlined style={{ fontSize: 40 }} /><h3>{t('trainer.gamesSoon')}</h3><p className="bm-muted">{t('trainer.gamesSoonHint')}</p></div>;
};
