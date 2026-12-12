import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AccessRequest, SignupRole, AppNotification, Assignment, Contract, CreateContractInput, PreviewContractInput, SignContractInput, BroadcastInput, Course, CreateAssignmentInput, CreateCourseInput, CreateGroupInput, CreateLessonInput,
  CreateMaterialInput, CreatePaymentInput, CreateReportInput, CreateTeacherInput, CreateTournamentInput, DashboardData, Group, GroupAnswerFeedback,
  GroupAttendance, GroupDetail, GroupSessionStarted, Lesson, LessonReport, Material, Payment, PaymentTotals, StudentAttendanceEntry, StudentProgress,
  TeacherSummary, Tournament, TournamentDetail, TrainingConfig, UploadResult,
} from '@brightminds/shared';
import { api } from '@/services/api/client';

// The axios interceptor unwraps the envelope, so every call resolves to { data, message }.
type Env<T> = { data: T };
const get = <T,>(url: string, params?: object) => api.get<unknown, Env<T>>(url, { params }).then((r) => r.data);
const post = <T,>(url: string, body?: unknown) => api.post<unknown, Env<T>>(url, body).then((r) => r.data);
const put = <T,>(url: string, body?: unknown) => api.put<unknown, Env<T>>(url, body).then((r) => r.data);
const patch = <T,>(url: string, body?: unknown) => api.patch<unknown, Env<T>>(url, body).then((r) => r.data);
const del = (url: string) => api.delete(url).then(() => undefined);

