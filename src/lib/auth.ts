export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
}

const SESSION_KEY = 'perftrack_session_user_v2';

export function getLoggedUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed && parsed.id && parsed.username) return parsed;
  } catch {
    // ignore
  }
  return null;
}

export function saveLoggedUser(user: AuthUser): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

export function logoutUser(): void {
  localStorage.removeItem(SESSION_KEY);
}

export async function loginRequest(username: string, password: string): Promise<AuthUser> {
  const res = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'login', username, password })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Erro ao fazer login.');
  }
  saveLoggedUser(data.user);
  return data.user as AuthUser;
}

export async function registerRequest(
  username: string,
  password: string,
  displayName: string
): Promise<AuthUser> {
  const res = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'register', username, password, displayName })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Erro ao criar conta.');
  }
  saveLoggedUser(data.user);
  return data.user as AuthUser;
}
