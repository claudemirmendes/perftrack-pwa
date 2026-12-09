import type { VercelRequest, VercelResponse } from '@vercel/node';

const INSIGHT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['headline', 'evolutionAssessment', 'strengths', 'improvements', 'nextWorkoutPlan'],
  properties: {
    headline: { type: 'string' },
    evolutionAssessment: { type: 'string' },
    strengths: { type: 'array', items: { type: 'string' } },
    improvements: { type: 'array', items: { type: 'string' } },
    nextWorkoutPlan: { type: 'string' }
  }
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

    const apiKey = apiKeyOverride || process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error: 'OPENAI_API_KEY não configurada. Adicione nas variáveis de ambiente do Vercel ou nas Configurações do app.'
      });
    }

    if (!Array.isArray(workouts) || workouts.length === 0) {
      return res.status(400).json({ error: 'Envie ao menos um treino para gerar insights.' });
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              'Você é um treinador esportivo e fisiologista do exercício. ' +
              'Analise o histórico de treinos do usuário em português (PT-BR), avalie taxa de evolução, eficiência cardíaca, zonas de FC, cadência/passada (esteira), velocidade (ciclismo) ou volume/descanso (força). ' +
              'Seja direto, prático e motivador.'
          },
          {
            role: 'user',
            content: `Modalidade selecionada: ${modality || 'all'}\n\nHistórico de treinos (JSON):\n${JSON.stringify(workouts.slice(0, 20))}`
          }
        ],
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'workout_insights',
            strict: true,
            schema: INSIGHT_SCHEMA
          }
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: `OpenAI API error: ${errText}` });
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      return res.status(500).json({ error: 'Resposta vazia da OpenAI.' });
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
