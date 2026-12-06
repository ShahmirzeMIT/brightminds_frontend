import { useQuery } from '@tanstack/react-query';
import { CompressOutlined, ExpandOutlined } from '@ant-design/icons';
import { Button, Card, Empty, InputNumber, Progress, Table, Tabs, Tag } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { useStudents } from '@/modules/students/hooks/useStudents';
import { useGroups, useStudentAssignments, useTournament } from '@/services/school/api';
import { useAuthStore } from '@/stores/auth.store';
import { useLanguageStore } from '@/stores/language.store';
import { useTrainingStore } from '@/stores/training.store';
import { Countdown } from '../components/Countdown';
import { FlashDisplay } from '../components/FlashDisplay';
import { GroupRun } from '../components/GroupRun';
import { GamesPlaceholder, TrainerSetup, type FixedTask, type TrainMode } from '../components/TrainerSetup';
import { useFlashSession } from '../hooks/useFlashSession';
import { useGroupSession } from '../hooks/useGroupSession';
import { enterFullscreen, useRunFullscreen } from '../hooks/useFullscreen';
import { trainingApi } from '../services/training.service';

export const TrainingPage = () => {
  const { t } = useTranslation();
  const locale = useLanguageStore((s) => s.locale);
  const role = useAuthStore((s) => s.profile?.role);
  const canGroup = role === 'TEACHER' || role === 'ADMIN' || role === 'SUPER_ADMIN';
  const { selectedStudentId, selectStudent } = useTrainingStore();
  const [params, setParams] = useSearchParams();
  const [mode, setMode] = useState<TrainMode>(params.get('group') && canGroup ? 'group' : 'individual');
  const [groupId, setGroupId] = useState<string | undefined>(params.get('group') ?? undefined);
  const [tab, setTab] = useState('training');
  const [answer, setAnswer] = useState<number | null>(null);

  const students = useStudents(1, 100);
  const groups = useGroups(canGroup);
  const s = useFlashSession(locale);
  const g = useGroupSession(locale);

  // ?assignment=…&student=… opens homework with the teacher's fixed settings.
  const assignmentId = params.get('assignment');
  const assignments = useStudentAssignments(assignmentId ? (params.get('student') ?? selectedStudentId) : null);
  const hw = assignmentId ? assignments.data?.find((a) => a.id === assignmentId) ?? null : null;
  // ?tournament=…&student=… opens a tournament attempt the same way.
  const tournamentId = params.get('tournament');
  const tour = useTournament(tournamentId);
  const assignment: FixedTask | null = hw ? { kind: 'assignment', id: hw.id, title: hw.title, note: hw.note, config: hw.config }
    : tour.data ? { kind: 'tournament', id: tour.data.id, title: tour.data.title, note: tour.data.description, config: tour.data.config } : null;
  const fixedRef = assignment ? (assignment.kind === 'tournament' ? { tournamentId: assignment.id } : { assignmentId: assignment.id }) : undefined;
  const clearAssignment = () => { params.delete('assignment'); params.delete('tournament'); setParams(params, { replace: true }); };

  useEffect(() => { const sid = params.get('student'); if (sid) selectStudent(sid); }, [params, selectStudent]);
  // Pre-select the first child so the trainer is one click away.
  useEffect(() => {
    const items = students.data?.items;
    if (items?.length && !items.some((x) => x.id === selectedStudentId)) selectStudent(items[0].id);
  }, [students.data, selectedStudentId, selectStudent]);
  useEffect(() => { if (!groupId && groups.data?.length) setGroupId(groups.data[0].id); }, [groups.data, groupId]);

  const history = useQuery({ queryKey: ['results', selectedStudentId], enabled: !!selectedStudentId, queryFn: () => trainingApi.results(selectedStudentId!, 1, 10) });

  const running = !['idle', 'error'].includes(s.phase);
  const fs = useRunFullscreen(running || g.phase !== 'idle');

  if (g.phase !== 'idle') return <GroupRun s={g} onExit={() => undefined} fullscreen={fs} />;

  if (running) {
    const total = s.session?.examples.length ?? 1;
    const submit = () => { s.submit(answer); setAnswer(null); };
    return (
      <div className={`bm-run ${s.phase === 'countdown' || s.phase === 'showing' ? 'is-light' : ''}`}>
        <div className="bm-run-bar">
          <span className="bm-run-count">{Math.min(s.exampleIndex + 1, total)} / {total}</span>
          <Progress percent={Math.round((s.exampleIndex / total) * 100)} showInfo={false} strokeColor="#a78bfa" trailColor="#ffffff22" style={{ flex: 1, margin: 0 }} />
          <Button size="small" ghost onClick={fs.toggle} icon={fs.isFull ? <CompressOutlined /> : <ExpandOutlined />} aria-label="fullscreen" />
          <Button size="small" ghost onClick={s.cancel}>✕</Button>
        </div>
        <div className="bm-run-stage">
          {s.phase === 'starting' && <div className="bm-run-center"><h2>{t('training.ready')}</h2></div>}
          {s.phase === 'countdown' && (s.countdown ? <Countdown key={s.exampleIndex} endsAt={s.countdown.endsAt} totalMs={s.countdown.totalMs} /> : <div className="flash-stage" />)}
          {s.phase === 'showing' && s.session && <FlashDisplay frame={s.frame} config={s.session.config} />}
          {s.phase === 'answering' && (
            <div className="bm-run-center">
              <h2>{t('training.answer')} · {s.secondsLeft}s</h2>
              <InputNumber autoFocus size="large" inputMode="numeric" controls={false} value={answer} onChange={(v) => setAnswer(typeof v === 'number' ? v : null)} onPressEnter={submit} className="bm-big-input" />
              <Button type="primary" size="large" onClick={submit}>{t('training.submit')}</Button>
            </div>
          )}
          {s.phase === 'feedback' && s.feedback && (
            <div className="bm-run-center">
              {s.feedback.correct === null ? <h2>{t('training.hidden')}</h2>
                : s.feedback.correct ? <h2 style={{ color: '#4ade80' }}>✓ {t('training.correct')}</h2>
                : <h2 style={{ color: '#f87171' }}>✗ {t('training.wrong')} {s.feedback.correctAnswer}</h2>}
            </div>
          )}
          {s.phase === 'finished' && s.summary && (
            <div className="bm-run-center">
              <h2>🎉 {t('training.finished')}</h2>
              <div className="bm-run-answer"><small>{t('training.accuracy')}</small>{s.summary.accuracy}%</div>
              <p className="bm-run-sub">{s.summary.correct}/{s.summary.total} · {t('training.pointsEarned')}: +{s.summary.points}{s.summary.suspicious && <><br />{t('training.suspicious')}</>}</p>
              <div className="bm-run-actions">
                <Button size="large" onClick={s.cancel}>{t('group.done')}</Button>
                <Button size="large" type="primary" onClick={() => { enterFullscreen(); s.start(selectedStudentId!, fixedRef); }}>{t('training.again')}</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const historyTable = (
    <Card className="bm-card" title={t('training.history')}>
      <Table size="small" rowKey="id" loading={history.isLoading} dataSource={history.data?.items} pagination={false} scroll={{ x: true }}
        locale={{ emptyText: <Empty /> }}
        columns={[{ title: '🗓', dataIndex: 'completedAt', render: (d: string | null) => (d ? new Date(d).toLocaleString() : '—') },
          { title: t('training.accuracy'), dataIndex: 'accuracy', render: (a: number) => `${a}%` },
          { title: t('training.pointsEarned'), dataIndex: 'points', render: (p: number, r) => <>{p} {r.suspicious && <Tag color="orange">!</Tag>}</> },
          { title: t('training.digits'), dataIndex: 'digits' }, { title: t('training.interval'), dataIndex: 'intervalMs' }]} />
    </Card>
  );

  return (
    <div className="bm-page">
      <header className="bm-hero">
        <div className="bm-logo">B</div>
        <div><h1>BrightMinds</h1><p>{t('trainer.brandSubtitle')}</p></div>
      </header>
      <Tabs className="bm-main-tabs" activeKey={tab} onChange={setTab} items={[
        { key: 'training', label: t('trainer.tabs.training'), children: (
          <TrainerSetup students={students.data?.items} studentsLoading={students.isLoading} error={s.error ?? g.error}
            mode={assignment ? 'individual' : mode} onModeChange={setMode} canGroup={canGroup}
            groups={groups.data} groupId={groupId} onGroupChange={setGroupId}
            assignment={assignment} onClearAssignment={clearAssignment} selfStudent={role === 'STUDENT'}
            onStart={() => { enterFullscreen(); if (mode === 'group' && !assignment) g.start(groupId!); else s.start(selectedStudentId!, fixedRef); }} />
        ) },
        { key: 'games', label: t('trainer.tabs.games'), children: <GamesPlaceholder /> },
        { key: 'cabinet', label: t('trainer.tabs.cabinet'), children: historyTable },
      ]} />
    </div>
  );
};
