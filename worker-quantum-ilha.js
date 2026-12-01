'use strict';

/**
 * ============================================================================
 * WORKER QUÂNTICO DA ILHA AURORA (`worker-quantum-ilha.js`) — Fase 1.1
 * ============================================================================
 * Gera bits aleatórios quânticos (QRNG) e deriva eventos da Ilha a partir
 * deles. Fase 1: simulador local Qiskit Aer — sem IBM Cloud, custo R$ 0,00.
 *
 * Fase 1.1: CACHE PRÉ-GERADO (pool). O qrng.py leva ~1,7s por chamada; com
 * um pool de amostras pré-geradas, GET /evento responde em <100ms.
 *
 * Contrato documentado em CONTEXTO-QUANTUM.md (seções 6 e 7) e validado
 * por testes-quantum-ilha.js — PRESERVADO NESTA REESCRITA:
 * - /evento devolve { timestamp, fonte:'qiskit-aer-local', bits_gerados:100,
 *   valor_quantico, zeros, uns, evento:{ tipo, descricao, prob } }
 * - Faixas do evento derivam do valor_quantico uniforme [0,1) do qrng.py
 *   (53 qubits) — NUNCA de uns/bits, que colapsa tudo em 'calmaria'.
 * - /qrng?bits=N continua com chamada direta ao Python (contrato exato).
 * - ?bits inválido → 400; rota desconhecida → 404.
 *
 * Regras invioláveis:
 * - Escuta em 127.0.0.1 por padrão.
 * - Nunca inventa aleatoriedade: pool vazio responde 503 honesto.
 * - Não altera identidade, memória nem estado da Ilha — só proposta experimental.
 * - Modo offline: a Ilha funciona sem este worker; ele é opcional.
 * ============================================================================
 *
 * Uso:
 *   node worker-quantum-ilha.js
 *   GET http://127.0.0.1:8815/qrng?bits=100
 *   GET http://127.0.0.1:8815/evento
 *   GET http://127.0.0.1:8815/pool          (status do cache)
 *
 * Variáveis de ambiente opcionais:
 *   PORTA_QUANTUM_ILHA    (padrão 8815)
 *   HOST_QUANTUM_ILHA     (padrão 127.0.0.1)
 *   QUANTUM_PYTHON        (padrão caminho do venv quantum-env)
 *   QUANTUM_POOL_SIZE     (padrão 120 amostras — 100 do teste + margem)
 *   QUANTUM_POOL_MIN      (padrão 20 — abaixo disso, repõe em background)
 *   QUANTUM_POOL_PARALLEL (padrão 4 processos Python simultâneos)
 */

const http = require('http');
const path = require('path');
const { execFile } = require('child_process');

const PORTA = Number(process.env.PORTA_QUANTUM_ILHA || 8815);
const HOST = process.env.HOST_QUANTUM_ILHA || '127.0.0.1';
const PYTHON = process.env.QUANTUM_PYTHON ||
  'C:\\Users\\Rafael\\nexa-clean\\quantum-env\\Scripts\\python.exe';
const SCRIPT_QRNG = path.join(__dirname, 'qrng.py');

const BITS_PADRAO = 100;
const BITS_MAX = 100000;
const TIMEOUT_MS = 20000; // Python + Qiskit levam ~1-2s por chamada

// POOL DE AMOSTRAS QUÂNTICAS (cada amostra = 1 saída completa do qrng.py)
const TAMANHO_POOL = Number(process.env.QUANTUM_POOL_SIZE || 120);
const POOL_MINIMO = Number(process.env.QUANTUM_POOL_MIN || 20);
const PARALELISMO = Number(process.env.QUANTUM_POOL_PARALLEL || 4);

let poolAmostras = [];
let gerandoPool = false;

/**
 * Eventos da Ilha e probabilidades (CONTEXTO-QUANTUM.md, seção 6).
 * Faixas de valor_quantico = [min, max).
 */