export const schoolApi = {
  teachers: () => get<TeacherSummary[]>('/teachers'),
  createTeacher: (b: CreateTeacherInput) => post<TeacherSummary>('/teachers', b),
  setTeacherStatus: (id: string, status: 'active' | 'inactive') => patch<TeacherSummary>(`/teachers/${id}/status`, { status }),
  setTeacherRole: (id: string, role: 'TEACHER' | 'ADMIN') => patch<TeacherSummary>(`/teachers/${id}/role`, { role }),
  groups: () => get<Group[]>('/groups'),
  group: (id: string) => get<GroupDetail>(`/groups/${id}`),
  createGroup: (b: CreateGroupInput) => post<Group>('/groups', b),
  updateGroup: (id: string, b: Partial<CreateGroupInput>) => patch<Group>(`/groups/${id}`, b),
  setMembers: (id: string, studentIds: string[]) => put<GroupDetail>(`/groups/${id}/students`, { studentIds }),
  deleteGroup: (id: string) => del(`/groups/${id}`),
  attendance: (groupId: string, date: string) => get<GroupAttendance>('/attendance', { groupId, date }),
  saveAttendance: (b: GroupAttendance) => put<GroupAttendance>('/attendance', b),
  studentAttendance: (studentId: string) => get<StudentAttendanceEntry[]>(`/attendance/student/${studentId}`),
  groupAssignments: (groupId: string) => get<Assignment[]>('/assignments', { groupId }),
  studentAssignments: (studentId: string) => get<Assignment[]>('/assignments', { studentId }),
  createAssignment: (b: CreateAssignmentInput) => post<Assignment>('/assignments', b),
  deleteAssignment: (id: string) => del(`/assignments/${id}`),
  groupReports: (groupId: string) => get<LessonReport[]>('/reports', { groupId }),
  studentReports: (studentId: string) => get<LessonReport[]>('/reports', { studentId }),
  createReport: (b: CreateReportInput) => post<LessonReport>('/reports', b),
  progress: (studentId: string) => get<StudentProgress>(`/progress/${studentId}`),
  startGroupSession: (groupId: string, config: TrainingConfig) => post<GroupSessionStarted>('/training/group-sessions', { groupId, config }),
  submitGroupAnswers: (sessionId: string, index: number, answers: Record<string, number | null>) =>
    post<GroupAnswerFeedback>(`/training/group-sessions/${sessionId}/answers`, { index, answers }),

  dashboard: () => get<DashboardData>('/dashboard'),
  accessRequests: () => get<AccessRequest[]>('/access'),
  approveAccess: ({ id, signupAs }: { id: string; signupAs: SignupRole }) => post<{ emailSent: boolean }>(`/access/${id}/approve`, { signupAs }),
  rejectAccess: (id: string) => post<null>(`/access/${id}/reject`),
  courses: () => get<Course[]>('/courses'),
  createCourse: (b: CreateCourseInput) => post<Course>('/courses', b),
  updateCourse: (id: string, b: Partial<CreateCourseInput>) => patch<Course>(`/courses/${id}`, b),
  deleteCourse: (id: string) => del(`/courses/${id}`),
  lessons: (from: string, to: string, groupId?: string) => get<Lesson[]>('/lessons', { from, to, groupId }),
  createLesson: (b: CreateLessonInput) => post<Lesson[]>('/lessons', b),
  updateLesson: (id: string, b: Partial<Lesson>) => patch<Lesson>(`/lessons/${id}`, b),
  deleteLesson: (id: string, series = false) => api.delete(`/lessons/${id}`, { params: { series } }).then(() => undefined),
  tournaments: () => get<Tournament[]>('/tournaments'),
  tournament: (id: string) => get<TournamentDetail>(`/tournaments/${id}`),
  createTournament: (b: CreateTournamentInput) => post<Tournament>('/tournaments', b),
  deleteTournament: (id: string) => del(`/tournaments/${id}`),
  materials: () => get<Material[]>('/materials'),
  createMaterial: (b: CreateMaterialInput) => post<Material>('/materials', b),
  deleteMaterial: (id: string) => del(`/materials/${id}`),
  payments: (q: { month?: string; studentId?: string }) => get<{ items: Payment[]; totals: PaymentTotals }>('/payments', q),
  generatePayments: (b: { month: string; defaultAmount?: number }) => post<{ created: number; skipped: number }>('/payments/generate', b),
  createPayment: (b: CreatePaymentInput) => post<Payment>('/payments', b),
  updatePayment: (id: string, b: Partial<Pick<Payment, 'amount' | 'status' | 'method' | 'note'>>) => patch<Payment>(`/payments/${id}`, b),
  deletePayment: (id: string) => del(`/payments/${id}`),
  contracts: (studentId?: string) => get<Contract[]>('/contracts', { studentId }),
  createContract: (b: CreateContractInput) => post<Contract>('/contracts', b),
  /** The fillable PDF (terms printed on it), as a file for the browser to save. */
  contractPdf: (id: string) => api.get<unknown, Blob>(`/contracts/${id}/pdf`, { responseType: 'blob', timeout: 60_000 }),
  addContractFile: (id: string, file: File, onProgress?: (pct: number) => void) => api.post<unknown, Env<Contract>>(`/contracts/${id}/files`, file, {
    params: { name: file.name }, headers: { 'Content-Type': file.type || 'application/octet-stream' }, timeout: 5 * 60_000,
    onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
  }).then((r) => r.data),
  removeContractFile: ({ id, index }: { id: string; index: number }) => api.delete<unknown, Env<Contract>>(`/contracts/${id}/files/${index}`).then((r) => r.data),
  submitContract: (id: string) => post<Contract>(`/contracts/${id}/submit`),
  /** The PDF with the typed fields and drawn signature, for a look before sending (nothing is saved). */
  previewContract: ({ id, ...body }: PreviewContractInput & { id: string }) => api.post<unknown, Blob>(`/contracts/${id}/preview`, body, { responseType: 'blob', timeout: 60_000 }),
  /** Fields typed + signature drawn on the site → the server makes the signed PDF and sends it. */
  signContract: ({ id, ...body }: SignContractInput & { id: string }) => post<Contract>(`/contracts/${id}/sign`, body),
  approveContract: (id: string) => post<Contract>(`/contracts/${id}/approve`),
  rejectContract: ({ id, reason }: { id: string; reason: string }) => post<Contract>(`/contracts/${id}/reject`, { reason }),
  deleteContract: (id: string) => del(`/contracts/${id}`),
  notifications: () => get<AppNotification[]>('/notifications'),
  readNotification: (id: string) => post<null>(`/notifications/${id}/read`),
  readAllNotifications: () => post<{ updated: number }>('/notifications/read-all'),
  broadcast: (b: BroadcastInput) => post<{ sent: number }>('/notifications/broadcast', b),
  /** Streams the file as the raw request body; the server stores it and returns a reference to attach. */
  upload: (file: File, onProgress?: (pct: number) => void) => api.post<unknown, Env<UploadResult>>('/uploads', file, {
    params: { name: file.name }, headers: { 'Content-Type': file.type || 'application/octet-stream' }, timeout: 10 * 60_000,
    onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
  }).then((r) => r.data),
};

