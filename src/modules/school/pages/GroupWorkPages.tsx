import { CalendarOutlined, FileTextOutlined, FormOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { Button, Empty, Rate, Skeleton, Tag } from 'antd';
import dayjs from 'dayjs';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ATTENDANCE_STATUSES } from '@brightminds/shared';
import { useGroup, useStudentAssignments, useStudentAttendance, useStudentReports } from '@/services/school/api';
import { AssignmentsPanel, AttendancePanel, ReportsPanel, STATUS_COLOR, configSummary } from '../components/GroupPanels';
import { MediaGallery } from '../components/Media';
import { PageHeader } from '../components/PageHeader';
import { GroupSelect, KidSwitch, useGroupParam, useKids, useRole } from '../components/Pickers';

/** Staff layout: choose a group, then work in that group's panel. */
const StaffGroupPage = ({ icon, title, subtitle, render }: {
  icon: ReactNode; title: string; subtitle: string; render: (group: NonNullable<ReturnType<typeof useGroup>['data']>) => ReactNode;
}) => {
  const { t } = useTranslation();
  const { groups, groupId, setGroupId } = useGroupParam();
  const group = useGroup(groupId);
  return (
    <div className="bm-page">
      <PageHeader icon={icon} title={title} subtitle={subtitle} extra={<GroupSelect groups={groups.data} value={groupId} onChange={setGroupId} />} />
      {groups.isLoading || group.isLoading ? <Skeleton active /> : !groups.data?.length ? (
        <div className="bm-card bm-empty"><h3>{t('school.noGroups')}</h3><p className="bm-muted">{t('school.noGroupsTeacher')}</p></div>
      ) : group.data ? <div className="bm-card">{render(group.data)}</div> : null}
    </div>
  );
};

/** Family layout: switch between children (parents), then read that child's history. */
const FamilyPage = ({ icon, title, subtitle, children }: { icon: ReactNode; title: string; subtitle: string; children: (kidId: string) => ReactNode }) => {
  const { t } = useTranslation();
  const { students, kids, kidId, setKidId } = useKids();
  return (
    <div className="bm-page">
      <PageHeader icon={icon} title={title} subtitle={subtitle} />
      <KidSwitch kids={kids} value={kidId} onChange={setKidId} />
      {students.isLoading ? <Skeleton active /> : !kidId ? <div className="bm-card bm-empty"><h3>{t('dash.noKids')}</h3><p className="bm-muted">{t('dash.noKidsHint')}</p></div> : children(kidId)}
    </div>
  );
};

/* ---------------- Attendance ---------------- */
const FamilyAttendance = ({ kidId }: { kidId: string }) => {
  const { t } = useTranslation();
  const att = useStudentAttendance(kidId);
  const rows = att.data ?? [];
  if (att.isLoading) return <Skeleton active />;
  if (!rows.length) return <div className="bm-card"><Empty description={t('att.none')} /></div>;
  const attended = rows.filter((a) => a.status === 'present' || a.status === 'late').length;
  const rate = Math.round((attended / rows.length) * 100);
  return (
    <div className="bm-dash-grid">
      <section className="bm-card">
        <h3 className="bm-card-title"><span className="bm-card-icon"><CalendarOutlined /></span>{t('att.history')}</h3>
        <ul className="bm-att-list">
          {rows.map((a) => <li key={a.date + a.groupId}><span>{dayjs(a.date).format('DD.MM.YYYY, dd')}</span><span className="bm-muted">{a.groupName}</span><Tag color={STATUS_COLOR[a.status]}>{t(`att.${a.status}`)}</Tag></li>)}
        </ul>
      </section>
      <section className="bm-card">
        <h3 className="bm-card-title">{t('att.summary')}<Tag color={rate >= 80 ? 'green' : 'orange'}>{rate}%</Tag></h3>
        <div className="bm-att-dots">{rows.slice(0, 60).reverse().map((a) => <span key={a.date + a.groupId} title={`${dayjs(a.date).format('DD.MM')} · ${t(`att.${a.status}`)}`} className={`bm-att-dot ${a.status}`} />)}</div>
        <div className="bm-att-stats">
          {ATTENDANCE_STATUSES.map((s) => <div key={s}><Tag color={STATUS_COLOR[s]}>{t(`att.${s}`)}</Tag><b>{rows.filter((a) => a.status === s).length}</b></div>)}
        </div>
      </section>
    </div>
  );
};

