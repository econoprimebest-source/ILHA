'use strict';

/**
 * ============================================================================
 * NÚCLEO DE LEITURA MULTIMODAL (`nucleo-leitura-multimodal.js`)
 * ============================================================================
 * Infraestrutura compartilhada para Ícaro (8793) e Elara (8794), com isolamento
 * estrito de anexos e contexto por entidade (`anexos-icaro/` e `anexos-elara/`).
 *
 * Duas marchas (100% MÓVEL — ZERO DEPENDÊNCIA DO PC):
 * - Camada Leve 24/7 (CPU pura, roda direto no S23 Ultra): PDF, DOCX, XLSX, CSV,
 *   TXT, MD, HTML, JSON, ZIP (via `leitor_multimodal.py` + validação de segurança).
 * - Camada Pesada Sob Demanda (Nó Complementar Galaxy Z Fold 2 via LAN/Tailscale):
 *   Visão/processamento auxiliar com healthcheck < 1,4s e fallback honesto (nunca
 *   inventa conteúdo e nunca depende do PC).
 * ============================================================================
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const http = require('http');
const { execFile } = require('child_process');

const RAIZ = __dirname;
const SCRIPT_PYTHON = path.join(RAIZ, 'leitor_multimodal.py');
const TAMANHO_MAX_BYTES = 25 * 1024 * 1024; // 25 MB

const EXTENSOES_PERMITIDAS = new Set([
  '.pdf', '.docx', '.xlsx', '.csv', '.txt', '.md', '.html', '.htm',
  '.json', '.js', '.py', '.jpg', '.jpeg', '.png', '.webp', '.zip'
]);

const EXTENSOES_IMAGEM = new Set(['.jpg', '.jpeg', '.png', '.webp']);

// Índice em memória isolado por entidade (jamais mistura Ícaro e Elara)
const anexosPorEntidade = {
  icaro: [],
  elara: []
};

function normalizarEntidade(entidade) {
  const e = String(entidade || 'icaro').toLowerCase().trim();
  return (e === 'elara' || e === 'lara') ? 'elara' : 'icaro';
}

function sanitizarNomeArquivo(nome) {
  const base = path.basename(String(nome || 'anexo.txt').replace(/\\/g, '/'));
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'anexo.txt';
}

function obterDiretorioAnexos(entidade) {
  const ent = normalizarEntidade(entidade);
  const dir = path.join(RAIZ, ent === 'elara' ? 'anexos-elara' : 'anexos-icaro');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function verificarSaudeWorkerVisao({
  host = process.env.ZFOLD_WORKER_HOST || process.env.WORKER_VISAO_HOST || '100.74.193.29',
  porta = Number(process.env.ZFOLD_WORKER_PORTA || process.env.WORKER_VISAO_PORTA || 8815),
  timeoutMs = 1400
} = {}) {
  return new Promise(resolve => {
    const inicio = Date.now();
    const req = http.request({
      hostname: host,
      port: porta,
      path: '/worker/saude',
      method: 'GET',
      timeout: timeoutMs
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const latenciaMs = Date.now() - inicio;
        try {
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
          resolve({
            online: res.statusCode === 200 && body.ok === true,
            visaoRealPronta: Boolean(body.visaoRealPronta),
            noRemoto: body.deviceId || 'zfold2-no-complementar',
            latenciaMs
          });
        } catch (_) {
          resolve({ online: false, visaoRealPronta: false, latenciaMs, motivo: 'Resposta inválida do nó Z Fold 2' });
        }
      });
    });
    req.on('timeout', () => {
      req.destroy();
      resolve({ online: false, visaoRealPronta: false, latenciaMs: Date.now() - inicio, motivo: 'Timeout Z Fold 2 (>1.4s)' });
    });
    req.on('error', err => {
      resolve({ online: false, visaoRealPronta: false, latenciaMs: Date.now() - inicio, motivo: err.code || err.message });
    });
    req.end();
  });
}

function consultarWorkerVisaoImagem({
  imagemBase64,
  pergunta = 'Descreva objetivamente o conteúdo desta imagem e registre incertezas.',
  host = process.env.WORKER_VISAO_HOST || '127.0.0.1',
  porta = Number(process.env.WORKER_VISAO_PORTA || 8820),
  timeoutMs = 30000
} = {}) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({ imagemBase64, pergunta });
    const req = http.request({
      hostname: host,
      port: porta,
      path: '/analisar-imagem',
      method: 'POST',
      timeout: timeoutMs,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        try {
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
          resolve({ statusCode: res.statusCode, body });
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('timeout', () => req.destroy(new Error('Timeout ao analisar imagem no worker visual')));
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

function executarLeitorPython(caminhoArquivo, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const pythonBin = process.platform === 'win32' ? 'python' : 'python3';
    execFile(pythonBin, [SCRIPT_PYTHON, caminhoArquivo], {
      cwd: RAIZ,
      timeout: timeoutMs,
      maxBuffer: 15 * 1024 * 1024,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
    }, (err, stdout, stderr) => {
      if (err && !stdout) {
        return reject(new Error(`Falha ao executar leitor_multimodal.py: ${stderr || err.message}`));
      }
      try {
        const parsed = JSON.parse(String(stdout || '').trim());
        resolve(parsed);
      } catch (eParse) {
        reject(new Error(`Saída não-JSON do leitor_multimodal.py: ${String(stdout || stderr).slice(0, 300)}`));
      }
    });
  });
}

/**
 * Processa um anexo (a partir de buffer/base64 ou caminho já salvo), salva isolado por entidade
 * e retorna resultado estruturado com etiqueta canônica de origem.
 */
