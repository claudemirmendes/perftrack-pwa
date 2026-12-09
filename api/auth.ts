import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';

interface StoredUser {
  id: string;
  username: string;
  displayName: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

const USERS_KEY = 'perftrack:users';

function getRedisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return { url, token };
}

async function redisCommand(command: string[]) {
  const { url, token } = getRedisConfig();
  if (!url || !token) {
    throw new Error('Banco de dados (Upstash Redis) não configurado nas variáveis de ambiente do Vercel.');
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(command)
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upstash Redis error: ${text}`);
  }

  const data = await res.json();
  return data.result;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

async function loadUsers(): Promise<StoredUser[]> {
  const raw = await redisCommand(['GET', USERS_KEY]);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(String(raw));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveUsers(users: StoredUser[]): Promise<void> {
  await redisCommand(['SET', USERS_KEY, JSON.stringify(users)]);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { action, username, password, displayName } = req.body as {
      action?: 'login' | 'register';
      username?: string;
      password?: string;
      displayName?: string;
    };

    const cleanUsername = String(username || '').trim().toLowerCase();
    const cleanPassword = String(password || '');

    if (!cleanUsername || !/^[a-z0-9._-]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({
        error: 'Usuário deve ter entre 3 e 30 caracteres (letras, números, ponto, _ ou -).'
      });
    }

    if (cleanPassword.length < 4) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 4 caracteres.' });
    }

    const users = await loadUsers();

    if (action === 'register') {
      if (users.some((u) => u.username === cleanUsername)) {
        return res.status(409).json({ error: 'Este usuário já existe. Tente fazer login.' });
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const newUser: StoredUser = {
        id: `usr_${crypto.randomBytes(8).toString('hex')}`,
        username: cleanUsername,
        displayName: String(displayName || cleanUsername).trim(),
        salt,
        passwordHash: hashPassword(cleanPassword, salt),
        createdAt: new Date().toISOString()
      };

      users.push(newUser);
      await saveUsers(users);

      return res.status(201).json({
        user: {
          id: newUser.id,
          username: newUser.username,
          displayName: newUser.displayName
        }
      });
    }

    if (action === 'login') {
      const found = users.find((u) => u.username === cleanUsername);
      if (!found) {
        return res.status(401).json({ error: 'Usuário ou senha inválidos.' });
      }

      const attemptHash = hashPassword(cleanPassword, found.salt);
      const valid = crypto.timingSafeEqual(
        Buffer.from(attemptHash, 'hex'),
        Buffer.from(found.passwordHash, 'hex')
      );

      if (!valid) {
        return res.status(401).json({ error: 'Usuário ou senha inválidos.' });
      }

      return res.status(200).json({
        user: {
          id: found.id,
          username: found.username,
          displayName: found.displayName
        }
      });
    }

    return res.status(400).json({ error: 'Ação inválida. Use "login" ou "register".' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno de autenticação.';
    return res.status(500).json({ error: message });
  }
}