export const AttendancePage = () => {
  const { t } = useTranslation();
  const { isStaff } = useRole();
  const [params] = useSearchParams();
  const date = params.get('date') ?? undefined;
  return isStaff
    ? <StaffGroupPage icon={<CalendarOutlined />} title={t('att.title')} subtitle={t('att.subtitleStaff')} render={(g) => <AttendancePanel key={`${g.id}_${date}`} group={g} initialDate={date} />} />
    : <FamilyPage icon={<CalendarOutlined />} title={t('att.title')} subtitle={t('att.subtitleFamily')}>{(kid) => <FamilyAttendance kidId={kid} />}</FamilyPage>;
};

/* ---------------- Assignments ---------------- */
const FamilyAssignments = ({ kidId }: { kidId: string }) => {
  const { t } = useTranslation(); const nav = useNavigate();
  const list = useStudentAssignments(kidId);
  if (list.isLoading) return <Skeleton active />;
  if (!list.data?.length) return <div className="bm-card"><Empty description={t('assign.noneParent')} /></div>;
  const pending = list.data.filter((a) => !a.completedStudentIds.includes(kidId));
  const done = list.data.filter((a) => a.completedStudentIds.includes(kidId));
  const item = (a: (typeof list.data)[number], isDone: boolean) => (
    <div key={a.id} className={`bm-assign-item ${isDone ? 'is-done' : ''}`}>
      <div className="bm-assign-main">
        <div className="bm-assign-title"><FormOutlined /> <b>{a.title}</b><Tag>{a.groupName}</Tag>
          {a.dueDate && !isDone && <Tag color={dayjs(a.dueDate).isBefore(dayjs(), 'day') ? 'red' : 'purple'}><CalendarOutlined /> {dayjs(a.dueDate).format('DD.MM')}</Tag>}</div>
        <div className="bm-muted">{configSummary(t, a.config)}</div>
        {a.note && <div className="bm-assign-note">{a.note}</div>}
      </div>
      {isDone ? <Tag color="green">✓ {t('assign.done')}</Tag>
        : <Button type="primary" icon={<ThunderboltOutlined />} onClick={() => nav(`/app/training?assignment=${a.id}&student=${kidId}`)}>{t('trainer.start')}</Button>}
    </div>
  );
  return (
    <div className="bm-stack">
      <section className="bm-card">
        <h3 className="bm-card-title"><span className="bm-card-icon"><FormOutlined /></span>{t('assign.todo')}<Tag color="purple">{pending.length}</Tag></h3>
        {pending.length ? <div className="bm-assign-list">{pending.map((a) => item(a, false))}</div> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('assign.allDone')} />}
      </section>
      {done.length > 0 && (
        <section className="bm-card">
          <h3 className="bm-card-title">{t('assign.completed')}<Tag color="green">{done.length}</Tag></h3>
          <div className="bm-assign-list compact">{done.map((a) => item(a, true))}</div>
        </section>
      )}
    </div>
  );
};

export const AssignmentsPage = () => {
  const { t } = useTranslation();
  const { isStaff } = useRole();
  return isStaff
    ? <StaffGroupPage icon={<FormOutlined />} title={t('assign.titlePlural')} subtitle={t('assign.subtitleStaff')} render={(g) => <AssignmentsPanel key={g.id} group={g} />} />
    : <FamilyPage icon={<FormOutlined />} title={t('assign.titlePlural')} subtitle={t('assign.subtitleFamily')}>{(kid) => <FamilyAssignments kidId={kid} />}</FamilyPage>;
};

/* ---------------- Reports ---------------- */
const FamilyReports = ({ kidId }: { kidId: string }) => {
  const { t } = useTranslation();
  const list = useStudentReports(kidId);
  if (list.isLoading) return <Skeleton active />;
  if (!list.data?.length) return <div className="bm-card"><Empty description={t('report.noneParent')} /></div>;
  return (
    <div className="bm-report-feed">
      {list.data.map((r) => (
        <article key={r.id} className="bm-card bm-report-card">
          <div className="bm-report-head"><b>{r.teacherName}</b><span>{dayjs(r.date).format('DD.MM.YYYY')}</span></div>
          <div className="bm-report-meta"><Rate disabled value={r.rating} style={{ fontSize: 14 }} /><Tag>{r.groupName}</Tag>{r.topics && <span className="bm-report-topics">{r.topics}</span>}</div>
          <p>{r.note}</p>
          <MediaGallery files={r.media} />
        </article>
      ))}
    </div>
  );
};

export const ReportsPage = () => {
  const { t } = useTranslation();
  const { isStaff } = useRole();
  return isStaff
    ? <StaffGroupPage icon={<FileTextOutlined />} title={t('report.titlePlural')} subtitle={t('report.subtitleStaff')} render={(g) => <ReportsPanel key={g.id} group={g} />} />
    : <FamilyPage icon={<FileTextOutlined />} title={t('report.titlePlural')} subtitle={t('report.subtitleFamily')}>{(kid) => <FamilyReports kidId={kid} />}</FamilyPage>;
};
