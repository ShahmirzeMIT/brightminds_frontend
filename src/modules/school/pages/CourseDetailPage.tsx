import {
  ArrowLeftOutlined, CalendarOutlined, EditOutlined, FolderOpenOutlined, LinkOutlined, PlusOutlined, TeamOutlined, TrophyOutlined, UserOutlined, WalletOutlined,
} from '@ant-design/icons';
import { useQueries } from '@tanstack/react-query';
import { App, Button, Empty, Modal, Select, Skeleton, Tag } from 'antd';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { keys, schoolApi, useCourses, useGroups, useLessons, useMaterials, useSchoolMutation } from '@/services/school/api';
import { LessonRow } from '../components/LessonRow';
import { money } from './DashboardPage';
import { TYPE_ICON } from './MaterialsPage';

const initialsOf = (name: string) => (name.match(/\p{L}+/gu) ?? [name]).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/** Everything that belongs to one course: its groups, their students, upcoming lessons and the course's materials. */
export const CourseDetailPage = () => {
  const { t } = useTranslation(); const nav = useNavigate(); const { message } = App.useApp();
  const { id } = useParams<{ id: string }>();
  const courses = useCourses();
  const groups = useGroups();
  const materials = useMaterials();
  const today = dayjs().format('YYYY-MM-DD');
  const lessons = useLessons(today, dayjs().add(13, 'day').format('YYYY-MM-DD'));
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachIds, setAttachIds] = useState<string[]>([]);
  const attach = useSchoolMutation(async (ids: string[]) => { for (const g of ids) await schoolApi.updateGroup(g, { courseId: id }); }, [keys.groups, keys.courses]);

  const course = courses.data?.find((c) => c.id === id);
  const mine = useMemo(() => (groups.data ?? []).filter((g) => g.courseId === id), [groups.data, id]);
  // Group details carry the student names; one request per group, cached and shared with the group pages.
  const details = useQueries({ queries: mine.map((g) => ({ queryKey: keys.group(g.id), queryFn: () => schoolApi.group(g.id) })) });
  const students = useMemo(() => details.flatMap((d) => (d.data ? d.data.students.map((s) => ({ ...s, groupName: d.data!.name, groupId: d.data!.id })) : []))
    .sort((a, b) => (b.points ?? 0) - (a.points ?? 0)), [details]);
  const groupIds = new Set(mine.map((g) => g.id));
  const upcoming = (lessons.data ?? []).filter((l) => groupIds.has(l.groupId) && l.status === 'scheduled').slice(0, 6);
  const courseMaterials = (materials.data ?? []).filter((m) => m.courseId === id);
  const others = (groups.data ?? []).filter((g) => g.courseId !== id);

  if (courses.isLoading || groups.isLoading) return <Skeleton active paragraph={{ rows: 10 }} />;
  if (!course) return <div className="bm-card bm-empty"><h3>{t('courses.notFound')}</h3><Link to="/app/courses">{t('courses.back')}</Link></div>;

  const fee = course.monthlyFee ?? 0;
  return (
    <div className="bm-page" style={{ ['--accent' as string]: course.color }}>
      <Link to="/app/courses" className="bm-back"><ArrowLeftOutlined /> {t('courses.back')}</Link>
      <header className="bm-card bm-course-hero">
        <span className="bm-course-badge lg">{initialsOf(course.name)}</span>
        <div className="bm-course-hero-text">
          <h1>{course.name}</h1>
          <div className="bm-course-hero-tags">
            {course.level && <Tag color="purple">{course.level}</Tag>}
            {(course.ageFrom || course.ageTo) && <Tag>{t('courses.age')}: {course.ageFrom ?? '…'}–{course.ageTo ?? '…'}</Tag>}
            {course.durationWeeks && <Tag>{course.durationWeeks} {t('courses.weeksShort')}</Tag>}
            {course.lessonsPerWeek && <Tag>{course.lessonsPerWeek}× / {t('courses.week')}</Tag>}
            {course.status === 'archived' && <Tag>{t('courses.archived')}</Tag>}
          </div>
          {course.description && <p>{course.description}</p>}
        </div>
        <Button icon={<EditOutlined />} onClick={() => nav('/app/courses?edit=' + course.id)}>{t('school.edit')}</Button>
      </header>

      <div className="bm-kpis">
        <div className="bm-kpi" style={{ ['--tone' as string]: '#0891b2' }}><span className="bm-kpi-icon"><TeamOutlined /></span><div><div className="bm-kpi-value">{mine.length}</div><div className="bm-kpi-label">{t('school.groups')}</div></div></div>
        <div className="bm-kpi" style={{ ['--tone' as string]: '#5b4bdb' }}><span className="bm-kpi-icon"><UserOutlined /></span><div><div className="bm-kpi-value">{course.studentCount}</div><div className="bm-kpi-label">{t('school.students')}</div></div></div>
        <div className="bm-kpi" style={{ ['--tone' as string]: '#16a34a' }}><span className="bm-kpi-icon"><WalletOutlined /></span><div><div className="bm-kpi-value">{money(fee)}</div><div className="bm-kpi-label">{t('courses.fee')}</div></div></div>
        <div className="bm-kpi" style={{ ['--tone' as string]: '#d97706' }}><span className="bm-kpi-icon"><TrophyOutlined /></span><div><div className="bm-kpi-value">{money(fee * course.studentCount)}</div><div className="bm-kpi-label">{t('courses.monthlyIncome')}</div></div></div>
      </div>

      <div className="bm-dash-grid">
        <div className="bm-dash-col">
          <section className="bm-card">
            <div className="bm-card-row">
              <h3 className="bm-card-title"><span className="bm-card-icon"><TeamOutlined /></span>{t('school.groups')}</h3>
              <span className="bm-row-actions">
                {others.length > 0 && <Button icon={<LinkOutlined />} onClick={() => { setAttachIds([]); setAttachOpen(true); }}>{t('courses.attachGroup')}</Button>}
                <Button type="primary" icon={<PlusOutlined />} onClick={() => nav(`/app/groups?new=1&course=${course.id}`)}>{t('school.addGroup')}</Button>
              </span>
            </div>
            {!mine.length ? <Empty description={<>{t('courses.noGroups')}<br /><span className="bm-muted">{t('courses.noGroupsHint')}</span></>} /> : (
              <div className="bm-course-groups">
                {mine.map((g) => (
                  <Link key={g.id} to={`/app/groups/${g.id}`} className="bm-course-group">
                    <span className="bm-group-avatar sm">{initialsOf(g.name)}</span>
                    <span><b>{g.name}</b><small>{g.teacherName}{g.schedule ? ` · ${g.schedule}` : ''}</small></span>
                    <Tag>{g.studentIds.length} {t('group.studentsShort')}</Tag>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="bm-card">
            <h3 className="bm-card-title"><span className="bm-card-icon"><UserOutlined /></span>{t('school.students')}<Tag>{students.length}</Tag></h3>
            {details.some((d) => d.isLoading) ? <Skeleton active /> : !students.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('courses.noStudents')} /> : (
              <ul className="bm-member-list">
                {students.map((s, i) => (
                  <li key={`${s.groupId}-${s.id}`}>
                    <span className="bm-rank">{i + 1}</span>
                    <span className="bm-kid-avatar lg">{s.firstName[0]}</span>
                    <span className="bm-member-name">{s.firstName} {s.lastName}<br /><small className="bm-muted">{s.groupName}</small></span>
                    <span className="bm-member-points"><TrophyOutlined /> {s.points ?? 0}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="bm-dash-col">
          <section className="bm-card">
            <div className="bm-card-row">
              <h3 className="bm-card-title"><span className="bm-card-icon"><CalendarOutlined /></span>{t('courses.upcoming')}</h3>
              <Button type="link" onClick={() => nav('/app/lessons')}>{t('overview.allLessons')}</Button>
            </div>
            {!upcoming.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('courses.noLessons')}>
              {mine.length > 0 && <Button icon={<PlusOutlined />} onClick={() => nav('/app/lessons?new=1')}>{t('lessons.new')}</Button>}</Empty>
              : <div className="bm-lesson-list">{upcoming.map((l) => <div key={l.id}><div className="bm-muted bm-lesson-day">{dayjs(l.date).format('dddd, DD.MM')}</div><LessonRow lesson={l} compact /></div>)}</div>}
          </section>

          <section className="bm-card">
            <div className="bm-card-row">
              <h3 className="bm-card-title"><span className="bm-card-icon"><FolderOpenOutlined /></span>{t('materials.title')}</h3>
              <Button type="link" onClick={() => nav('/app/materials?new=1')}>{t('materials.new')}</Button>
            </div>
            {!courseMaterials.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('courses.noMaterials')} /> : (
              <ul className="bm-simple-list">
                {courseMaterials.map((m) => (
                  <li key={m.id}><a href={m.url} target="_blank" rel="noopener noreferrer">{TYPE_ICON[m.type]} {m.title}</a>
                    <span className="bm-muted">{t(`materials.types.${m.type}`)} · {dayjs(m.createdAt).format('DD.MM.YYYY')}</span></li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <Modal title={t('courses.attachGroup')} open={attachOpen} onCancel={() => setAttachOpen(false)} okText={t('school.save')} confirmLoading={attach.isPending}
        okButtonProps={{ disabled: !attachIds.length }}
        onOk={async () => { try { await attach.mutateAsync(attachIds); message.success(t('school.saved')); setAttachOpen(false); } catch (e) { message.error((e as Error).message); } }}>
        <p className="bm-muted">{t('courses.attachHint')}</p>
        <Select mode="multiple" className="w-full" size="large" value={attachIds} onChange={setAttachIds} optionFilterProp="label"
          options={others.map((g) => ({ value: g.id, label: `${g.name} · ${g.teacherName}${g.courseId ? ` (${courses.data?.find((c) => c.id === g.courseId)?.name ?? ''})` : ''}` }))} />
      </Modal>
    </div>
  );
};