export const keys = {
  teachers: ['teachers'] as const,
  groups: ['groups'] as const,
  group: (id: string) => ['groups', id] as const,
  attendance: (g: string, d: string) => ['attendance', g, d] as const,
  studentAttendance: (s: string) => ['attendance', 'student', s] as const,
  groupAssignments: (g: string) => ['assignments', 'group', g] as const,
  studentAssignments: (s: string) => ['assignments', 'student', s] as const,
  groupReports: (g: string) => ['reports', 'group', g] as const,
  studentReports: (s: string) => ['reports', 'student', s] as const,
  progress: (s: string) => ['progress', s] as const,
  dashboard: ['dashboard'] as const,
  access: ['access'] as const,
  courses: ['courses'] as const,
  lessons: (from: string, to: string, g?: string) => ['lessons', from, to, g ?? ''] as const,
  tournaments: ['tournaments'] as const,
  tournament: (id: string) => ['tournaments', id] as const,
  materials: ['materials'] as const,
  payments: (month?: string, studentId?: string) => ['payments', month ?? '', studentId ?? ''] as const,
  notifications: ['notifications'] as const,
  contracts: ['contracts'] as const,
};

const opt = (id?: string | null) => ({ enabled: !!id });
export const useTeachers = (enabled = true) => useQuery({ queryKey: keys.teachers, queryFn: schoolApi.teachers, enabled });
export const useGroups = (enabled = true) => useQuery({ queryKey: keys.groups, queryFn: schoolApi.groups, enabled });
export const useGroup = (id?: string) => useQuery({ queryKey: keys.group(id ?? ''), queryFn: () => schoolApi.group(id!), ...opt(id) });
export const useAttendance = (g?: string, d?: string) => useQuery({ queryKey: keys.attendance(g ?? '', d ?? ''), queryFn: () => schoolApi.attendance(g!, d!), enabled: !!g && !!d });
export const useStudentAttendance = (s?: string | null) => useQuery({ queryKey: keys.studentAttendance(s ?? ''), queryFn: () => schoolApi.studentAttendance(s!), ...opt(s) });
export const useGroupAssignments = (g?: string) => useQuery({ queryKey: keys.groupAssignments(g ?? ''), queryFn: () => schoolApi.groupAssignments(g!), ...opt(g) });
export const useStudentAssignments = (s?: string | null) => useQuery({ queryKey: keys.studentAssignments(s ?? ''), queryFn: () => schoolApi.studentAssignments(s!), ...opt(s) });
export const useGroupReports = (g?: string) => useQuery({ queryKey: keys.groupReports(g ?? ''), queryFn: () => schoolApi.groupReports(g!), ...opt(g) });
export const useStudentReports = (s?: string | null) => useQuery({ queryKey: keys.studentReports(s ?? ''), queryFn: () => schoolApi.studentReports(s!), ...opt(s) });
export const useProgress = (s?: string | null) => useQuery({ queryKey: keys.progress(s ?? ''), queryFn: () => schoolApi.progress(s!), ...opt(s) });

/** Self-registered accounts waiting for approval (admins). Polled so the menu badge stays current. */
export const useAccessRequests = (enabled = true) =>
  useQuery({ queryKey: keys.access, queryFn: schoolApi.accessRequests, enabled, refetchInterval: 60_000, refetchOnWindowFocus: true });
export const useDashboard = (enabled = true) => useQuery({ queryKey: keys.dashboard, queryFn: schoolApi.dashboard, enabled });
export const useCourses = (enabled = true) => useQuery({ queryKey: keys.courses, queryFn: schoolApi.courses, enabled });
export const useLessons = (from: string, to: string, g?: string) => useQuery({ queryKey: keys.lessons(from, to, g), queryFn: () => schoolApi.lessons(from, to, g) });
export const useTournaments = () => useQuery({ queryKey: keys.tournaments, queryFn: schoolApi.tournaments });
export const useTournament = (id?: string | null) => useQuery({ queryKey: keys.tournament(id ?? ''), queryFn: () => schoolApi.tournament(id!), ...opt(id) });
export const useMaterials = () => useQuery({ queryKey: keys.materials, queryFn: schoolApi.materials });
export const usePayments = (month?: string, studentId?: string, enabled = true) =>
  useQuery({ queryKey: keys.payments(month, studentId), queryFn: () => schoolApi.payments({ month, studentId }), enabled });
/** Contracts: every contract for admins, the family's own for parents / students. Polled so the admin badge stays current. */
export const useContracts = (enabled = true) =>
  useQuery({ queryKey: keys.contracts, queryFn: () => schoolApi.contracts(), enabled, refetchInterval: 60_000, refetchOnWindowFocus: true });
/** Polled once a minute so the bell picks up new notifications without a reload. */
export const useNotifications = () => useQuery({ queryKey: keys.notifications, queryFn: schoolApi.notifications, refetchInterval: 60_000, refetchOnWindowFocus: true });

/** Mutation that refreshes the given query-key prefixes afterwards. */
export function useSchoolMutation<A, R>(fn: (a: A) => Promise<R>, invalidate: readonly (readonly unknown[])[]) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => invalidate.forEach((k) => qc.invalidateQueries({ queryKey: k as unknown[] })) });
}
