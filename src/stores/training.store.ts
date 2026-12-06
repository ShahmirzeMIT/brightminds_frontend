import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { trainingConfigSchema, type TrainingConfig } from '@brightminds/shared';

// Exercise configuration. Only non-sensitive preferences are persisted.
interface TrainingConfigState {
  config: TrainingConfig;
  selectedStudentId: string | null;
  soundEnabled: boolean;
  voiceRate: number;
  setConfig: (patch: Partial<TrainingConfig>) => void;
  resetConfig: () => void;
  selectStudent: (id: string | null) => void;
  setSound: (on: boolean) => void;
  setVoiceRate: (r: number) => void;
}
export const useTrainingStore = create<TrainingConfigState>()(persist(
  (set) => ({
    config: trainingConfigSchema.parse({}),
    selectedStudentId: null, soundEnabled: true, voiceRate: 1,
    // Re-validated through zod so an out-of-range value can never reach the engine.
    setConfig: (patch) => set((s) => ({ config: trainingConfigSchema.parse({ ...s.config, ...patch }) })),
    resetConfig: () => set({ config: trainingConfigSchema.parse({}) }),
    selectStudent: (selectedStudentId) => set({ selectedStudentId }),
    setSound: (soundEnabled) => set({ soundEnabled }),
    setVoiceRate: (voiceRate) => set({ voiceRate }),
  }),
  {
    name: 'bm-training-prefs', version: 2,
    partialize: (s) => ({ config: s.config, soundEnabled: s.soundEnabled, voiceRate: s.voiceRate }),
    // v2: numbers are shown big by default (old default 140px looked tiny on the white stage)
    migrate: (state: any, version) => {
      if (version < 2 && state?.config && state.config.fontSize === 140) state.config.fontSize = 300;
      return state;
    },
  },
));
