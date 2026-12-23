import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DraftStampHero } from '../components/hero/DraftStampHero';
import { StatusUniverseCarousel } from '../components/worlds/StatusUniverseCarousel';
import { TaskTrayTurntable } from '../components/worlds/TaskTrayTurntable';
import { DraftingJourney } from '../components/worlds/DraftingJourney';
import { WorldBands } from '../components/worlds/WorldBands';
import { TaskDrawer } from '../components/tasks/TaskDrawer';
import { useAuth } from '../context/AuthContext';
import { dashboardApi, tasksApi } from '../lib/api';
import type { DashboardStats, TaskInput } from '../lib/types';

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      setStats(null);
      return;
    }
    let cancelled = false;
    dashboardApi
      .stats()
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch(() => {
        if (!cancelled) setStats(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const handleStampDraft = (title: string) => {
    setDraftTitle(title);
    if (isAuthenticated) {
      setDrawerOpen(true);
    } else {
      navigate(`/register?draft=${encodeURIComponent(title)}`);
    }
  };

  const handleCreateFromHero = async (payload: TaskInput) => {
    await tasksApi.create(payload);
    navigate('/dashboard');
  };

  return (
    <main id="main-content">
      <DraftStampHero onStampDraft={handleStampDraft} isAuthenticated={isAuthenticated} />
      <StatusUniverseCarousel stats={stats} />
      <TaskTrayTurntable />
      <DraftingJourney />
      <WorldBands />

      <TaskDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSubmit={handleCreateFromHero}
        initialTitle={draftTitle}
      />
    </main>
  );
}
