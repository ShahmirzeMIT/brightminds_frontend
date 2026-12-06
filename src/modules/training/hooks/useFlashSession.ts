import { useCallback, useEffect, useRef, useState } from 'react';
import type { AnswerFeedback, SessionStarted, SessionSummary } from '@brightminds/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useTrainingStore } from '@/stores/training.store';
import { framesFor, runFlash, waitUntil } from '../engines/flashTimer';
import { trainingApi, type FixedTaskRef } from '../services/training.service';
import { useSpeech } from './useSpeech';

export const FIRST_COUNTDOWN_MS = 5000; // 5 → 1 before the first example
export type Phase = 'idle' | 'starting' | 'countdown' | 'showing' | 'answering' | 'feedback' | 'finished' | 'error';
const LANG = { az: 'az-AZ', en: 'en-US', ru: 'ru-RU', tr: 'tr-TR' } as const;

export function useFlashSession(locale: keyof typeof LANG) {
  const qc = useQueryClient();
  const { stop } = useSpeech(LANG[locale]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [frame, setFrame] = useState<{ text: string; key: number } | null>(null); // null = blank gap
  const [exampleIndex, setExampleIndex] = useState(0);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [session, setSession] = useState<SessionStarted | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<{ endsAt: number; totalMs: number } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const resolveAnswer = useRef<((v: number | null) => void) | null>(null);

  const halt = useCallback(() => { abort.current?.abort(); resolveAnswer.current?.(null); stop(); }, [stop]);
  useEffect(() => halt, [halt]);
  /** Stop and return to the setup screen. */
  const cancel = useCallback(() => { halt(); setPhase('idle'); setSession(null); }, [halt]);

  const submit = useCallback((v: number | null) => resolveAnswer.current?.(v), []);

  const start = useCallback(async (studentId: string, fixed?: FixedTaskRef) => {
    halt();
    const ac = new AbortController(); abort.current = ac;
    setPhase('starting'); setError(null); setSummary(null); setFeedback(null);
    try {
      // Snapshot config at launch: later setting changes apply to the next session.
      const cfg = useTrainingStore.getState().config;
      const s = await trainingApi.start(studentId, cfg, fixed); setSession(s);
      let counter = 0;
      for (let ei = 0; ei < s.examples.length; ei++) {
        setExampleIndex(ei); setFeedback(null);
        // 5 s countdown before the first example, then the configured pause (shown as a countdown when ≥ 1 s).
        const pauseMs = ei === 0 ? Math.max(FIRST_COUNTDOWN_MS, s.config.startPauseMs) : s.config.startPauseMs;
        const endsAt = performance.now() + pauseMs;
        setCountdown(pauseMs >= 1000 ? { endsAt, totalMs: pauseMs } : null);
        setPhase('countdown'); setFrame(null);
        await waitUntil(endsAt, ac.signal);
        setCountdown(null);

        const { frames, intervalFactor } = framesFor(s.examples[ei]);
        setPhase('showing');
        await runFlash(frames, s.config.intervalMs * intervalFactor, {
          onShow: (_i, text) => { setFrame({ text, key: counter++ }); },
          onHide: () => setFrame(null),
        }, ac.signal);

        // answer window
        setPhase('answering');
        const deadline = performance.now() + s.config.answerPauseSec * 1000;
        const ticker = setInterval(() => setSecondsLeft(Math.max(0, Math.ceil((deadline - performance.now()) / 1000))), 250);
        setSecondsLeft(s.config.answerPauseSec);
        const answer = await Promise.race([
          new Promise<number | null>((res) => { resolveAnswer.current = res; }),
          waitUntil(deadline, ac.signal).then(() => null),
        ]);
        clearInterval(ticker); resolveAnswer.current = null;
        if (ac.signal.aborted) return;

        const fb = await trainingApi.answer(s.sessionId, ei, answer); // correctness is decided by the server only
        setFeedback(fb); setPhase('feedback');
        if (fb.summary) setSummary(fb.summary);
        await waitUntil(performance.now() + s.config.resultPauseMs, ac.signal);
      }
      setPhase('finished');
      ['results', 'students', 'progress', 'assignments', 'tournaments', 'dashboard'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      setError(e?.message ?? 'Error'); setPhase('error');
    }
  }, [halt, qc]);

  return { phase, countdown, frame, exampleIndex, feedback, summary, secondsLeft, session, error, start, submit, cancel };
}
