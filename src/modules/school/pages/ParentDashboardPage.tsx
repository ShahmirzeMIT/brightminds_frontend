import {
  CalendarOutlined, FileTextOutlined, FireOutlined, FormOutlined, HomeOutlined, PercentageOutlined, PlusOutlined, ThunderboltOutlined, TrophyOutlined,
} from '@ant-design/icons';
import { CheckCircleFilled, EditOutlined, MailOutlined } from '@ant-design/icons';
import { Button, Empty, Rate, Segmented, Skeleton, Tag, Tooltip as AntTooltip } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ProgressBucket } from '@brightminds/shared';
import { StudentFormModal } from '@/modules/students/components/StudentFormModal';
import { useStudents } from '@/modules/students/hooks/useStudents';
import type { Student } from '@brightminds/shared';
import { useProgress, useStudentAssignments, useStudentAttendance, useStudentReports } from '@/services/school/api';
import { useAuthStore } from '@/stores/auth.store';
import { useTrainingStore } from '@/stores/training.store';
import { PageHeader } from '../components/PageHeader';
import { STATUS_COLOR, configSummary } from '../components/GroupPanels';

const Kpi = ({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: React.ReactNode; tone: string }) => (
  <div className="bm-kpi" style={{ ['--tone' as any]: tone }}>
    <span className="bm-kpi-icon">{icon}</span>
    <div><div className="bm-kpi-value">{value}</div><div className="bm-kpi-label">{label}</div></div>
  </div>
);

export const ProgressChart = ({ data, monthly }: { data: ProgressBucket[]; monthly: boolean }) => {
  const { t } = useTranslation();
  const rows = data.map((b) => ({ ...b, label: monthly ? dayjs(`${b.key}-01`).format('MMM') : dayjs(b.key).format('DD.MM'), accuracy: b.sessions ? b.accuracy : null }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={rows} margin={{ top: 8, right: 4, bottom: 0, left: -18 }}>
        <CartesianGrid vertical={false} stroke="#eef0f6" />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} interval={monthly ? 0 : 'preserveStartEnd'} minTickGap={8} />
        <YAxis yAxisId="s" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
        <YAxis yAxisId="a" orientation="right" domain={[0, 100]} hide />
        <Tooltip formatter={(v: number, name: string) => (name === 'accuracy' ? [`${v}%`, t('training.accuracy')] : [v, t('dash.sessions')])}
          contentStyle={{ borderRadius: 12, border: '1px solid #e9ecf5', boxShadow: '0 8px 24px -12px #0f172a40' }} />
        <Bar yAxisId="s" dataKey="sessions" fill="#c4b5fd" radius={[6, 6, 0, 0]} maxBarSize={28} />
        <Line yAxisId="a" dataKey="accuracy" stroke="#16a34a" strokeWidth={2.5} dot={{ r: 2.5 }} connectNulls type="monotone" />
      </ComposedChart>
    </ResponsiveContainer>
  );
};

