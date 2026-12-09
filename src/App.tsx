import { useEffect, useState, useCallback } from 'react';
import {
  BarChart3,
  Upload,
  History,
  Settings,
  Activity,
  Cloud,
  CloudOff,
  RefreshCw
} from 'lucide-react';
import { AppSettings, Workout } from './types/workout';
import {
  deleteWorkout,
  getAllWorkouts,
  getLocalUpdatedAt,
  loadSettings,
  replaceAllWorkouts,
  resetToSamples,
  saveSettings,
  saveWorkout,
  setLocalUpdatedAt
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
  const [syncing, setSyncing] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);

  const reconcileWithCloud = useCallback(async (userId: string): Promise<string> => {
    setSyncing(true);
    try {
      const localList = await getAllWorkouts(userId);
      const localUpdated = getLocalUpdatedAt(userId);
      const cloud = await fetchCloudWorkouts(userId);

      if (!cloud.cloudEnabled) {
        setCloudStatus('local');
        return 'Banco na nuvem ainda não configurado no Vercel (usando modo local).';
      }

      setCloudStatus('synced');
      const cloudTime = cloud.updatedAt ? new Date(cloud.updatedAt).getTime() : 0;
      const localTime = localUpdated ? new Date(localUpdated).getTime() : 0;

      // Cloud is newer (or local has no timestamp yet and cloud has data)
      if (cloud.workouts && cloud.workouts.length > 0 && cloudTime > localTime) {
        await replaceAllWorkouts(userId, cloud.workouts);
        const ts = cloud.updatedAt || new Date().toISOString();
        setLocalUpdatedAt(userId, ts);
        setLastUpdatedAt(ts);
        const refreshed = await getAllWorkouts(userId);
        setWorkouts(refreshed);
        return `Dados atualizados da nuvem (${refreshed.length} treinos mais recentes).`;
      }

      // Local is newer (or cloud is empty)
      if (localTime > cloudTime || (!cloud.workouts?.length && localList.length > 0)) {
        const ts = localUpdated || new Date().toISOString();
        await saveCloudWorkouts(userId, localList, ts);
        setLocalUpdatedAt(userId, ts);
        setLastUpdatedAt(ts);
        return `Dados locais mais recentes enviados para a nuvem (${localList.length} treinos).`;
      }

      if (cloud.updatedAt) {
        setLastUpdatedAt(cloud.updatedAt);
      }
      return 'Tudo já está sincronizado com a versão mais recente!';
    } catch {
      setCloudStatus('local');
      throw new Error('Sem conexão com a nuvem no momento (usando dados locais).');
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setSettings(loadSettings(user.id));
    setLastUpdatedAt(getLocalUpdatedAt(user.id));

    (async () => {
      const localList = await getAllWorkouts(user.id);
      if (!cancelled) setWorkouts(localList);
      try {
        await reconcileWithCloud(user.id);
      } catch {
        // offline fallback already handled
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, reconcileWithCloud]);

  if (!user) {
    return <LoginScreen onLogin={setUser} />;
  }

  const activeUser = user;

  async function pushLocalChange(list: Workout[]) {
    const now = new Date().toISOString();
    setLocalUpdatedAt(activeUser.id, now);
    setLastUpdatedAt(now);
    try {
      const res = await saveCloudWorkouts(activeUser.id, list, now);
      setCloudStatus(res.cloudEnabled ? 'synced' : 'local');
    } catch {
      setCloudStatus('local');
    }
  }

  async function handleSaveWorkout(w: Workout) {
    await saveWorkout(activeUser.id, w);
    const updated = await getAllWorkouts(activeUser.id);
    setWorkouts(updated);
    await pushLocalChange(updated);
  }

  async function handleDeleteWorkout(id: string) {
    await deleteWorkout(activeUser.id, id);
    const updated = await getAllWorkouts(activeUser.id);
    setWorkouts(updated);
    await pushLocalChange(updated);
  }

  async function handleReplaceWorkouts(list: Workout[]) {
    await replaceAllWorkouts(activeUser.id, list);
    const updated = await getAllWorkouts(activeUser.id);
    setWorkouts(updated);
    await pushLocalChange(updated);
  }

  async function handleResetSamples() {
    const updated = await resetToSamples(activeUser.id);
    setWorkouts(updated);
    await pushLocalChange(updated);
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
          <button
            type="button"
            disabled={syncing}
            onClick={() => reconcileWithCloud(activeUser.id).catch(() => {})}
            title="Sincronizar com a nuvem"
            className={`inline-flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full border active:scale-95 transition ${
              cloudStatus === 'synced'
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : 'bg-surface-800 text-zinc-400 border-surface-700'
            }`}
          >
            {syncing ? (
              <RefreshCw className="w-3 h-3 animate-spin" />
            ) : cloudStatus === 'synced' ? (
              <Cloud className="w-3 h-3" />
            ) : (
              <CloudOff className="w-3 h-3" />
            )}
            <span>{syncing ? 'Sinc...' : cloudStatus === 'synced' ? 'Nuvem' : 'Local'}</span>
          </button>
          <span className="text-[11px] text-zinc-500 font-medium">{workouts.length}</span>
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
            onSyncCloud={() => reconcileWithCloud(activeUser.id)}
            lastUpdatedAt={lastUpdatedAt}
            syncing={syncing}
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
