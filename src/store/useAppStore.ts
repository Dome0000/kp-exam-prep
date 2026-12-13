import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemePreference = 'light' | 'dark' | 'system';
export type FontSizePreference = 'normal' | 'large' | 'xlarge';

interface AppState {
  activePackId: string;
  selectedLevelByPack: Record<string, string>;
  activeProfileByPack: Record<string, string>;
  onboardingCompleted: boolean;
  targetExamDate: string | null; // YYYY-MM-DD
  dailyGoalItems: number;
  theme: ThemePreference;
  fontSize: FontSizePreference;
  verifiedOnlyPractice: boolean;
  setActivePackId: (packId: string) => void;
  setSelectedLevel: (packId: string, levelId: string) => void;
  setActiveProfile: (packId: string, profileId: string) => void;
  selectPackAndProfile: (packId: string, profileId?: string) => void;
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
      activeProfileByPack: {
        'phase-b-computer-core': 'central-general',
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
      setActiveProfile: (packId, profileId) =>
        set((state) => ({
          activeProfileByPack: {
            ...state.activeProfileByPack,
            [packId]: profileId,
          },
        })),
      selectPackAndProfile: (packId, profileId) =>
        set((state) => ({
          activePackId: packId,
          activeProfileByPack: profileId
            ? {
                ...state.activeProfileByPack,
                [packId]: profileId,
              }
            : state.activeProfileByPack,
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
