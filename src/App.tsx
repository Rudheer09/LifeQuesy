import { useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { GlobalOverlays } from './components/GlobalOverlays';
import { Layout } from './components/Layout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { GameProvider } from './context/GameContext';
import { AchievementsPage } from './pages/AchievementsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { BossBattlesPage } from './pages/BossBattlesPage';
import { DailyPlannerPage } from './pages/DailyPlannerPage';
import { DashboardPage } from './pages/DashboardPage';
import { DisciplinePage } from './pages/DisciplinePage';
import { FocusModePage } from './pages/FocusModePage';
import { HabitsPage } from './pages/HabitsPage';
import { LifeControlPage } from './pages/LifeControlPage';
import { LifeGoalsPage } from './pages/LifeGoalsPage';
import { LoopBreakerPage } from './pages/LoopBreakerPage';
import { MindSpacePage } from './pages/MindSpacePage';
import { MoneyIdeasPage } from './pages/MoneyIdeasPage';
import { MotivationPage } from './pages/MotivationPage';
import { MyLifePage } from './pages/MyLifePage';
import { PlayerStatsPage } from './pages/PlayerStatsPage';
import { QuestsPage } from './pages/QuestsPage';
import { ReflectionPage } from './pages/ReflectionPage';
import { SettingsPage } from './pages/SettingsPage';
import type { PageId } from './types/game';

function AppContent() {
  const [activePage, setActivePage] = useState<PageId>('my-life');

  const renderPage = () => {
    switch (activePage) {
      case 'my-life':
        return <MyLifePage />;
      case 'dashboard':
        return <DashboardPage onNavigate={setActivePage} />;
      case 'planner':
        return <DailyPlannerPage />;
      case 'life-control':
        return <LifeControlPage onNavigate={setActivePage} />;
      case 'quests':
        return <QuestsPage />;
      case 'habits':
        return <HabitsPage />;
      case 'discipline':
        return <DisciplinePage />;
      case 'motivation':
        return <MotivationPage />;
      case 'mind-space':
        return <MindSpacePage />;
      case 'loop-breaker':
        return <LoopBreakerPage />;
      case 'reflection':
        return <ReflectionPage />;
      case 'goals':
        return <LifeGoalsPage />;
      case 'money-ideas':
        return <MoneyIdeasPage />;
      case 'stats':
        return <PlayerStatsPage />;
      case 'achievements':
        return <AchievementsPage />;
      case 'bosses':
        return <BossBattlesPage />;
      case 'focus':
        return <FocusModePage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <MyLifePage />;
    }
  };

  return (
    <>
      <Layout activePage={activePage} onNavigate={setActivePage}>
        {renderPage()}
      </Layout>
      <GlobalOverlays />
    </>
  );
}

function AppGate() {
  const { user, loading, isConfigured } = useAuth();
  const [localFallback, setLocalFallback] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen w-full cyber-grid flex items-center justify-center text-cyan-300 font-display text-sm tracking-widest">
        LOADING LIFEQUEST...
      </div>
    );
  }

  if (isConfigured && !user && !localFallback) {
    return <AuthScreen onContinueLocal={() => setLocalFallback(true)} />;
  }

  return (
    <GameProvider>
      <AppContent />
    </GameProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppGate />
    </AuthProvider>
  );
}
