import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { action, accessToken, docId, jsonPayload } = req.body as {
      action?: 'push' | 'pull';
      accessToken?: string;
      docId?: string;
      jsonPayload?: string;
    };

    if (!accessToken) {
      return res.status(401).json({ error: 'Token OAuth do Google ausente.' });
    }

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    };

    if (action === 'push') {
      if (!jsonPayload) {
        return res.status(400).json({ error: 'jsonPayload é obrigatório para push.' });
      }

      let targetDocId = docId;

      // Create a new Google Doc if none exists yet
      if (!targetDocId) {
        const createRes = await fetch('https://docs.googleapis.com/v1/documents', {
          method: 'POST',
          headers,
          body: JSON.stringify({ title: 'PerfTrack_Backup_JSON' })
        });
        if (!createRes.ok) {
          const text = await createRes.text();
          return res.status(createRes.status).json({ error: `Erro ao criar Google Doc: ${text}` });
        }
        const created = await createRes.json();
        targetDocId = created.documentId;
      }

      // Read current doc to find endIndex so we can replace its body cleanly
      const getRes = await fetch(`https://docs.googleapis.com/v1/documents/${targetDocId}`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (!getRes.ok) {
        const text = await getRes.text();
        return res.status(getRes.status).json({ error: `Erro ao ler Google Doc: ${text}` });
      }
      const doc = await getRes.json();
      const bodyContent = doc?.body?.content || [];
      const lastElement = bodyContent[bodyContent.length - 1];
      const endIndex = lastElement?.endIndex || 1;

      const requests: unknown[] = [];
      if (endIndex > 2) {
        requests.push({
          deleteContentRange: {
            range: { startIndex: 1, endIndex: endIndex - 1 }
          }
        });
      }
      requests.push({
        insertText: {
          location: { index: 1 },
          text: jsonPayload
        }
      });

      const updateRes = await fetch(
        `https://docs.googleapis.com/v1/documents/${targetDocId}:batchUpdate`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({ requests })
        }
      );

      if (!updateRes.ok) {
        const text = await updateRes.text();
        return res.status(updateRes.status).json({ error: `Erro ao atualizar Google Doc: ${text}` });
      }

      return res.status(200).json({
        docId: targetDocId,
        syncedAt: new Date().toISOString()
      });
    }

    if (action === 'pull') {
      if (!docId) {
        return res.status(400).json({ error: 'Informe o ID do Google Doc para restaurar.' });
      }
      const getRes = await fetch(`https://docs.googleapis.com/v1/documents/${docId}`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (!getRes.ok) {
        const text = await getRes.text();
        return res.status(getRes.status).json({ error: `Erro ao ler Google Doc: ${text}` });
      }
      const doc = await getRes.json();
      const parts: string[] = [];
      for (const el of doc?.body?.content || []) {
        for (const pEl of el?.paragraph?.elements || []) {
          if (pEl?.textRun?.content) {
            parts.push(pEl.textRun.content);
          }
        }
      }
      return res.status(200).json({ jsonText: parts.join('').trim() });
    }

    return res.status(400).json({ error: 'Ação inválida. Use "push" ou "pull".' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno na sincronização com Google Docs.';
    return res.status(500).json({ error: message });
  }
}
