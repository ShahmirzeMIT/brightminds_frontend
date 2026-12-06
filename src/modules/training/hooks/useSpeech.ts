import { useCallback, useEffect } from 'react';
import { useTrainingStore } from '@/stores/training.store';

/** Browser speech synthesis. Cancels before every utterance so playback never overlaps; muting never affects the exercise. */
export function useSpeech(lang: string) {
  const enabled = useTrainingStore((s) => s.soundEnabled); const rate = useTrainingStore((s) => s.voiceRate);
  const speak = useCallback((text: string) => {
    if (!enabled || typeof speechSynthesis === 'undefined') return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = rate; speechSynthesis.speak(u);
  }, [enabled, rate, lang]);
  const stop = useCallback(() => { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); }, []);
  useEffect(() => stop, [stop]);
  return { speak, stop };
}
