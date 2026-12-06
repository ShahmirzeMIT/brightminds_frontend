import type { AnswerFeedback, Paginated, SessionStarted, TrainingConfig } from '@brightminds/shared';
import { api } from '@/services/api/client';
import { endpoints } from '@/services/api/endpoints';

/** Homework or a tournament attempt: the server then uses that task's settings instead of `config`. */
export type FixedTaskRef = { assignmentId?: string; tournamentId?: string };
export interface ResultRow { id: string; correct: number; total: number; accuracy: number; points: number; digits: number; count: number; intervalMs: number; suspicious: boolean; completedAt: string | null; operation?: string; assignmentId?: string; tournamentId?: string }
export const trainingApi = {
  start: (studentId: string, config: TrainingConfig, fixed?: FixedTaskRef) => api.post<unknown, { data: SessionStarted }>(endpoints.training.sessions, { studentId, config, ...fixed }).then((r) => r.data),
  answer: (sessionId: string, index: number, answer: number | null) => api.post<unknown, { data: AnswerFeedback }>(endpoints.training.answer(sessionId), { index, answer }).then((r) => r.data),
  results: (studentId: string, page = 1, limit = 10) => api.get<unknown, { data: Paginated<ResultRow> }>(endpoints.training.results, { params: { studentId, page, limit } }).then((r) => r.data),
};
