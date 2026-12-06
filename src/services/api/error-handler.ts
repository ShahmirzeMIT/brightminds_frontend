import axios from 'axios';
export class AppError extends Error {
  constructor(public status: number, public code: string, message: string, public details: { path: string; message: string }[] = []) { super(message); }
}
export function normalizeError(err: unknown): AppError {
  if (axios.isAxiosError(err)) {
    const e = err.response?.data?.error;
    if (e) return new AppError(err.response!.status, e.code, e.message, e.details ?? []);
    return new AppError(err.response?.status ?? 0, 'NETWORK_ERROR', 'Cannot reach the server');
  }
  return new AppError(0, 'UNKNOWN', err instanceof Error ? err.message : 'Unknown error');
}
