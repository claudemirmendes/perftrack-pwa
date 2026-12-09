import type { VercelRequest, VercelResponse } from '@vercel/node';

const GEMINI_INSIGHT_SCHEMA = {
  type: 'OBJECT',
  properties: {
    headline: { type: 'STRING' },
    evolutionAssessment: { type: 'STRING' },
    strengths: { type: 'ARRAY', items: { type: 'STRING' } },
    improvements: { type: 'ARRAY', items: { type: 'STRING' } },
    nextWorkoutPlan: { type: 'STRING' }
  },
  required: ['headline', 'evolutionAssessment', 'strengths', 'improvements', 'nextWorkoutPlan']
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { workouts, modality, apiKeyOverride } = req.body as {
      workouts?: unknown[];
      modality?: string;
      apiKeyOverride?: string;
    };

    const apiKey = apiKeyOverride || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error:
          'GEMINI_API_KEY não configurada. Adicione nas variáveis de ambiente do Vercel ou nas Configurações do app.'
      });
    }

    if (!Array.isArray(workouts) || workouts.length === 0) {
      return res.status(400).json({ error: 'Envie ao menos um treino para gerar insights.' });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [
            {
              text:
                'Você é um treinador esportivo e fisiologista do exercício. ' +
                'Analise o histórico de treinos do usuário em português (PT-BR), avalie taxa de evolução, eficiência cardíaca, zonas de FC, cadência/passada (esteira), velocidade (ciclismo) ou volume/descanso (força). ' +
                'Seja direto, prático e motivador.'
            }
          ]
        },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Modalidade selecionada: ${modality || 'all'}\n\nHistórico de treinos (JSON):\n${JSON.stringify(
                  workouts.slice(0, 20)
                )}`
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: GEMINI_INSIGHT_SCHEMA
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: `Gemini API error: ${errText}` });
    }

    const data = await response.json();
    const content = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!content) {
      return res.status(500).json({ error: 'Resposta vazia da Gemini API.' });
    }

    const report = JSON.parse(content);
    return res.status(200).json({
      report: {
        ...report,
        modality: modality || 'all',
        generatedAt: new Date().toISOString()
      }
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno ao gerar insights.';
    return res.status(500).json({ error: message });
  }
}
