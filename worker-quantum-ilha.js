'use strict';

/**
 * ============================================================================
 * WORKER QUÂNTICO DA ILHA AURORA (`worker-quantum-ilha.js`)
 * ============================================================================
 * Gera bits aleatórios quânticos (QRNG) e deriva eventos da Ilha a partir
 * deles. Fase 1: simulador local Qiskit Aer — sem IBM Cloud, custo R$ 0,00.
 *
 * Contrato documentado em CONTEXTO-QUANTUM.md (seções 6 e 7).
 *
 * Regras invioláveis:
 * - Escuta em 127.0.0.1 por padrão (mesma regra do worker-visao-ocr.js).
 * - Nunca inventa aleatoriedade: se o qrng.py falhar, retorna erro honesto.
 * - Não altera identidade, memória nem estado da Ilha — só proposta experimental.
 * - Modo offline: a Ilha funciona sem este worker; ele é opcional.
 * ============================================================================
 *
 * Uso:
 *   node worker-quantum-ilha.js
 *   GET http://127.0.0.1:8815/qrng?bits=100
 *   GET http://127.0.0.1:8815/evento
 *
 * Variáveis de ambiente opcionais:
 *   PORTA_QUANTUM_ILHA (padrão 8815)
 *   HOST_QUANTUM_ILHA (padrão 127.0.0.1)
 *   QUANTUM_PYTHON    (padrão caminho do venv quantum-env)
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
          if (!dados || typeof dados.bits_gerados !== 'number') {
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

/** Escolhe o evento correspondente ao valor quântico (faixa [min, max)). */
function escolherEvento(valor) {
  return EVENTOS.find(e => valor >= e.min && valor < e.max) || EVENTOS[EVENTOS.length - 1];
}

/** Interpreta ?bits= com validação. */
function interpretarParams(url) {
  const bruto = url.searchParams.get('bits');
  if (bruto === null) return { bits: BITS_PADRAO };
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
        endpoints: ['GET /qrng?bits=100', 'GET /evento?bits=100']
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

    if (rota === '/qrng') {
      enviarJson(res, 200, dados);
      return;
    }

    const evento = escolherEvento(dados.valor_quantico);
    enviarJson(res, 200, {
      ...dados,
      evento: {
        tipo: evento.tipo,
        descricao: evento.descricao,
        prob: evento.prob
      }
    });
  } catch (e) {
    enviarJson(res, 500, { erro: `Erro interno do worker: ${e.message}` });
  }
});

servidor.listen(PORTA, HOST, () => {
  console.log(`[worker-quantum-ilha] QRNG quântico em http://${HOST}:${PORTA}`);
  console.log(`[worker-quantum-ilha] Python: ${PYTHON}`);
  console.log(`[worker-quantum-ilha] Script: ${SCRIPT_QRNG}`);
  console.log('[worker-quantum-ilha] Endpoints: GET /qrng?bits=100 | GET /evento');
});

servidor.on('error', (erro) => {
  console.error(`[worker-quantum-ilha] Erro ao subir servidor: ${erro.message}`);
  process.exit(1);
});
