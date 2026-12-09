import { useState } from 'react';
import { Activity, Lock, User, ArrowRight, Loader2, UserPlus } from 'lucide-react';
import { AuthUser, loginRequest, registerRequest } from '../lib/auth';

interface LoginScreenProps {
  onLogin: (user: AuthUser) => void;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user =
        mode === 'login'
          ? await loginRequest(username, password)
          : await registerRequest(username, password, displayName || username);
      onLogin(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro de autenticação.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto">
            <Activity className="w-7 h-7 text-emerald-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">PerfTrack</h1>
          <p className="text-xs text-zinc-400">
            {mode === 'login'
              ? 'Entre com sua conta salva na nuvem'
              : 'Crie sua conta na base de dados'}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-surface-900 border border-surface-700/80 rounded-3xl p-5 space-y-4"
        >
          <div className="grid grid-cols-2 gap-1.5 bg-surface-950 p-1 rounded-xl border border-surface-800">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition ${
                mode === 'login' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition ${
                mode === 'register' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400'
              }`}
            >
              Criar Conta
            </button>
          </div>

          {error && (
            <div className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-xl p-2.5 text-center">
              {error}
            </div>
          )}

          {mode === 'register' && (
            <label className="block">
              <span className="text-[11px] text-zinc-400 font-medium">Nome</span>
              <input
                type="text"
                placeholder="Ex: Claudemir"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 w-full bg-surface-800 border border-surface-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </label>
          )}

          <label className="block">
            <span className="text-[11px] text-zinc-400 font-medium">Usuário</span>
            <div className="mt-1 relative">
              <User className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="seu.usuario"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-surface-800 border border-surface-700 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
          </label>

          <label className="block">
            <span className="text-[11px] text-zinc-400 font-medium">Senha</span>
            <div className="mt-1 relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                placeholder="mínimo 4 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-surface-800 border border-surface-700 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-emerald-500 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Aguarde...</span>
              </>
            ) : mode === 'login' ? (
              <>
                <span>Entrar</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Criar Conta</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
