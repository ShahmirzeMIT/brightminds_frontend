import { ArrowLeftOutlined, CalendarOutlined, FileTextOutlined, FormOutlined, TeamOutlined, ThunderboltOutlined, TrophyOutlined } from '@ant-design/icons';
import { App, Avatar, Button, Empty, Modal, Select, Skeleton, Tabs } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { GroupDetail, StudentBrief } from '@brightminds/shared';
import { useStudents } from '@/modules/students/hooks/useStudents';
import { keys, schoolApi, useGroup, useSchoolMutation } from '@/services/school/api';
import { useAuthStore } from '@/stores/auth.store';
import { AssignmentsPanel, AttendancePanel, ReportsPanel } from '../components/GroupPanels';
import { PageHeader } from '../components/PageHeader';

const fullName = (s: Pick<StudentBrief, 'firstName' | 'lastName'>) => `${s.firstName} ${s.lastName}`;
const initials = (s: StudentBrief) => `${s.firstName[0] ?? ''}${s.lastName[0] ?? ''}`.toUpperCase();

/* ---------------- Members ---------------- */
const MembersTab = ({ group, isAdmin }: { group: GroupDetail; isAdmin: boolean }) => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const [open, setOpen] = useState(false); const [ids, setIds] = useState<string[]>([]);
  const all = useStudents(1, 100);
  const save = useSchoolMutation((v: string[]) => schoolApi.setMembers(group.id, v), [keys.groups]);
  const ranked = [...group.students].sort((a, b) => (b.points ?? 0) - (a.points ?? 0));
  return (
    <div>
      {isAdmin && <div className="bm-tab-actions"><Button icon={<TeamOutlined />} onClick={() => { setIds(group.studentIds); setOpen(true); }}>{t('school.editMembers')}</Button></div>}
      {!ranked.length ? <Empty description={t('group.emptyGroup')} /> : (
        <ul className="bm-member-list">
          {ranked.map((s, i) => (
            <li key={s.id}>
              <span className="bm-rank">{i + 1}</span>
              <Avatar style={{ background: '#ede9fe', color: '#5b4bdb', fontWeight: 700 }}>{initials(s)}</Avatar>
              <span className="bm-member-name">{fullName(s)}</span>
              <span className="bm-member-points"><TrophyOutlined /> {s.points ?? 0}</span>
            </li>
          ))}
        </ul>
      )}
      <Modal title={t('school.editMembers')} open={open} onCancel={() => setOpen(false)} confirmLoading={save.isPending}
        onOk={async () => { try { await save.mutateAsync(ids); message.success(t('school.saved')); setOpen(false); } catch (e) { message.error((e as Error).message); } }}>
        <p className="bm-muted">{t('school.membersHint')}</p>
        <Select mode="multiple" className="w-full" size="large" value={ids} onChange={setIds} loading={all.isLoading} optionFilterProp="label" maxCount={40}
          options={all.data?.items.map((s) => ({ value: s.id, label: s.age ? `${fullName(s)} (${s.age})` : fullName(s) }))} />
      </Modal>
    </div>
  );
};

export const GroupDetailPage = () => {
  const { t } = useTranslation(); const nav = useNavigate();
  const { id } = useParams<{ id: string }>();
  const role = useAuthStore((s) => s.profile?.role);
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN';
  const group = useGroup(id);
  if (group.isLoading) return <Skeleton active />;
  if (!group.data) return <div className="bm-card bm-empty"><h3>{t('school.groupNotFound')}</h3><Link to="/app/groups">{t('school.backToGroups')}</Link></div>;
  const g = group.data;
  return (
    <div className="bm-page">
      <Link to="/app/groups" className="bm-back"><ArrowLeftOutlined /> {t('school.backToGroups')}</Link>
      <PageHeader icon={<TeamOutlined />} title={g.name} subtitle={`${g.teacherName}${g.schedule ? ` · ${g.schedule}` : ''} · ${g.studentIds.length} ${t('group.studentsShort')}`}
        extra={<Button type="primary" size="large" icon={<ThunderboltOutlined />} disabled={!g.studentIds.length} onClick={() => nav(`/app/training?group=${g.id}`)}>{t('group.startTraining')}</Button>} />
      <div className="bm-card">
        <Tabs items={[
          { key: 'members', label: <span><TeamOutlined /> {t('school.students')}</span>, children: <MembersTab group={g} isAdmin={isAdmin} /> },
          { key: 'attendance', label: <span><CalendarOutlined /> {t('att.title')}</span>, children: <AttendancePanel group={g} /> },
          { key: 'assignments', label: <span><FormOutlined /> {t('assign.titlePlural')}</span>, children: <AssignmentsPanel group={g} /> },
          { key: 'reports', label: <span><FileTextOutlined /> {t('report.titlePlural')}</span>, children: <ReportsPanel group={g} /> },
        ]} />
      </div>
    </div>
  );
};
