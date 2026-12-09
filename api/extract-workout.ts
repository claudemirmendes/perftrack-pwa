import type { VercelRequest, VercelResponse } from '@vercel/node';

const EXTRACTION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'type',
    'title',
    'date',
    'durationSeconds',
    'distanceKm',
    'activeKcal',
    'totalKcal',
    'avgHr',
    'maxHr',
    'avgSpeedKmh',
    'maxSpeedKmh',
    'avgPaceSecondsPerKm',
    'maxPaceSecondsPerKm',
    'steps',
    'avgCadence',
    'maxCadence',
    'avgStrideCm',
    'maxStrideCm',
    'vitalityScore',
    'sourceDevice',
    'hrZones',
    'aiSummary'
  ],
  properties: {
    type: {
      type: 'string',
      enum: ['cycling', 'strength', 'treadmill', 'running', 'other']
    },
    title: { type: 'string' },
    date: { type: 'string', description: 'ISO 8601 date string' },
    durationSeconds: { type: 'number' },
    distanceKm: { type: ['number', 'null'] },
    activeKcal: { type: ['number', 'null'] },
    totalKcal: { type: ['number', 'null'] },
    avgHr: { type: ['number', 'null'] },
    maxHr: { type: ['number', 'null'] },
    avgSpeedKmh: { type: ['number', 'null'] },
    maxSpeedKmh: { type: ['number', 'null'] },
    avgPaceSecondsPerKm: { type: ['number', 'null'] },
    maxPaceSecondsPerKm: { type: ['number', 'null'] },
    steps: { type: ['number', 'null'] },
    avgCadence: { type: ['number', 'null'] },
    maxCadence: { type: ['number', 'null'] },
    avgStrideCm: { type: ['number', 'null'] },
    maxStrideCm: { type: ['number', 'null'] },
    vitalityScore: { type: ['number', 'null'] },
    sourceDevice: { type: ['string', 'null'] },
    hrZones: {
      type: ['object', 'null'],
      additionalProperties: false,
      required: [
        'lightSeconds',
        'intensiveSeconds',
        'aerobicSeconds',
        'anaerobicSeconds',
        'vo2MaxSeconds'
      ],
      properties: {
        lightSeconds: { type: 'number' },
        intensiveSeconds: { type: 'number' },
        aerobicSeconds: { type: 'number' },
        anaerobicSeconds: { type: 'number' },
        vo2MaxSeconds: { type: 'number' }
      }
    },
    aiSummary: { type: 'string' }
  }
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { fileBase64, mimeType, fileName, apiKeyOverride } = req.body as {
      fileBase64?: string;
      mimeType?: string;
      fileName?: string;
      apiKeyOverride?: string;
    };

    const apiKey = apiKeyOverride || process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error: 'OPENAI_API_KEY não configurada. Adicione nas variáveis de ambiente do Vercel ou nas Configurações do app.'
      });
    }

    if (!fileBase64 || !mimeType) {
      return res.status(400).json({ error: 'Arquivo ausente (fileBase64 e mimeType são obrigatórios).' });
    }

    const isPdf = mimeType === 'application/pdf';
    const dataUrl = fileBase64.startsWith('data:') ? fileBase64 : `data:${mimeType};base64,${fileBase64}`;

    const filePart = isPdf
      ? {
          type: 'file',
          file: {
            filename: fileName || 'treino.pdf',
            file_data: dataUrl
          }
        }
      : {
          type: 'image_url',
          image_url: {
            url: dataUrl,
            detail: 'high'
          }
        };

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
              'Você é um especialista em extração de dados de treinos (Mi Fitness, Strava, Apple Fitness, Garmin). ' +
              'Analise a imagem ou PDF e extraia todas as métricas com precisão. ' +
              'Identifique automaticamente o tipo de treino: cycling (ciclismo), strength (musculação/força), treadmill (esteira), running (corrida outdoor) ou other. ' +
              'Converta tempos (HH:MM:SS) para segundos inteiros e paces (ex: 10\'48") para segundos por km (ex: 648). ' +
              'Use null para campos não presentes. Escreva aiSummary em português (PT-BR) em 1 frase curta.'
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Extraia os dados completos deste treino em JSON seguindo exatamente o schema.'
              },
              filePart
            ]
          }
        ],
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'workout_extraction',
            strict: true,
            schema: EXTRACTION_SCHEMA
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

    const extracted = JSON.parse(content);
    return res.status(200).json({ workout: extracted });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno ao processar arquivo.';
    return res.status(500).json({ error: message });
  }
}
