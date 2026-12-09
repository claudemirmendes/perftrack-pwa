import type { VercelRequest, VercelResponse } from '@vercel/node';

const GEMINI_EXTRACTION_SCHEMA = {
  type: 'OBJECT',
  properties: {
    type: {
      type: 'STRING',
      enum: ['cycling', 'strength', 'treadmill', 'running', 'other']
    },
    title: { type: 'STRING' },
    date: { type: 'STRING', description: 'ISO 8601 date string' },
    durationSeconds: { type: 'NUMBER' },
    distanceKm: { type: 'NUMBER', nullable: true },
    activeKcal: { type: 'NUMBER', nullable: true },
    totalKcal: { type: 'NUMBER', nullable: true },
    avgHr: { type: 'NUMBER', nullable: true },
    maxHr: { type: 'NUMBER', nullable: true },
    avgSpeedKmh: { type: 'NUMBER', nullable: true },
    maxSpeedKmh: { type: 'NUMBER', nullable: true },
    avgPaceSecondsPerKm: { type: 'NUMBER', nullable: true },
    maxPaceSecondsPerKm: { type: 'NUMBER', nullable: true },
    steps: { type: 'NUMBER', nullable: true },
    avgCadence: { type: 'NUMBER', nullable: true },
    maxCadence: { type: 'NUMBER', nullable: true },
    avgStrideCm: { type: 'NUMBER', nullable: true },
    maxStrideCm: { type: 'NUMBER', nullable: true },
    vitalityScore: { type: 'NUMBER', nullable: true },
    sourceDevice: { type: 'STRING', nullable: true },
    hrZones: {
      type: 'OBJECT',
      nullable: true,
      properties: {
        lightSeconds: { type: 'NUMBER' },
        intensiveSeconds: { type: 'NUMBER' },
        aerobicSeconds: { type: 'NUMBER' },
        anaerobicSeconds: { type: 'NUMBER' },
        vo2MaxSeconds: { type: 'NUMBER' }
      },
      required: [
        'lightSeconds',
        'intensiveSeconds',
        'aerobicSeconds',
        'anaerobicSeconds',
        'vo2MaxSeconds'
      ]
    },
    aiSummary: { type: 'STRING' }
  },
  required: ['type', 'title', 'date', 'durationSeconds', 'aiSummary']
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { fileBase64, mimeType, apiKeyOverride } = req.body as {
      fileBase64?: string;
      mimeType?: string;
      apiKeyOverride?: string;
    };

    const apiKey = apiKeyOverride || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error:
          'GEMINI_API_KEY não configurada. Adicione nas variáveis de ambiente do Vercel ou nas Configurações do app.'
      });
    }

    if (!fileBase64 || !mimeType) {
      return res.status(400).json({ error: 'Arquivo ausente (fileBase64 e mimeType são obrigatórios).' });
    }

    // Strip data URL prefix if present
    const rawBase64 = fileBase64.includes(',') ? fileBase64.split(',')[1] : fileBase64;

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
                'Você é um especialista em extração de dados de treinos (Mi Fitness, Strava, Apple Fitness, Garmin). ' +
                'Analise a imagem ou PDF e extraia todas as métricas com precisão. ' +
                'Identifique automaticamente o tipo de treino: cycling (ciclismo), strength (musculação/força), treadmill (esteira), running (corrida outdoor) ou other. ' +
                'Converta tempos (HH:MM:SS) para segundos inteiros e paces (ex: 10\'48") para segundos por km (ex: 648). ' +
                'Use null para campos não presentes. Escreva aiSummary em português (PT-BR) em 1 frase curta.'
            }
          ]
        },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: 'Extraia os dados completos deste treino em JSON seguindo exatamente o schema.'
              },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: rawBase64
                }
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: GEMINI_EXTRACTION_SCHEMA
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

    const extracted = JSON.parse(content);
    return res.status(200).json({ workout: extracted });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno ao processar arquivo.';
    return res.status(500).json({ error: message });
  }
}
