import { useEffect, useState } from 'react';
import { BarChart3, Upload, History, Settings, Activity, Cloud, CloudOff } from 'lucide-react';
import { AppSettings, Workout } from './types/workout';
import {
  deleteWorkout,
  getAllWorkouts,
  loadSettings,
  replaceAllWorkouts,
  resetToSamples,
  saveSettings,
  saveWorkout
} from './lib/db';
import { fetchCloudWorkouts, saveCloudWorkouts } from './lib/api';
import { FixedUser, getLoggedUser, logoutUser } from './lib/auth';
import { LoginScreen } from './components/LoginScreen';
import { DashboardTab } from './components/DashboardTab';
import { ImportTab } from './components/ImportTab';
import { HistoryTab } from './components/HistoryTab';
import { SettingsTab } from './components/SettingsTab';

type TabKey = 'dashboard' | 'import' | 'history' | 'settings';

export default function App() {
  const [user, setUser] = useState<FixedUser | null>(() => getLoggedUser());
  const [tab, setTab] = useState<TabKey>('dashboard');
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [settings, setSettings] = useState<AppSettings>({ openaiApiKey: '' });
  const [cloudStatus, setCloudStatus] = useState<'synced' | 'local'>('local');

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setSettings(loadSettings(user.id));

    (async () => {
      const localList = await getAllWorkouts(user.id);
      if (!cancelled) setWorkouts(localList);

      try {
        const cloud = await fetchCloudWorkouts(user.id);
        if (cancelled) return;
        if (cloud.cloudEnabled) {
          setCloudStatus('synced');
          if (cloud.workouts && cloud.workouts.length > 0) {
            await replaceAllWorkouts(user.id, cloud.workouts);
            const merged = await getAllWorkouts(user.id);
            if (!cancelled) setWorkouts(merged);
          } else if (localList.length > 0) {
            await saveCloudWorkouts(user.id, localList);
          }
        } else {
          setCloudStatus('local');
        }
      } catch {
        if (!cancelled) setCloudStatus('local');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!user) {
    return <LoginScreen onLogin={setUser} />;
  }

  const activeUser = user;

  async function syncToCloud(list: Workout[]) {
    try {
      const res = await saveCloudWorkouts(activeUser.id, list);
      setCloudStatus(res.cloudEnabled ? 'synced' : 'local');
    } catch {
      setCloudStatus('local');
    }
  }

  async function handleSaveWorkout(w: Workout) {
    await saveWorkout(activeUser.id, w);
    const updated = await getAllWorkouts(activeUser.id);
    setWorkouts(updated);
    await syncToCloud(updated);
  }

  async function handleDeleteWorkout(id: string) {
    await deleteWorkout(activeUser.id, id);
    const updated = await getAllWorkouts(activeUser.id);
    setWorkouts(updated);
    await syncToCloud(updated);
  }

  async function handleReplaceWorkouts(list: Workout[]) {
    await replaceAllWorkouts(activeUser.id, list);
    const updated = await getAllWorkouts(activeUser.id);
    setWorkouts(updated);
    await syncToCloud(updated);
  }

  async function handleResetSamples() {
    const updated = await resetToSamples(activeUser.id);
    setWorkouts(updated);
    await syncToCloud(updated);
  }

  function handleSaveSettings(next: AppSettings) {
    saveSettings(activeUser.id, next);
    setSettings(next);
  }

  function handleLogout() {
    logoutUser();
    setUser(null);
    setTab('dashboard');
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col max-w-md mx-auto">
      {/* Header */}
      <header className="safe-top sticky top-0 z-20 bg-[#09090b]/85 backdrop-blur-lg border-b border-surface-800 px-4 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight text-white">PerfTrack</h1>
            <p className="text-[10px] text-zinc-400">Olá, {activeUser.displayName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border ${
              cloudStatus === 'synced'
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : 'bg-surface-800 text-zinc-400 border-surface-700'
            }`}
          >
            {cloudStatus === 'synced' ? (
              <>
                <Cloud className="w-3 h-3" /> Nuvem
              </>
            ) : (
              <>
                <CloudOff className="w-3 h-3" /> Local
              </>
            )}
          </span>
          <span className="text-[11px] text-zinc-500 font-medium">{workouts.length} treinos</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-4 pb-24">
        {tab === 'dashboard' && (
          <DashboardTab workouts={workouts} openaiApiKey={settings.openaiApiKey} />
        )}
        {tab === 'import' && (
          <ImportTab openaiApiKey={settings.openaiApiKey} onSaveWorkout={handleSaveWorkout} />
        )}
        {tab === 'history' && (
          <HistoryTab workouts={workouts} onDelete={handleDeleteWorkout} />
        )}
        {tab === 'settings' && (
          <SettingsTab
            user={activeUser}
            settings={settings}
            workouts={workouts}
            onSaveSettings={handleSaveSettings}
            onReplaceWorkouts={handleReplaceWorkouts}
            onResetSamples={handleResetSamples}
            onLogout={handleLogout}
          />
        )}
      </main>

      {/* iOS Bottom Tab Bar */}
      <nav className="safe-bottom fixed bottom-0 left-0 right-0 z-30 bg-[#121216]/95 backdrop-blur-xl border-t border-surface-800">
        <div className="max-w-md mx-auto grid grid-cols-4 pt-2 pb-1">
          {[
            { key: 'dashboard' as TabKey, label: 'Dashboard', icon: BarChart3 },
            { key: 'import' as TabKey, label: 'Importar', icon: Upload },
            { key: 'history' as TabKey, label: 'Histórico', icon: History },
            { key: 'settings' as TabKey, label: 'Ajustes', icon: Settings }
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={`flex flex-col items-center gap-1 py-1 transition ${
                  active ? 'text-emerald-400' : 'text-zinc-500'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
