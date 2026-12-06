import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { studentApi } from '../services/student.service';

export const studentKeys = { all: ['students'] as const, list: (page: number, limit: number) => ['students', 'list', page, limit] as const };
export const useStudents = (page = 1, limit = 20) => useQuery({ queryKey: studentKeys.list(page, limit), queryFn: () => studentApi.list(page, limit) });
export const useCreateStudent = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: studentApi.create, onSuccess: () => qc.invalidateQueries({ queryKey: studentKeys.all }) });
};
export const useUpdateStudent = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (a: { id: string; patch: Parameters<typeof studentApi.update>[1] }) => studentApi.update(a.id, a.patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: studentKeys.all }) });
};
