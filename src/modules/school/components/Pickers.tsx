import { Segmented, Select } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import type { Group, Student } from '@brightminds/shared';
import { useStudents } from '@/modules/students/hooks/useStudents';
import { useGroups } from '@/services/school/api';
import { useAuthStore } from '@/stores/auth.store';
import { useTrainingStore } from '@/stores/training.store';

export const useRole = () => {
  const role = useAuthStore((s) => s.profile?.role);
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN';
  return { role, isAdmin, isStaff: isAdmin || role === 'TEACHER', isFamily: role === 'PARENT' || role === 'STUDENT' };
};

/** The selected group lives in `?group=` so pages can be linked to (e.g. from a lesson's "take attendance"). */
export function useGroupParam(enabled = true) {
  const groups = useGroups(enabled);
  const [params, setParams] = useSearchParams();
  const fromUrl = params.get('group');
  const groupId = groups.data?.some((g) => g.id === fromUrl) ? fromUrl! : groups.data?.[0]?.id;
  const setGroupId = (id: string) => { params.set('group', id); setParams(params, { replace: true }); };
  return { groups, groupId, setGroupId };
}

export const GroupSelect = ({ groups, value, onChange }: { groups?: Group[]; value?: string; onChange: (id: string) => void }) => {
  const { t } = useTranslation();
  return (
    <Select size="large" className="bm-group-select" value={value} onChange={onChange} placeholder={t('school.chooseGroup')} showSearch optionFilterProp="label"
      options={groups?.map((g) => ({ value: g.id, label: `${g.name} · ${g.teacherName}` }))} />
  );
};

/** A parent's children (or a student's own record), with the selection shared with the trainer. */
export function useKids() {
  const students = useStudents(1, 100);
  const { selectedStudentId, selectStudent } = useTrainingStore();
  const kids = students.data?.items ?? [];
  useEffect(() => { if (kids.length && !kids.some((k) => k.id === selectedStudentId)) selectStudent(kids[0].id); }, [kids, selectedStudentId, selectStudent]);
  const kidId = kids.some((k) => k.id === selectedStudentId) ? selectedStudentId! : undefined;
  return { students, kids, kidId, setKidId: selectStudent, kid: kids.find((k) => k.id === kidId) };
}

export const KidSwitch = ({ kids, value, onChange }: { kids: Student[]; value?: string; onChange: (id: string) => void }) =>
  kids.length < 2 ? null : (
    <Segmented className="bm-kid-switch" value={value} onChange={(v) => onChange(String(v))}
      options={kids.map((k) => ({ value: k.id, label: <span className="bm-kid"><span className="bm-kid-avatar">{k.firstName[0]}</span>{k.firstName}</span> }))} />
  );
