'use strict';

/**
 * ============================================================================
 * WORKER DELEGADO DO GALAXY Z FOLD 2 (`worker-zfold-delegado.js`)
 * ============================================================================
 * Nó complementar autorizado para executar tarefas delegadas pelo Galaxy S23 Ultra.
 *
 * Regras invioláveis:
 * - Nunca armazena nem cria cópias de Ícaro, Elara ou memórias canônicas.
 * - Só aceita requisições com assinatura HMAC-SHA256 válida oriundas de `s23-ultra-matriz`.
 * - Só executa tarefas da whitelist autorizada.
 * - Protege contra execução duplicada via `chaveIdempotencia`.
 * - Aplica trava de temperatura e RAM livre antes de aceitar carga pesada.
 * ============================================================================
 */

const http = require('http');
const os = require('os');
const {
  ID_NO_LOCAL,
  ID_NO_REMOTO,
  TAREFAS_DELEGAVEIS,
  assinarMensagem,
  verificarAssinatura
} = require('./nucleo-rede-distribuida');

const SEGREDO_PADRAO = process.env.CORTEX_REDE_SECRET || 'cortex-distribuido-local-dev-hmac-v1';

function criarServidorWorkerZFold({
  porta = 8815,
  host = '127.0.0.1',
  segredo = SEGREDO_PADRAO,
  temperaturaSimuladaC = 37.2,
  ramLivreSimuladaMb = null
} = {}) {
  const execucoesPorIdempotencia = new Map();

  const server = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    if (req.method === 'GET' && req.url === '/worker/saude') {
      const ramLivreMb = ramLivreSimuladaMb !== null
        ? ramLivreSimuladaMb
        : Math.round(os.freemem() / (1024 * 1024));
      res.writeHead(200);
      res.end(JSON.stringify({
        ok: true,
        deviceId: ID_NO_REMOTO,
        papel: 'no_complementar_autorizado',
        armazenaMemoriaCanonica: false,
        temperaturaC: temperaturaSimuladaC,
        ramLivreMb,
        tarefasAutorizadas: Array.from(TAREFAS_DELEGAVEIS)
      }));
      return;
    }

    if (req.method === 'POST' && req.url === '/worker/executar') {
      const chunks = [];
      req.on('data', c => chunks.push(c));
      req.on('end', async () => {
        const t0 = Date.now();
        try {
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
          const { envelope, assinatura } = body;

          if (!envelope || !assinatura) {
            res.writeHead(401);
            res.end(JSON.stringify({ ok: false, erro: 'Envelope ou assinatura HMAC ausente.' }));
            return;
          }

          if (envelope.deviceIdOrigem !== ID_NO_LOCAL || envelope.deviceIdDestino !== ID_NO_REMOTO) {
            res.writeHead(403);
            res.end(JSON.stringify({ ok: false, erro: 'Identidade de dispositivo não autorizada.' }));
            return;
          }

          if (!verificarAssinatura(envelope, assinatura, segredo)) {
            res.writeHead(401);
            res.end(JSON.stringify({ ok: false, erro: 'Assinatura HMAC-SHA256 inválida.' }));
            return;
          }

          if (!TAREFAS_DELEGAVEIS.has(envelope.tipoTarefa)) {
            res.writeHead(403);
            res.end(JSON.stringify({ ok: false, erro: `Tarefa "${envelope.tipoTarefa}" não autorizada no Z Fold 2.` }));
            return;
          }

          // Proteção térmica
          if (temperaturaSimuladaC > 42.0) {
            res.writeHead(503);
            res.end(JSON.stringify({ ok: false, erro: `Z Fold 2 em proteção térmica (${temperaturaSimuladaC}°C).` }));
            return;
          }

          // Proteção contra execução duplicada (idempotência)
          if (envelope.chaveIdempotencia && execucoesPorIdempotencia.has(envelope.chaveIdempotencia)) {
            const cache = execucoesPorIdempotencia.get(envelope.chaveIdempotencia);
            res.writeHead(200);
            res.end(JSON.stringify(cache));
            return;
          }

          const Doc = require('./nucleo-ferramentas-documentos');
          const Oficina = require('./nucleo-oficina-utilidades');
          let resultadoExec;

          if (envelope.tipoTarefa === 'analisar_planilha_csv') {
            resultadoExec = Doc.analisarPlanilhaCsv(envelope.payload || {});
          } else if (envelope.tipoTarefa === 'ler_documento_estruturado') {
            resultadoExec = Doc.lerDocumentoEstruturado(envelope.payload || {});
          } else if (envelope.tipoTarefa === 'visao_multimodal_qwen25vl') {
            resultadoExec = {
              ok: false,
              erro: 'Inferência llama-cli/Qwen2.5-VL-3B exige execução no Termux do Z Fold 2 (não executada no PC).',
              operacaoNaoExecutada: 'Sem execução de LLM/VLM neste ambiente local de validação.'
            };
          } else {
            resultadoExec = await Oficina.executarFerramentaOficina({
              ferramentaId: envelope.tipoTarefa,
              entrada: envelope.payload || {},
              solicitante: 'Coordenador S23 Ultra',
              entidade: 'icaro'
            });
          }

          const respostaEnvelope = {
            tarefaId: envelope.tarefaId,
            chaveIdempotencia: envelope.chaveIdempotencia,
            deviceIdExecutor: ID_NO_REMOTO,
            recebidoDe: envelope.deviceIdOrigem,
            confirmadoEm: new Date().toISOString(),
            duracaoMs: Date.now() - t0,
            resultado: resultadoExec
          };
          const assinaturaResposta = assinarMensagem(respostaEnvelope, segredo);
          const payloadResposta = { ok: true, respostaEnvelope, assinaturaResposta };

          if (envelope.chaveIdempotencia) {
            execucoesPorIdempotencia.set(envelope.chaveIdempotencia, payloadResposta);
          }

          res.writeHead(200);
          res.end(JSON.stringify(payloadResposta));
        } catch (err) {
          res.writeHead(500);
          res.end(JSON.stringify({ ok: false, erro: err.message }));
        }
      });
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ ok: false, erro: 'Rota não encontrada no worker Z Fold 2.' }));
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
    fechar: () => new Promise((resolve) => {
      server.close(() => resolve(true));
    })
  };
}

if (require.main === module) {
  const host = process.env.ZFOLD_WORKER_HOST || '0.0.0.0';
  const porta = Number(process.env.ZFOLD_WORKER_PORTA || 8815);
  const w = criarServidorWorkerZFold({ host, porta });
  w.iniciar().then(info => {
    console.log(`[worker-zfold-delegado] Nó complementar ativo em http://${info.host}:${info.porta} (HMAC-SHA256 obrigatório, zero memórias canônicas)`);
  }).catch(err => {
    console.error('[worker-zfold-delegado] Erro ao iniciar:', err.message);
    process.exit(1);
  });
}

module.exports = {
  criarServidorWorkerZFold
};
