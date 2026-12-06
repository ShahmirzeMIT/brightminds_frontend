import type { CreateStudentInput, Paginated, Student } from '@brightminds/shared';
import { api } from '@/services/api/client';
import { endpoints } from '@/services/api/endpoints';

export const studentApi = {
  list: (page = 1, limit = 20) => api.get<unknown, { data: Paginated<Student> }>(endpoints.students.base, { params: { page, limit } }).then((r) => r.data),
  update: (id: string, body: Partial<CreateStudentInput>) => api.patch<unknown, { data: Student }>(endpoints.students.byId(id), body).then((r) => r.data),
  create: (body: CreateStudentInput) => api.post<unknown, { data: Student }>(endpoints.students.base, body).then((r) => r.data),
};
