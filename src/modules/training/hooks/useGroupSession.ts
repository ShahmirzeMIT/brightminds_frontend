import { useCallback, useEffect, useRef, useState } from 'react';
import type { GroupAnswerFeedback, GroupSessionStarted } from '@brightminds/shared';
import { useQueryClient } from '@tanstack/react-query';
import { schoolApi } from '@/services/school/api';
import { useTrainingStore } from '@/stores/training.store';
import { framesFor, runFlash, waitUntil } from '../engines/flashTimer';
import { FIRST_COUNTDOWN_MS } from './useFlashSession';
import { useSpeech } from './useSpeech';

export type GroupPhase = 'idle' | 'starting' | 'countdown' | 'showing' | 'answering' | 'checking' | 'feedback' | 'finished' | 'error';
const LANG = { az: 'az-AZ', en: 'en-US', ru: 'ru-RU', tr: 'tr-TR' } as const;

/**
 * Teacher-paced classroom session: numbers flash on one big screen, the teacher types every
 * student's answer, the server checks them, and the teacher moves on when the class is ready.
 */
export function useGroupSession(locale: keyof typeof LANG) {
  const qc = useQueryClient();
  const { stop } = useSpeech(LANG[locale]);
  const [phase, setPhase] = useState<GroupPhase>('idle');
  const [frame, setFrame] = useState<{ text: string; key: number } | null>(null);
  const [exampleIndex, setExampleIndex] = useState(0);
  const [session, setSession] = useState<GroupSessionStarted | null>(null);
  const [feedback, setFeedback] = useState<GroupAnswerFeedback | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<{ endsAt: number; totalMs: number } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const counter = useRef(0);

  const cancel = useCallback(() => { abort.current?.abort(); stop(); setPhase('idle'); setSession(null); }, [stop]);
  useEffect(() => () => { abort.current?.abort(); }, []);

  const play = useCallback(async (s: GroupSessionStarted, index: number) => {
    const ac = new AbortController(); abort.current = ac;
    try {
      setExampleIndex(index); setFeedback(null); setFrame(null);
      const pauseMs = index === 0 ? Math.max(FIRST_COUNTDOWN_MS, s.config.startPauseMs) : s.config.startPauseMs;
      const endsAt = performance.now() + pauseMs;
      setCountdown(pauseMs >= 1000 ? { endsAt, totalMs: pauseMs } : null);
      setPhase('countdown');
      await waitUntil(endsAt, ac.signal);
      setCountdown(null);
      const { frames, intervalFactor } = framesFor(s.examples[index]);
      setPhase('showing');
      await runFlash(frames, s.config.intervalMs * intervalFactor, {
        onShow: (_i, text) => { setFrame({ text, key: counter.current++ }); },
        onHide: () => setFrame(null),
      }, ac.signal);
      setPhase('answering');
    } catch (e: any) { if (e?.name !== 'AbortError') { setError(e?.message ?? 'Error'); setPhase('error'); } }
  }, []);

  const start = useCallback(async (groupId: string) => {
    abort.current?.abort();
    setPhase('starting'); setError(null); setFeedback(null);
    try {
      const s = await schoolApi.startGroupSession(groupId, useTrainingStore.getState().config);
      setSession(s);
      await play(s, 0);
    } catch (e: any) { setError(e?.message ?? 'Error'); setPhase('error'); }
  }, [play]);

  const replay = useCallback(() => { if (session) play(session, exampleIndex); }, [session, exampleIndex, play]);

  const submit = useCallback(async (answers: Record<string, number | null>) => {
    if (!session) return;
    setPhase('checking');
    try {
      const fb = await schoolApi.submitGroupAnswers(session.sessionId, exampleIndex, answers);
      setFeedback(fb);
      setPhase(fb.completed ? 'finished' : 'feedback');
      if (fb.completed) ['results', 'students', 'progress', 'groups'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    } catch (e: any) { setError(e?.message ?? 'Error'); setPhase('answering'); }
  }, [session, exampleIndex, qc]);

  const next = useCallback(() => { if (session) play(session, exampleIndex + 1); }, [session, exampleIndex, play]);

  return { phase, countdown, frame, exampleIndex, session, feedback, error, start, submit, next, replay, cancel };
}