async function processarAnexo({
  entidade = 'icaro',
  nomeArquivo,
  conteudoBase64 = null,
  buffer = null,
  caminhoExistente = null,
  pergunta = '',
  workerVisaoHost = process.env.ZFOLD_WORKER_HOST || process.env.WORKER_VISAO_HOST || '100.74.193.29',
  workerVisaoPorta = Number(process.env.ZFOLD_WORKER_PORTA || process.env.WORKER_VISAO_PORTA || 8815)
} = {}) {
  const ent = normalizarEntidade(entidade);
  const nomeSeguro = sanitizarNomeArquivo(nomeArquivo || (caminhoExistente ? path.basename(caminhoExistente) : 'anexo.txt'));
  const ext = path.extname(nomeSeguro).toLowerCase();

  if (!EXTENSOES_PERMITIDAS.has(ext)) {
    return {
      ok: false,
      entidade: ent,
      erro: `Extensão "${ext || '(sem extensão)'}" não permitida pela política de segurança.`
    };
  }

  let dadosBuffer = buffer;
  if (!dadosBuffer && typeof conteudoBase64 === 'string') {
    const limpo = conteudoBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
    dadosBuffer = Buffer.from(limpo, 'base64');
  } else if (!dadosBuffer && caminhoExistente && fs.existsSync(caminhoExistente)) {
    dadosBuffer = fs.readFileSync(caminhoExistente);
  }

  if (!dadosBuffer || !Buffer.isBuffer(dadosBuffer) || dadosBuffer.length === 0) {
    return { ok: false, entidade: ent, erro: 'Conteúdo do arquivo ausente ou vazio.' };
  }

  if (dadosBuffer.length > TAMANHO_MAX_BYTES) {
    return {
      ok: false,
      entidade: ent,
      erro: `Arquivo excede o limite de segurança (${Math.round(TAMANHO_MAX_BYTES / (1024 * 1024))} MB).`
    };
  }

  const idAnexo = 'anx_' + Date.now().toString(36) + '_' + crypto.randomBytes(4).toString('hex');
  const sha256 = crypto.createHash('sha256').update(dadosBuffer).digest('hex');
  const dirEnt = obterDiretorioAnexos(ent);
  const caminhoSalvo = path.join(dirEnt, `${idAnexo}_${nomeSeguro}`);
  fs.writeFileSync(caminhoSalvo, dadosBuffer);

  let extracao;
  let avisoVisaoOffline = null;

  if (EXTENSOES_IMAGEM.has(ext)) {
    const saudeWorker = await verificarSaudeWorkerVisao({ host: workerVisaoHost, porta: workerVisaoPorta });
    if (saudeWorker.online && saudeWorker.visaoRealPronta) {
      try {
        const respVis = await consultarWorkerVisaoImagem({
          imagemBase64: dadosBuffer.toString('base64'),
          pergunta: pergunta || 'Analise objetivamente esta imagem, descrevendo elementos e incertezas.',
          host: workerVisaoHost,
          porta: workerVisaoPorta
        });
        if (respVis.statusCode === 200 && respVis.body && respVis.body.ok) {
          extracao = {
            ok: true,
            formato: ext.slice(1),
            motor: `worker-visao-ocr (${respVis.body.modeloUtilizado})`,
            totalPaginas: 1,
            conteudoEstruturado: respVis.body.descricao
          };
        } else {
          avisoVisaoOffline = (respVis.body && respVis.body.erro) || 'Worker visual não conseguiu interpretar a imagem.';
        }
      } catch (errV) {
        avisoVisaoOffline = `Erro ao consultar worker visual: ${errV.message}`;
      }
    } else {
      avisoVisaoOffline = `Nó complementar Z Fold 2 sem visão ativa ou offline (${saudeWorker.motivo || 'visão sob demanda inativa'}). Operação 100% móvel sem dependência do PC; nenhuma interpretação foi simulada.`;
    }

    if (!extracao) {
      extracao = {
        ok: true,
        visaoIndisponivel: true,
        formato: ext.slice(1),
        motor: 'fallback-honesto-camada-leve',
        totalPaginas: 1,
        aviso: avisoVisaoOffline,
        conteudoEstruturado: `[AVISO HONESTO]: ${avisoVisaoOffline}`
      };
    }
  } else {
    extracao = await executarLeitorPython(caminhoSalvo);
    if (!extracao || extracao.ok === false) {
      return {
        ok: false,
        id: idAnexo,
        entidade: ent,
        nomeArquivo: nomeSeguro,
        extensao: ext,
        sha256,
        erro: (extracao && extracao.erro) || 'Falha na extração da camada leve.'
      };
    }
    if (extracao.requerOcr) {
      const saudeWorker = await verificarSaudeWorkerVisao({ host: workerVisaoHost, porta: workerVisaoPorta });
      if (!saudeWorker.online || !saudeWorker.visaoRealPronta) {
        avisoVisaoOffline = `Páginas escaneadas detectadas (${(extracao.paginasEscaneadas || []).join(', ')}), porém o módulo visual/OCR pesado está offline no momento. Texto não inventado.`;
        extracao.avisoOcrOffline = avisoVisaoOffline;
      }
    }
  }

  const paginas = extracao.totalPaginas || 1;
  const etiquetaContexto = `[ORIGEM: ANEXO_DO_USUARIO | arquivo: ${nomeSeguro} | tipo: ${ext} | páginas: ${paginas}]`;

  const registro = {
    ok: true,
    id: idAnexo,
    entidade: ent,
    nomeArquivo: nomeSeguro,
    extensao: ext,
    tamanhoBytes: dadosBuffer.length,
    sha256,
    caminhoIsolado: caminhoSalvo,
    paginas,
    etiquetaContexto,
    motor: extracao.motor,
    visaoIndisponivel: Boolean(extracao.visaoIndisponivel),
    requerOcr: Boolean(extracao.requerOcr),
    avisoVisaoOffline,
    extracao,
    conteudoEstruturado: extracao.conteudoEstruturado || '',
    criadoEm: new Date().toISOString()
  };

  anexosPorEntidade[ent].push(registro);
  if (anexosPorEntidade[ent].length > 20) {
    anexosPorEntidade[ent].shift();
  }

  // Atualiza tópico ativo da entidade correspondente (Fase 5 preservada, sem vazar entre entidades)
  try {
    const TopicoAtivo = require('./nucleo-topico-ativo');
    if (TopicoAtivo && typeof TopicoAtivo.atualizarTopicoAtivo === 'function') {
      TopicoAtivo.atualizarTopicoAtivo(ent, `Análise do anexo ${nomeSeguro} (${ext}, ${paginas} pág.)`, 'anexo_usuario');
    }
  } catch (_) {}

  return registro;
}

