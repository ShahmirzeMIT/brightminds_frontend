import { create } from 'zustand';
interface UiState { siderCollapsed: boolean; toggleSider: () => void; setSiderCollapsed: (v: boolean) => void }
export const useUiStore = create<UiState>((set) => ({
  siderCollapsed: false,
  toggleSider: () => set((s) => ({ siderCollapsed: !s.siderCollapsed })),
  setSiderCollapsed: (siderCollapsed) => set({ siderCollapsed }),
}));
