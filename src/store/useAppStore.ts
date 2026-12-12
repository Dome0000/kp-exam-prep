import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemePreference = 'light' | 'dark' | 'system';
export type FontSizePreference = 'normal' | 'large' | 'xlarge';

interface AppState {
  activePackId: string;
  selectedLevelByPack: Record<string, string>;
  onboardingCompleted: boolean;
  targetExamDate: string | null; // YYYY-MM-DD
  dailyGoalItems: number;
  theme: ThemePreference;
  fontSize: FontSizePreference;
  verifiedOnlyPractice: boolean;
  setActivePackId: (packId: string) => void;
  setSelectedLevel: (packId: string, levelId: string) => void;
  completeOnboarding: (params: { targetExamDate: string | null; dailyGoalItems: number }) => void;
  setTargetExamDate: (date: string | null) => void;
  setDailyGoalItems: (count: number) => void;
  setTheme: (theme: ThemePreference) => void;
  setFontSize: (fontSize: FontSizePreference) => void;
  setVerifiedOnlyPractice: (verifiedOnly: boolean) => void;
  resetOnboarding: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activePackId: 'pak-kor',
      selectedLevelByPack: {
        'pak-kor': 'bachelor',
      },
      onboardingCompleted: false,
      targetExamDate: null,
      dailyGoalItems: 15,
      theme: 'light',
      fontSize: 'normal',
      verifiedOnlyPractice: false,
      setActivePackId: (packId) => set({ activePackId: packId }),
      setSelectedLevel: (packId, levelId) =>
        set((state) => ({
          selectedLevelByPack: {
            ...state.selectedLevelByPack,
            [packId]: levelId,
          },
        })),
      completeOnboarding: ({ targetExamDate, dailyGoalItems }) =>
        set({ onboardingCompleted: true, targetExamDate, dailyGoalItems }),
      setTargetExamDate: (targetExamDate) => set({ targetExamDate }),
      setDailyGoalItems: (dailyGoalItems) => set({ dailyGoalItems }),
      setTheme: (theme) => set({ theme }),
      setFontSize: (fontSize) => set({ fontSize }),
      setVerifiedOnlyPractice: (verifiedOnlyPractice) => set({ verifiedOnlyPractice }),
      resetOnboarding: () => set({ onboardingCompleted: false, targetExamDate: null }),
    }),
    {
      name: 'kp-exam-prep-preferences-v2',
    },
  ),
);