export const ParentDashboardPage = () => {
  const { t } = useTranslation(); const nav = useNavigate();
  const name = useAuthStore((s) => s.profile?.displayName);
  const isStudent = useAuthStore((s) => s.profile?.role) === 'STUDENT';
  const [editing, setEditing] = useState<Student | null | 'new'>(null);
  const students = useStudents(1, 100);
  const { selectedStudentId, selectStudent } = useTrainingStore();
  const [monthly, setMonthly] = useState(false);
  const kids = students.data?.items ?? [];
  useEffect(() => { if (kids.length && !kids.some((k) => k.id === selectedStudentId)) selectStudent(kids[0].id); }, [kids, selectedStudentId, selectStudent]);
  const sid = kids.some((k) => k.id === selectedStudentId) ? selectedStudentId : null;

  const progress = useProgress(sid);
  const assignments = useStudentAssignments(sid);
  const attendance = useStudentAttendance(sid);
  const reports = useStudentReports(sid);

  if (students.isLoading) return <Skeleton active />;
  if (!kids.length) return (
    <div className="bm-page">
      <PageHeader icon={<HomeOutlined />} title={t('dash.hello', { name })} />
      <div className="bm-card bm-empty"><h3>{t('dash.noKids')}</h3><p className="bm-muted">{t('dash.noKidsHint')}</p>
        {!isStudent && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>{t('trainer.addStudent')}</Button>}</div>
      <StudentFormModal open={!!editing} student={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
    </div>
  );

  const p = progress.data;
  const today = p?.days.at(-1);
  const att = attendance.data ?? [];
  const attRate = att.length ? Math.round((att.filter((a) => a.status === 'present' || a.status === 'late').length / att.length) * 100) : null;
  const pending = (assignments.data ?? []).filter((a) => sid && !a.completedStudentIds.includes(sid));
  const done = (assignments.data ?? []).filter((a) => sid && a.completedStudentIds.includes(sid));

  return (
    <div className="bm-page">
      <PageHeader icon={<HomeOutlined />} title={t('dash.hello', { name })} subtitle={t(isStudent ? 'dash.subtitleStudent' : 'dash.subtitle')} />
      {!isStudent && (
        <>
          <h3 className="bm-section-title">{t('nav.students')}</h3>
          <div className="bm-kids">
            {kids.map((k) => (
              <div key={k.id} role="button" tabIndex={0} className={`bm-kid-card ${k.id === sid ? 'is-active' : ''}`}
                onClick={() => selectStudent(k.id)} onKeyDown={(e) => e.key === 'Enter' && selectStudent(k.id)}>
                <div className="bm-kid-card-top">
                  <span className="bm-kid-avatar lg">{k.firstName[0]}</span>
                  <div className="bm-kid-card-name"><b>{k.firstName} {k.lastName}</b><span>{k.age} {t('dash.yearsOld')}</span></div>
                  <Button type="text" size="small" icon={<EditOutlined />} aria-label={t('students.edit')} onClick={(e) => { e.stopPropagation(); setEditing(k); }} />
                </div>
                <div className="bm-kid-card-stats">
                  <span><TrophyOutlined /> <b>{k.points ?? 0}</b> {t('dash.pointsShort')}</span>
                  {k.email ? (
                    <AntTooltip title={k.hasLogin ? t('students.hasLogin') : t('students.waitingLogin')}>
                      <span className={`bm-login ${k.hasLogin ? 'ok' : ''}`}>{k.hasLogin ? <CheckCircleFilled /> : <MailOutlined />} {k.hasLogin ? t('students.ownLogin') : t('students.invited')}</span>
                    </AntTooltip>
                  ) : <a className="bm-login add" onClick={(e) => { e.stopPropagation(); setEditing(k); }}><MailOutlined /> {t('students.addLogin')}</a>}
                </div>
              </div>
            ))}
            <button type="button" className="bm-kid-card bm-kid-add" onClick={() => setEditing('new')}><PlusOutlined /> {t('trainer.addStudent')}</button>
          </div>
          {sid && <h3 className="bm-section-title">{t('dash.resultsOf', { name: kids.find((k) => k.id === sid)?.firstName })}</h3>}
        </>
      )}

      <div className="bm-kpis">
        <Kpi tone="#5b4bdb" icon={<ThunderboltOutlined />} label={t('dash.today')} value={today ? `${today.sessions} ${t('dash.sessionsShort')}` : '—'} />
        <Kpi tone="#16a34a" icon={<PercentageOutlined />} label={t('dash.accuracy30')} value={p ? `${Math.round(avg(p.days))}%` : '—'} />
        <Kpi tone="#f59e0b" icon={<TrophyOutlined />} label={t('dash.points')} value={kids.find((k) => k.id === sid)?.points ?? 0} />
        <Kpi tone="#ef4444" icon={<FireOutlined />} label={t('dash.streak')} value={p ? `${p.totals.streak} ${t('dash.days')}` : '—'} />
      </div>

      <div className="bm-dash-grid">
        <div className="bm-dash-col">
        <section className="bm-card bm-dash-chart">
          <div className="bm-card-row">
            <h3 className="bm-card-title"><span className="bm-card-icon"><ThunderboltOutlined /></span>{t('dash.progress')}</h3>
            <Segmented value={monthly ? 'm' : 'd'} onChange={(v) => setMonthly(v === 'm')} options={[{ value: 'd', label: t('dash.daily') }, { value: 'm', label: t('dash.monthly') }]} />
          </div>
          {progress.isLoading ? <Skeleton active /> : p && p.totals.sessions ? <ProgressChart data={monthly ? p.months : p.days} monthly={monthly} />
            : <Empty description={t('dash.noResults')}><Button type="primary" onClick={() => nav('/app/training')}>{t('trainer.start')}</Button></Empty>}
          <div className="bm-legend"><span><i style={{ background: '#c4b5fd' }} />{t('dash.sessions')}</span><span><i style={{ background: '#16a34a' }} />{t('training.accuracy')}</span></div>
        </section>

        <section className="bm-card">
          <h3 className="bm-card-title"><span className="bm-card-icon"><FileTextOutlined /></span>{t('report.fromTeacher')}</h3>
          {reports.isLoading ? <Skeleton active /> : !reports.data?.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('report.noneParent')} /> : (
            <div className="bm-report-list">
              {reports.data.slice(0, 4).map((r) => (
                <div key={r.id} className="bm-report">
                  <div className="bm-report-head"><b>{r.teacherName}</b><span>{dayjs(r.date).format('DD.MM.YYYY')}</span></div>
                  <Rate disabled value={r.rating} style={{ fontSize: 13 }} />
                  {r.topics && <div className="bm-report-topics">{r.topics}</div>}
                  <p>{r.note}</p>
                </div>
              ))}
            </div>
          )}
        </section>
        </div>
        <div className="bm-dash-col">
        <section className="bm-card">
          <h3 className="bm-card-title"><span className="bm-card-icon"><FormOutlined /></span>{t('assign.titlePlural')}{pending.length > 0 && <Tag color="purple">{pending.length}</Tag>}</h3>
          {assignments.isLoading ? <Skeleton active /> : !assignments.data?.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('assign.noneParent')} /> : (
            <div className="bm-assign-list compact">
              {[...pending, ...done].slice(0, 6).map((a) => {
                const isDone = done.includes(a);
                return (
                  <div key={a.id} className={`bm-assign-item ${isDone ? 'is-done' : ''}`}>
                    <div className="bm-assign-main">
                      <div className="bm-assign-title"><b>{a.title}</b>{a.dueDate && !isDone && <Tag color={dayjs(a.dueDate).isBefore(dayjs(), 'day') ? 'red' : 'purple'}>{dayjs(a.dueDate).format('DD.MM')}</Tag>}</div>
                      <div className="bm-muted">{configSummary(t, a.config)}</div>
                    </div>
                    {isDone ? <Tag color="green">✓ {t('assign.done')}</Tag>
                      : <Button type="primary" icon={<ThunderboltOutlined />} onClick={() => nav(`/app/training?assignment=${a.id}&student=${sid}`)}>{t('trainer.start')}</Button>}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bm-card">
          <h3 className="bm-card-title"><span className="bm-card-icon"><CalendarOutlined /></span>{t('att.title')}{attRate !== null && <Tag color={attRate >= 80 ? 'green' : 'orange'}>{attRate}%</Tag>}</h3>
          {attendance.isLoading ? <Skeleton active /> : !att.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('att.none')} /> : (
            <>
              <div className="bm-att-dots">{att.slice(0, 24).reverse().map((a) => <span key={a.date + a.groupId} title={`${dayjs(a.date).format('DD.MM')} · ${t(`att.${a.status}`)}`} className={`bm-att-dot ${a.status}`} />)}</div>
              <ul className="bm-att-list">
                {att.slice(0, 5).map((a) => <li key={a.date + a.groupId}><span>{dayjs(a.date).format('DD.MM.YYYY')}</span><span className="bm-muted">{a.groupName}</span><Tag color={STATUS_COLOR[a.status]}>{t(`att.${a.status}`)}</Tag></li>)}
              </ul>
            </>
          )}
        </section>

        </div>
      </div>
      <StudentFormModal open={!!editing} student={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
    </div>
  );
};

/** Accuracy over the days that had practice, weighted by examples. */
export function avg(days: ProgressBucket[]) {
  const total = days.reduce((n, d) => n + d.total, 0);
  return total ? (days.reduce((n, d) => n + d.correct, 0) / total) * 100 : 0;
}
