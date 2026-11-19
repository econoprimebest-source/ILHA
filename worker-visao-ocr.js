'use strict';

/**
 * ============================================================================
 * WORKER DE VISÃO E OCR SOB DEMANDA (`worker-visao-ocr.js`)
 * ============================================================================
 * Camada pesada opcional executada no PC (RTX 2060 6 GB) sob demanda.
 * Regras invioláveis:
 * - Escuta em 127.0.0.1 por padrão (nunca aberto indiscriminadamente na LAN).
 * - Custo R$ 0,00 — zero APIs pagas (DeepSeek, Groq, OpenAI proibidas).
 * - Nunca afirma que um modelo de texto possui visão.
 * - Nunca inventa interpretação quando nenhum modelo visual está disponível.
 * ============================================================================
 */

const http = require('http');

const MODELOS_VISUAIS_CONHECIDOS = [
  /qwen.*vl/i,
  /qwen3\.5/i,
  /gemma3/i,
  /minicpm-v/i,
  /minicpm-o/i,
  /llava/i,
  /glm-ocr/i,
  /moondream/i,
  /bakllava/i
];

function ehModeloVisualConhecido(nomeModelo) {
  return MODELOS_VISUAIS_CONHECIDOS.some(re => re.test(String(nomeModelo || '')));
}

function requisicaoOllama(caminho, metodo = 'GET', corpo = null, timeoutMs = 4000, ollamaUrl = 'http://127.0.0.1:11434') {
  return new Promise((resolve, reject) => {
    const u = new URL(caminho, ollamaUrl);
    const payload = corpo ? JSON.stringify(corpo) : null;
    const req = http.request({
      hostname: u.hostname,
      port: u.port || 11434,
      path: u.pathname + u.search,
      method,
      timeout: timeoutMs,
      headers: payload ? {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      } : {}
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const txt = Buffer.concat(chunks).toString('utf8');
        try {
          resolve({ statusCode: res.statusCode, body: JSON.parse(txt || '{}') });
        } catch (_) {
          resolve({ statusCode: res.statusCode, body: { raw: txt } });
        }
      });
    });
    req.on('timeout', () => { req.destroy(new Error('Timeout ao contatar Ollama local')); });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function detectarModelosVisuaisOllama(ollamaUrl = 'http://127.0.0.1:11434') {
  try {
    const r = await requisicaoOllama('/api/tags', 'GET', null, 1200, ollamaUrl);
    if (r.statusCode !== 200 || !r.body || !Array.isArray(r.body.models)) {
      return { ollamaAtivo: false, modelosVisuais: [] };
    }
    const visuais = r.body.models
      .map(m => m.name)
      .filter(ehModeloVisualConhecido);
    return { ollamaAtivo: true, modelosVisuais: visuais };
  } catch (_) {
    return { ollamaAtivo: false, modelosVisuais: [] };
  }
}

function criarServidorWorkerVisaoOcr({
  porta = Number(process.env.WORKER_VISAO_PORTA || 8820),
  host = process.env.WORKER_VISAO_HOST || '127.0.0.1',
  ollamaUrl = process.env.OLLAMA_URL || 'http://127.0.0.1:11434',
  tokenLan = process.env.WORKER_VISAO_TOKEN || ''
} = {}) {
  const server = http.createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    // Se exposto fora de localhost, exigir token de autorização
    const remoto = req.socket && req.socket.remoteAddress || '';
    const ehLocal = remoto === '127.0.0.1' || remoto === '::1' || remoto === '::ffff:127.0.0.1';
    if (!ehLocal && (!tokenLan || req.headers['x-worker-token'] !== tokenLan)) {
      res.writeHead(403);
      res.end(JSON.stringify({ ok: false, erro: 'Acesso externo bloqueado: requer autorização explícita e token.' }));
      return;
    }

    if (req.method === 'GET' && req.url === '/saude') {
      const det = await detectarModelosVisuaisOllama(ollamaUrl);
      res.writeHead(200);
      res.end(JSON.stringify({
        ok: true,
        servico: 'worker-visao-ocr',
        host,
        ollamaAtivo: det.ollamaAtivo,
        modelosVisuaisDisponiveis: det.modelosVisuais,
        visaoRealPronta: det.ollamaAtivo && det.modelosVisuais.length > 0,
        custoFinanceiro: 'R$ 0,00'
      }));
      return;
    }

    if (req.method === 'POST' && req.url === '/analisar-imagem') {
      const chunks = [];
      req.on('data', c => chunks.push(c));
      req.on('end', async () => {
        try {
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
          const imgB64 = String(body.imagemBase64 || '').replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '').trim();
          const pergunta = String(body.pergunta || 'Descreva objetivamente o conteúdo desta imagem e registre incertezas.').trim();
          if (!imgB64) {
            res.writeHead(400);
            res.end(JSON.stringify({ ok: false, erro: 'imagemBase64 ausente.' }));
            return;
          }

          const det = await detectarModelosVisuaisOllama(ollamaUrl);
          if (!det.ollamaAtivo || det.modelosVisuais.length === 0) {
            res.writeHead(503);
            res.end(JSON.stringify({
              ok: false,
              indisponivel: true,
              erro: 'Nenhum modelo visual local compatível está ativo no Ollama. Interpretação não simulada.'
            }));
            return;
          }

          const modelo = body.modelo && det.modelosVisuais.includes(body.modelo)
            ? body.modelo
            : det.modelosVisuais[0];

          const resp = await requisicaoOllama('/api/chat', 'POST', {
            model: modelo,
            stream: false,
            messages: [{
              role: 'user',
              content: pergunta,
              images: [imgB64]
            }],
            options: { temperature: 0.1 }
          }, 45000, ollamaUrl);

          if (resp.statusCode !== 200 || !resp.body || !resp.body.message) {
            res.writeHead(502);
            res.end(JSON.stringify({ ok: false, erro: 'Falha na inferência visual local do Ollama.' }));
            return;
          }

          res.writeHead(200);
          res.end(JSON.stringify({
            ok: true,
            modeloUtilizado: modelo,
            descricao: resp.body.message.content,
            origem: 'worker-visao-ocr-local'
          }));
        } catch (err) {
          res.writeHead(500);
          res.end(JSON.stringify({ ok: false, erro: err.message }));
        }
      });
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ ok: false, erro: 'Rota não encontrada no worker-visao-ocr.' }));
  });

  return {
    server,
    iniciar: () => new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(porta, host, () => {
        const addr = server.address();
        resolve({ host, porta: addr.port });
      });
    }),
    fechar: () => new Promise(resolve => server.close(() => resolve(true)))
  };
}

if (require.main === module) {
  const w = criarServidorWorkerVisaoOcr();
  w.iniciar().then(info => {
    console.log(`[worker-visao-ocr] Ativo em http://${info.host}:${info.porta} (somente localhost por padrão)`);
  }).catch(err => {
    console.error('[worker-visao-ocr] Erro ao iniciar:', err.message);
    process.exit(1);
  });
}

module.exports = {
  ehModeloVisualConhecido,
  detectarModelosVisuaisOllama,
  criarServidorWorkerVisaoOcr
};