function listarAnexosEntidade(entidade) {
  const ent = normalizarEntidade(entidade);
  return anexosPorEntidade[ent].map(a => ({
    id: a.id,
    entidade: a.entidade,
    nomeArquivo: a.nomeArquivo,
    extensao: a.extensao,
    tamanhoBytes: a.tamanhoBytes,
    sha256: a.sha256,
    paginas: a.paginas,
    etiquetaContexto: a.etiquetaContexto,
    motor: a.motor,
    visaoIndisponivel: a.visaoIndisponivel,
    criadoEm: a.criadoEm
  }));
}

function obterUltimoAnexoEntidade(entidade) {
  const ent = normalizarEntidade(entidade);
  const lista = anexosPorEntidade[ent];
  return lista.length > 0 ? lista[lista.length - 1] : null;
}

function obterAnexoPorId(entidade, idAnexo) {
  const ent = normalizarEntidade(entidade);
  return anexosPorEntidade[ent].find(a => a.id === idAnexo) || null;
}

module.exports = {
  EXTENSOES_PERMITIDAS,
  TAMANHO_MAX_BYTES,
  verificarSaudeWorkerVisao,
  processarAnexo,
  listarAnexosEntidade,
  obterUltimoAnexoEntidade,
  obterAnexoPorId
};
