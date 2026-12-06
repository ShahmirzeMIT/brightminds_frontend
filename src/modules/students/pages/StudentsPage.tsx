import { CheckCircleFilled, EditOutlined, MailOutlined, PlusOutlined, UserOutlined } from '@ant-design/icons';
import { Button, Empty, Input, Table, Tag, Tooltip } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Student } from '@brightminds/shared';
import { PageHeader } from '@/modules/school/components/PageHeader';
import { useAuthStore } from '@/stores/auth.store';
import { StudentFormModal } from '../components/StudentFormModal';
import { useStudents } from '../hooks/useStudents';

/** Admin: all students · Teacher: students of their groups (read-only) · Parent: own children. */
export const StudentsPage = () => {
  const { t } = useTranslation();
  const role = useAuthStore((s) => s.profile?.role);
  const canEdit = role !== 'TEACHER';
  const [page, setPage] = useState(1); const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Student | null | 'new'>(null);
  const { data, isLoading, isError, error } = useStudents(page, 100);
  const rows = (data?.items ?? []).filter((s) => !q || `${s.firstName} ${s.lastName} ${s.email ?? ''}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="bm-page">
      <PageHeader icon={<UserOutlined />} title={t('school.students')} subtitle={t(role === 'TEACHER' ? 'students.teacherHint' : 'students.adminHint')}
        extra={canEdit && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>{t('students.add')}</Button>} />
      <div className="bm-card">
        <div className="bm-tab-actions"><Input.Search allowClear placeholder={t('students.search')} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 320 }} />
          <span className="bm-muted" style={{ margin: 0 }}>{data?.pagination.total ?? 0} {t('group.studentsShort')}</span></div>
        <Table<Student> rowKey="id" loading={isLoading} dataSource={rows} scroll={{ x: true }}
          locale={{ emptyText: isError ? (error as Error).message : <Empty description={t('students.empty')} /> }}
          pagination={{ current: page, pageSize: 100, total: data?.pagination.total, onChange: setPage, hideOnSinglePage: true }}
          columns={[
            { title: t('school.name'), render: (_, s) => <><b>{s.firstName} {s.lastName}</b>{s.kind === 'trainee' && <Tag color="purple" style={{ marginInlineStart: 8 }}>{t('auth.as.trainee')}</Tag>}</>,
              sorter: (a, b) => a.firstName.localeCompare(b.firstName) },
            { title: t('students.age'), dataIndex: 'age', width: 90, render: (a: number | null) => a ?? '—', sorter: (a, b) => (a.age ?? 0) - (b.age ?? 0) },
            { title: t('students.loginEmail'), dataIndex: 'email', render: (e: string | undefined, s) => !e ? <Tag>{t('students.noLogin')}</Tag> : (
              <Tooltip title={s.hasLogin ? t('students.hasLogin') : t('students.waitingLogin')}>
                <span className="bm-email">{s.hasLogin ? <CheckCircleFilled style={{ color: '#16a34a' }} /> : <MailOutlined style={{ color: '#94a3b8' }} />} {e}</span>
              </Tooltip>) },
            { title: t('students.points'), dataIndex: 'points', width: 100, render: (p) => p ?? 0, sorter: (a, b) => (a.points ?? 0) - (b.points ?? 0), defaultSortOrder: undefined },
            ...(canEdit ? [{ title: '', width: 60, render: (_: unknown, s: Student) => <Button type="text" icon={<EditOutlined />} onClick={() => setEditing(s)} aria-label={t('students.edit')} /> }] : []),
          ]} />
      </div>
      <StudentFormModal open={!!editing} student={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
    </div>
  );
};
