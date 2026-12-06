import { CheckCircleFilled, CloseCircleFilled, CompressOutlined, ExpandOutlined, ReloadOutlined, TrophyFilled } from '@ant-design/icons';
import { Button, InputNumber, Progress } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Countdown } from './Countdown';
import { FlashDisplay } from './FlashDisplay';
import type { useGroupSession } from '../hooks/useGroupSession';

type S = ReturnType<typeof useGroupSession>;

export const GroupRun = ({ s, onExit, fullscreen }: { s: S; onExit: () => void; fullscreen?: { isFull: boolean; toggle: () => void } }) => {
  const { t } = useTranslation();
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const session = s.session;
  const total = session?.examples.length ?? 1;
  // Reset typed answers only when a new example starts (a failed submit must keep them).
  useEffect(() => { setAnswers({}); }, [s.exampleIndex, s.session?.sessionId]);
  useEffect(() => { if (s.phase === 'answering') setTimeout(() => inputs.current[0]?.focus(), 50); }, [s.phase]);
  if (!session) return null;
  const students = session.students;
  const fb = s.feedback;
  const filled = students.filter((x) => answers[x.id] != null).length;

  return (
    <div className={`bm-run ${s.phase === 'countdown' || s.phase === 'showing' ? 'is-light' : ''}`}>
      <div className="bm-run-bar">
        <span className="bm-run-count">{Math.min(s.exampleIndex + 1, total)} / {total}</span>
        <Progress percent={Math.round(((s.exampleIndex + (fb ? 1 : 0)) / total) * 100)} showInfo={false} strokeColor="#a78bfa" trailColor="#ffffff22" style={{ flex: 1, margin: 0 }} />
        {fullscreen && <Button size="small" ghost onClick={fullscreen.toggle} icon={fullscreen.isFull ? <CompressOutlined /> : <ExpandOutlined />} aria-label="fullscreen" />}
        <Button size="small" ghost onClick={() => { s.cancel(); onExit(); }}>✕</Button>
      </div>

      <div className="bm-run-stage">
        {s.phase === 'starting' && <div className="bm-run-center"><h2>{t('training.ready')}</h2></div>}
        {s.phase === 'countdown' && (s.countdown ? <Countdown key={s.exampleIndex} endsAt={s.countdown.endsAt} totalMs={s.countdown.totalMs} /> : <div className="flash-stage" />)}
        {s.phase === 'showing' && <FlashDisplay frame={s.frame} config={session.config} />}

        {(s.phase === 'answering' || s.phase === 'checking') && (
          <div className="bm-run-panel">
            <h2>{t('group.enterAnswers')}</h2>
            <p className="bm-run-sub">{t('group.enterAnswersHint')} · {filled}/{students.length}</p>
            <div className="bm-answer-grid">
              {students.map((st, i) => (
                <label key={st.id} className="bm-answer-cell">
                  <span>{st.firstName} {st.lastName}</span>
                  <InputNumber ref={(el) => { inputs.current[i] = el; }} size="large" inputMode="numeric" controls={false} value={answers[st.id] ?? null}
                    onChange={(v) => setAnswers((a) => ({ ...a, [st.id]: typeof v === 'number' ? v : null }))}
                    onPressEnter={() => (i + 1 < students.length ? inputs.current[i + 1]?.focus() : s.submit(answers))} />
                </label>
              ))}
            </div>
            {s.error && <div className="bm-error">{s.error}</div>}
            <div className="bm-run-actions">
              <Button size="large" icon={<ReloadOutlined />} onClick={s.replay} disabled={s.phase === 'checking'}>{t('group.replay')}</Button>
              <Button size="large" type="primary" loading={s.phase === 'checking'} onClick={() => s.submit(answers)}>{t('group.check')}</Button>
            </div>
          </div>
        )}

        {s.phase === 'feedback' && fb && (
          <div className="bm-run-panel">
            <div className="bm-run-answer"><small>{t('group.correctAnswer')}</small>{fb.correctAnswer}</div>
            <div className="bm-answer-grid">
              {students.map((st) => (
                <div key={st.id} className={`bm-result-cell ${fb.perStudent[st.id] ? 'ok' : 'bad'}`}>
                  {fb.perStudent[st.id] ? <CheckCircleFilled /> : <CloseCircleFilled />}
                  <span>{st.firstName} {st.lastName}</span><b>{answers[st.id] ?? '—'}</b>
                </div>
              ))}
            </div>
            <div className="bm-run-actions"><Button size="large" type="primary" onClick={s.next}>{t('group.next')} →</Button></div>
          </div>
        )}

        {s.phase === 'finished' && fb?.summary && (
          <div className="bm-run-panel">
            <h2><TrophyFilled style={{ color: '#facc15' }} /> {t('training.finished')}</h2>
            <div className="bm-run-answer"><small>{t('group.correctAnswer')}</small>{fb.correctAnswer}</div>
            <ol className="bm-podium">
              {fb.summary.students.map((x, i) => (
                <li key={x.studentId}>
                  <span className="bm-place">{['🥇', '🥈', '🥉'][i] ?? i + 1}</span>
                  <span className="bm-podium-name">{x.name}</span>
                  <span>{x.correct}/{x.total} · {x.accuracy}%</span>
                  <b>+{x.points}</b>
                </li>
              ))}
            </ol>
            <div className="bm-run-actions"><Button size="large" type="primary" onClick={() => { s.cancel(); onExit(); }}>{t('group.done')}</Button></div>
          </div>
        )}
        {s.phase === 'error' && <div className="bm-run-center"><div className="bm-error">{s.error}</div><Button onClick={() => { s.cancel(); onExit(); }}>{t('group.done')}</Button></div>}
      </div>
    </div>
  );
};
