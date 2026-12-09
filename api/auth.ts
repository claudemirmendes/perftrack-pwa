import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';

interface StoredUser {
  id: string;
  username: string;
  displayName: string;
  password?: string;
  salt?: string;
  passwordHash?: string;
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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { username, password } = req.body as {
      username?: string;
      password?: string;
    };

    const cleanUsername = String(username || '').trim().toLowerCase();
    const cleanPassword = String(password || '');

    if (!cleanUsername || !cleanPassword) {
      return res.status(400).json({ error: 'Informe usuário e senha.' });
    }

    const users = await loadUsers();
    const found = users.find((u) => String(u.username || '').trim().toLowerCase() === cleanUsername);

    if (!found) {
      return res.status(401).json({ error: 'Usuário ou senha inválidos.' });
    }

    let valid = false;
    if (found.salt && found.passwordHash) {
      const attemptHash = hashPassword(cleanPassword, found.salt);
      valid = crypto.timingSafeEqual(
        Buffer.from(attemptHash, 'hex'),
        Buffer.from(found.passwordHash, 'hex')
      );
    } else if (typeof found.password === 'string') {
      valid = found.password === cleanPassword;
    }

    if (!valid) {
      return res.status(401).json({ error: 'Usuário ou senha inválidos.' });
    }

    return res.status(200).json({
      user: {
        id: found.id || `usr_${cleanUsername}`,
        username: cleanUsername,
        displayName: found.displayName || cleanUsername
      }
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno de autenticação.';
    return res.status(500).json({ error: message });
  }
}
