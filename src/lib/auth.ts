export interface FixedUser {
  id: string;
  username: string;
  password: string;
  displayName: string;
  roleLabel: string;
}

export const FIXED_USERS: FixedUser[] = [
  {
    id: 'user-claudemir',
    username: 'claudemir',
    password: '1234',
    displayName: 'Claudemir',
    roleLabel: 'Atleta Principal'
  },
  {
    id: 'user-convidado',
    username: 'atleta2',
    password: '1234',
    displayName: 'Atleta 2',
    roleLabel: 'Segundo Perfil'
  }
];

const SESSION_KEY = 'perftrack_session_user_id_v1';

export function getLoggedUser(): FixedUser | null {
  const id = localStorage.getItem(SESSION_KEY);
  if (!id) return null;
  return FIXED_USERS.find((u) => u.id === id) || null;
}

export function loginWithCredentials(username: string, password: string): FixedUser | null {
  const normalized = username.trim().toLowerCase();
  const found = FIXED_USERS.find(
    (u) => u.username.toLowerCase() === normalized && u.password === password
  );
  if (found) {
    localStorage.setItem(SESSION_KEY, found.id);
    return found;
  }
  return null;
}

export function logoutUser(): void {
  localStorage.removeItem(SESSION_KEY);
}
