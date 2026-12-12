import type { AxiosInstance } from 'axios';
import { firebaseAuth } from '../firebase';
import { normalizeError } from './error-handler';

export function setupInterceptors(api: AxiosInstance) {
  api.interceptors.request.use(async (config) => {
    // Fresh ID token per request (SDK refreshes automatically). Never persisted by us.
    const token = await firebaseAuth.currentUser?.getIdToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });
  api.interceptors.response.use(
    (r) => r.data, // unwrap {success,data,message} envelope → callers read .data
    async (err) => {
      // PDF requests (responseType 'blob') get their JSON error body as a Blob: read it so the real message shows.
      const data = err?.response?.data;
      if (typeof Blob !== 'undefined' && data instanceof Blob && data.type.includes('json')) {
        try { err.response.data = JSON.parse(await data.text()); } catch { /* keep the generic message */ }
      }
      return Promise.reject(normalizeError(err));
    },
  );
}
