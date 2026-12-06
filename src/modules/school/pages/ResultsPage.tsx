import { FireOutlined, LineChartOutlined, PercentageOutlined, ThunderboltOutlined, TrophyOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Empty, Segmented, Select, Skeleton, Table, Tag } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useStudents } from '@/modules/students/hooks/useStudents';
import { trainingApi, type ResultRow } from '@/modules/training/services/training.service';
import { useProgress } from '@/services/school/api';
import { PageHeader } from '../components/PageHeader';
import { KidSwitch, useKids, useRole } from '../components/Pickers';
import { ProgressChart, avg } from './ParentDashboardPage';

const PAGE = 15;

const StudentResults = ({ studentId, points }: { studentId: string; points?: number }) => {
  const { t } = useTranslation();
  const [monthly, setMonthly] = useState(false);
  const [page, setPage] = useState(1);
  const progress = useProgress(studentId);
  const history = useQuery({ queryKey: ['results', studentId, page], queryFn: () => trainingApi.results(studentId, page, PAGE) });
  const p = progress.data;
  const kind = (r: ResultRow) => (r.tournamentId ? <Tag color="gold">🏆 {t('tour.badge')}</Tag> : r.assignmentId ? <Tag color="purple">{t('assign.homework')}</Tag> : <Tag>{t('results.free')}</Tag>);
  return (
    <>
      <div className="bm-kpis">
        <div className="bm-kpi" style={{ ['--tone' as string]: '#5b4bdb' }}><span className="bm-kpi-icon"><ThunderboltOutlined /></span><div><div className="bm-kpi-value">{p?.totals.sessions ?? '—'}</div><div className="bm-kpi-label">{t('results.sessionsYear')}</div></div></div>
        <div className="bm-kpi" style={{ ['--tone' as string]: '#16a34a' }}><span className="bm-kpi-icon"><PercentageOutlined /></span><div><div className="bm-kpi-value">{p ? `${Math.round(avg(p.days))}%` : '—'}</div><div className="bm-kpi-label">{t('dash.accuracy30')}</div></div></div>
        <div className="bm-kpi" style={{ ['--tone' as string]: '#f59e0b' }}><span className="bm-kpi-icon"><TrophyOutlined /></span><div><div className="bm-kpi-value">{points ?? p?.totals.points ?? '—'}</div><div className="bm-kpi-label">{t('dash.points')}</div></div></div>
        <div className="bm-kpi" style={{ ['--tone' as string]: '#ef4444' }}><span className="bm-kpi-icon"><FireOutlined /></span><div><div className="bm-kpi-value">{p ? `${p.totals.streak} ${t('dash.days')}` : '—'}</div><div className="bm-kpi-label">{t('dash.streak')}</div></div></div>
      </div>
      <section className="bm-card" style={{ marginBottom: 16 }}>
        <div className="bm-card-row">
          <h3 className="bm-card-title"><span className="bm-card-icon"><LineChartOutlined /></span>{t('dash.progress')}</h3>
          <Segmented value={monthly ? 'm' : 'd'} onChange={(v) => setMonthly(v === 'm')} options={[{ value: 'd', label: t('dash.daily') }, { value: 'm', label: t('dash.monthly') }]} />
        </div>
        {progress.isLoading ? <Skeleton active /> : p && p.totals.sessions ? <ProgressChart data={monthly ? p.months : p.days} monthly={monthly} /> : <Empty description={t('dash.noResults')} />}
      </section>
      <section className="bm-card">
        <h3 className="bm-card-title">{t('training.history')}</h3>
        <Table<ResultRow> size="middle" rowKey="id" loading={history.isLoading} dataSource={history.data?.items} scroll={{ x: 640 }}
          pagination={{ current: page, pageSize: PAGE, total: history.data?.pagination.total ?? 0, onChange: setPage, showSizeChanger: false, hideOnSinglePage: true }}
          locale={{ emptyText: <Empty description={t('dash.noResults')} /> }}
          columns={[
            { title: t('results.when'), dataIndex: 'completedAt', render: (d: string | null) => (d ? dayjs(d).format('DD.MM.YYYY HH:mm') : '—') },
            { title: t('results.type'), key: 'kind', render: (_: unknown, r) => kind(r) },
            { title: t('results.score'), key: 'score', render: (_: unknown, r) => <b>{r.correct}/{r.total}</b> },
            { title: t('training.accuracy'), dataIndex: 'accuracy', render: (a: number) => <Tag color={a >= 80 ? 'green' : a >= 50 ? 'gold' : 'red'}>{a}%</Tag> },
            { title: t('training.pointsEarned'), dataIndex: 'points', render: (v: number, r) => <>{v}{r.suspicious && <Tag color="orange" style={{ marginLeft: 6 }}>{t('results.tooFast')}</Tag>}</> },
            { title: t('training.digits'), dataIndex: 'digits' },
            { title: t('trainer.pauseTitle'), dataIndex: 'intervalMs', render: (ms: number) => `${+(ms / 1000).toFixed(2)} ${t('trainer.s')}` },
          ]} />
      </section>
    </>
  );
};

export const ResultsPage = () => {
  const { t } = useTranslation();
  const { isStaff } = useRole();
  const family = useKids();
  const all = useStudents(1, 100);
  const [picked, setPicked] = useState<string | undefined>();
  const staffStudents = all.data?.items ?? [];
  const studentId = isStaff ? picked ?? staffStudents[0]?.id : family.kidId;
  const student = (isStaff ? staffStudents : family.kids).find((s) => s.id === studentId);
  return (
    <div className="bm-page">
      <PageHeader icon={<LineChartOutlined />} title={t('results.title')} subtitle={t(isStaff ? 'results.subtitleStaff' : 'results.subtitleFamily')}
        extra={isStaff && (
          <Select size="large" showSearch optionFilterProp="label" className="bm-group-select" value={studentId} onChange={setPicked} loading={all.isLoading}
            placeholder={t('report.student')} options={staffStudents.map((s) => ({ value: s.id, label: `${s.firstName} ${s.lastName}` }))} />
        )} />
      {!isStaff && <KidSwitch kids={family.kids} value={family.kidId} onChange={family.setKidId} />}
      {(isStaff ? all.isLoading : family.students.isLoading) ? <Skeleton active /> : !studentId
        ? <div className="bm-card bm-empty"><h3>{t(isStaff ? 'results.noStudents' : 'dash.noKids')}</h3></div>
        : <StudentResults key={studentId} studentId={studentId} points={student?.points} />}
    </div>
  );
};