const EVENTOS = [
  {
    tipo: 'pantera',
    descricao: 'A Pantera das Sombras aparece no horizonte',
    prob: 0.05,
    min: 0.00,
    max: 0.05
  },
  {
    tipo: 'tempestade',
    descricao: 'Uma tempestade súbita escurece os céus da Ilha',
    prob: 0.10,
    min: 0.05,
    max: 0.15
  },
  {
    tipo: 'milagre',
    descricao: 'Um Milagre raro floresce — a Ilha recebe um recurso precioso',
    prob: 0.08,
    min: 0.15,
    max: 0.23
  },
  {
    tipo: 'vento',
    descricao: 'O vento muda de direção e traz novas possibilidades',
    prob: 0.15,
    min: 0.23,
    max: 0.38
  },
  {
    tipo: 'calmaria',
    descricao: 'Calmaria na Ilha — o dia segue em paz',
    prob: 0.62,
    min: 0.38,
    max: 1.01
  }
];

/** Chama qrng.py via child_process e retorna o JSON por ele emitido. */
function chamarQrNg(bits) {
  return new Promise((resolve, reject) => {
    execFile(
      PYTHON,
      [SCRIPT_QRNG, String(bits)],
      { timeout: TIMEOUT_MS, windowsHide: true, maxBuffer: 1024 * 1024 },
      (erro, stdout, stderr) => {
        if (erro) {
          reject(new Error(`Falha ao executar qrng.py: ${(stderr || erro.message || '').trim()}`));
          return;
        }
        try {
          const dados = JSON.parse(String(stdout).trim());
          if (!dados || typeof dados.valor_quantico !== 'number') {
            reject(new Error('qrng.py retornou JSON fora do contrato.'));
            return;
          }
          resolve(dados);
        } catch (e) {
          reject(new Error(`qrng.py retornou JSON inválido: ${e.message}`));
        }
      }
    );
  });
}

/**
 * Preenche o pool com `tamanho` amostras completas do qrng.py.
 * Executa até PARALELISMO processos Python em paralelo (cada um leva ~1,7s).
 * Nunca lança: falhas individuais são logadas e o pool segue com o que tem.
 */
function gerarPoolBits(tamanho = TAMANHO_POOL) {
  if (gerandoPool) return Promise.resolve();
  gerandoPool = true;

  const alvo = Math.max(0, tamanho);
  let geradosNesteLote = 0;
  const fila = [];

  const proximo = () => {
    if (geradosNesteLote >= alvo) return Promise.resolve();
    geradosNesteLote++;
    return chamarQrNg(BITS_PADRAO)
      .then((dados) => {
        poolAmostras.push(dados);
      })
      .catch((e) => {
        console.error('[POOL] erro ao gerar amostra:', e.message);
      })
      .then(proximo);
  };

  for (let i = 0; i < Math.min(PARALELISMO, alvo); i++) {
    fila.push(proximo());
  }

  return Promise.all(fila).then(() => {
    gerandoPool = false;
    console.log(`[POOL] ${poolAmostras.length} amostras quânticas em cache (alvo ${TAMANHO_POOL})`);
  });
}

/**
 * Consome `qtd` amostras do pool.
 * Retorna null se o pool estiver vazio (chamador responde 503 honesto).
 */
function consumirBits(qtd = 1) {
  if (poolAmostras.length < Math.max(1, qtd)) return null;
  return poolAmostras.splice(0, qtd);
}

/**
 * Escolhe o evento a partir do valor_quantico UNIFORME [0,1) do qrng.py.
 * (NÃO usa uns/bits: essa fração concentra em ~0.5 e mata pantera/tempestade/
 * milagre/vento — aviso explícito no docstring do qrng.py, linha 38.)
 */
function escolherEvento(valor) {
  return EVENTOS.find(e => valor >= e.min && valor < e.max) || EVENTOS[EVENTOS.length - 1];
}

/** Monta a resposta de /evento a partir de uma amostra do pool. */
function eventoDaAmostra(amostra) {
  const evento = escolherEvento(amostra.valor_quantico);
  return {
    timestamp: amostra.timestamp || new Date().toISOString(),
    fonte: 'qiskit-aer-local',
    modo: 'pool-cache',
    bits_gerados: amostra.bits_gerados,
    valor_quantico: amostra.valor_quantico,
    zeros: amostra.zeros,
    uns: amostra.uns,
    evento: {
      tipo: evento.tipo,
      descricao: evento.descricao,
      prob: evento.prob
    }
  };
}

