import type { VercelRequest, VercelResponse } from '@vercel/node';

function getRedisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return { url, token };
}

async function redisCommand(command: string[]) {
  const { url, token } = getRedisConfig();
  if (!url || !token) {
    return { configured: false as const, result: null };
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
  return { configured: true as const, result: data.result };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const userId =
      req.method === 'GET'
        ? String(req.query.userId || '').trim()
        : String(req.body?.userId || '').trim();

    if (!userId || !/^[a-zA-Z0-9_-]{2,40}$/.test(userId)) {
      return res.status(400).json({ error: 'userId inválido.' });
    }

    const key = `perftrack:workouts:${userId}`;

    if (req.method === 'GET') {
      const { configured, result } = await redisCommand(['GET', key]);
      if (!configured) {
        return res.status(200).json({ cloudEnabled: false, workouts: null });
      }
      const workouts = result ? JSON.parse(String(result)) : [];
      return res.status(200).json({ cloudEnabled: true, workouts });
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const workouts = req.body?.workouts;
      if (!Array.isArray(workouts)) {
        return res.status(400).json({ error: 'workouts deve ser um array.' });
      }
      const { configured } = await redisCommand(['SET', key, JSON.stringify(workouts)]);
      return res.status(200).json({
        cloudEnabled: configured,
        savedCount: workouts.length,
        syncedAt: new Date().toISOString()
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno no banco de dados.';
    return res.status(500).json({ error: message });
  }
}
