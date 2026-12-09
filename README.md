# PerfTrack PWA (iOS + OpenAI + Google Docs Sync)

PWA dark mode otimizado para iPhone (iOS) para acompanhar histórico de performance, taxa de evolução e insights de melhora por modalidade (**Ciclismo**, **Esteira**, **Musculação/Força**, **Corrida**).

## Recursos
- **Importação inteligente de JPG ou PDF** via OpenAI (`gpt-4o-mini` com Structured Outputs): identifica automaticamente o tipo de treino e extrai todas as métricas (duração, distância, calorias, FC média/máx, zonas de FC, velocidade, pace, cadência, passada/stride, Vitality score).
- **Inferências internas (offline)**: calcula taxa de evolução `%`, análise de zonas de FC, cadência na esteira, ritmo no ciclismo e perfil de força.
- **Insights direcionados com IA**: botão para gerar análise completa e plano do próximo treino via OpenAI.
- **Armazenamento local + Google Docs Sync**: dados salvos no IndexedDB do iPhone, backup em JSON e sincronização direta com um Google Doc via OAuth 2.0.

## Deploy Gratuito no Vercel (Frontend + Backend `/api/*`)
1. Suba esta pasta para um repositório no GitHub.
2. Acesse [vercel.com](https://vercel.com), clique em **Add New Project** e importe o repositório.
3. Em **Environment Variables**, adicione:
   - `OPENAI_API_KEY` — sua chave criada em `platform.openai.com/api-keys`
   - `VITE_GOOGLE_CLIENT_ID` *(opcional)* — Client ID OAuth 2.0 do Google Cloud (com Google Docs API e Google Drive API ativadas e a URL do Vercel adicionada em *Authorized JavaScript origins*).
4. Clique em **Deploy**.
5. No iPhone, abra a URL no **Safari → Compartilhar → Adicionar à Tela de Início**.
# perftrack-pwa