/** Interpreta ?bits= com validação. */
function interpretarParams(url) {
  const bruto = url.searchParams.get('bits');
  if (bruto === null) return { bits: BITS_PADRAO, ausente: true };
  const bits = Number(bruto);
  if (!Number.isInteger(bits) || bits < 1 || bits > BITS_MAX) {
    return { erro: `Parâmetro bits deve ser inteiro entre 1 e ${BITS_MAX}.` };
  }
  return { bits };
}

function enviarJson(res, status, corpo) {
  const texto = JSON.stringify(corpo, null, 2);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(texto)
  });
  res.end(texto);
}

const servidor = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const rota = url.pathname.replace(/\/+$/, '') || '/';

    if (rota === '/') {
      enviarJson(res, 200, {
        servico: 'worker-quantum-ilha',
        fonte: 'qiskit-aer-local',
        modo: 'pool-cache',
        pool: poolAmostras.length,
        endpoints: ['GET /qrng?bits=100', 'GET /evento?bits=100', 'GET /pool']
      });
      return;
    }

    if (rota === '/pool') {
      enviarJson(res, 200, {
        servico: 'worker-quantum-ilha',
        pool: poolAmostras.length,
        alvo: TAMANHO_POOL,
        minimo: POOL_MINIMO,
        gerando: gerandoPool
      });
      return;
    }

    if (rota !== '/qrng' && rota !== '/evento') {
      enviarJson(res, 404, { erro: `Rota desconhecida: ${rota}` });
      return;
    }

    const params = interpretarParams(url);
    if (params.erro) {
      enviarJson(res, 400, { erro: params.erro });
      return;
    }

    // /qrng: chamada direta ao Python (contrato exato de CONTEXTO-QUANTUM.md).
    if (rota === '/qrng' || !params.ausente) {
      let dados;
      try {
        dados = await chamarQrNg(params.bits);
      } catch (e) {
        // Honesty sobre limitações: sem simular aleatoriedade na mentira.
        enviarJson(res, 503, {
          erro: e.message,
          dica: 'Verifique o venv quantum-env (CONTEXTO-QUANTUM.md, seção 4.1).'
        });
        return;
      }
      enviarJson(res, 200, dados);
      return;
    }

    // /evento (padrão): consome do pool pré-gerado — resposta em <100ms.
    const amostras = consumirBits(1);
    if (!amostras) {
      enviarJson(res, 503, {
        erro: 'Pool quântico vazio ou em regeneração — tente novamente em instantes.',
        pool: poolAmostras.length,
        gerando: gerandoPool
      });
      return;
    }

    enviarJson(res, 200, eventoDaAmostra(amostras[0]));
  } catch (e) {
    enviarJson(res, 500, { erro: `Erro interno do worker: ${e.message}` });
  }
});

/** Repõe o pool em background quando abaixo do mínimo. */
function iniciarManutencaoPool() {
  setInterval(() => {
    if (!gerandoPool && poolAmostras.length < POOL_MINIMO) {
      const faltam = TAMANHO_POOL - poolAmostras.length;
      console.log(`[POOL] reposição: ${poolAmostras.length} < ${POOL_MINIMO} (+${faltam})`);
      gerarPoolBits(faltam);
    }
  }, 3000).unref();
}

// INICIALIZAÇÃO: preenche o pool antes de aceitar conexões (design original).
gerarPoolBits(TAMANHO_POOL).then(() => {
  servidor.listen(PORTA, HOST, () => {
    console.log(`[WORKER] Quantum rodando em http://localhost:${PORTA}`);
    console.log(`[WORKER] Pool inicial: ${poolAmostras.length} amostras`);
    console.log(`[WORKER] Python: ${PYTHON}`);
    console.log('[WORKER] Endpoints: GET /qrng?bits=100 | GET /evento | GET /pool');
    iniciarManutencaoPool();
  });
});

servidor.on('error', (erro) => {
  console.error(`[WORKER] Erro ao subir servidor: ${erro.message}`);
  process.exit(1);
});
