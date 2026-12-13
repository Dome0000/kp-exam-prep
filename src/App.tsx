import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { LessonsPage } from '@/pages/LessonsPage';
import { LessonDetailPage } from '@/pages/LessonDetailPage';
import { PracticeHubPage } from '@/pages/PracticeHubPage';
import { PracticeSessionPage } from '@/pages/PracticeSessionPage';
import { MockHubPage } from '@/pages/MockHubPage';
import { MockSharePage } from '@/pages/MockSharePage';
import { MockExamPage } from '@/pages/MockExamPage';
import { MockResultPage } from '@/pages/MockResultPage';
import { ReviewHubPage } from '@/pages/ReviewHubPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { ProfilesPage } from '@/pages/ProfilesPage';
import { CustomProfileBuilderPage } from '@/pages/CustomProfileBuilderPage';
import { useAppStore } from '@/store/useAppStore';

function RootRedirect() {
  const onboardingCompleted = useAppStore((s) => s.onboardingCompleted);
  return <Navigate to={onboardingCompleted ? '/dashboard' : '/onboarding'} replace />;
}

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<RootRedirect />} />
          <Route path="onboarding" element={<OnboardingPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="learn" element={<LessonsPage />} />
          <Route path="learn/:packId/:lessonId" element={<LessonDetailPage />} />
          <Route path="practice" element={<PracticeHubPage />} />
          <Route path="practice/run" element={<PracticeSessionPage />} />
          <Route path="mock" element={<MockHubPage />} />
          <Route path="mock/share" element={<MockSharePage />} />
          <Route path="mock/run/:sessionId" element={<MockExamPage />} />
          <Route path="mock/result/:sessionId" element={<MockResultPage />} />
          <Route path="review" element={<ReviewHubPage />} />
          <Route path="profiles" element={<ProfilesPage />} />
          <Route path="profiles/builder" element={<CustomProfileBuilderPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

export default App;
