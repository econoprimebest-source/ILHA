'use strict';

/**
 * ============================================================================
 * REDE COMPUTACIONAL DISTRIBUÍDA (S23 ULTRA <-> Z FOLD 2)
 * (`nucleo-rede-distribuida.js`)
 * ============================================================================
 * Coordenador oficial do Galaxy S23 Ultra (Núcleo Principal).
 *
 * Princípios arquiteturais invioláveis:
 * 1. O S23 Ultra decide a distribuição; o Z Fold 2 só executa tarefas autorizadas.
 * 2. O Z Fold 2 NUNCA recebe cópias de Ícaro, Elara ou memórias canônicas.
 * 3. Não tenta somar RAM/CPU como se fossem um único aparelho; avalia se delegar
 *    é realmente vantajoso (custo de transferência vs carga local/térmica).
 * 4. Se o Z Fold 2 ficar indisponível, o S23 Ultra continua operando com suas
 *    próprias capacidades via failover local automático.
 * 5. Autenticação mútua HMAC-SHA256, identificação inequívoca de dispositivo,
 *    proteção contra execução duplicada (idempotência), timeout e confirmação.
 * ============================================================================
 */

const crypto = require('crypto');
const http = require('http');

const ID_NO_LOCAL = 's23-ultra-matriz';
const ID_NO_REMOTO = 'zfold2-no-complementar';

// Segredo compartilhado via variável de ambiente em produção (fallback local apenas para teste loopback)
const SEGREDO_REDE = process.env.CORTEX_REDE_SECRET || 'cortex-distribuido-local-dev-hmac-v1';

// Tarefas que podem ser delegadas ao Z Fold 2 (estritamente sem acesso a memórias canônicas)
const TAREFAS_DELEGAVEIS = new Set([
  'analisar_planilha_csv',
  'ler_documento_estruturado',
  'analisador_metricas_campanha',
  'calculadora_ambientes_interiores',
  'spatial_path_optimizer',
  'visao_multimodal_qwen25vl'
]);

const CAMPOS_MEMORIA_PROIBIDOS = /\b(memoria-v2\.json|memoria-elara\.json|self-model\.json|self-model-elara\.json|fatos_l1|deletar_memoria)\b/i;

const filaTarefas = [];
const cacheIdempotencia = new Map();

function assinarMensagem(objeto, segredo = SEGREDO_REDE) {
  const canonico = JSON.stringify(objeto);
  return crypto.createHmac('sha256', segredo).update(canonico).digest('hex');
}

function verificarAssinatura(objeto, assinaturaHex, segredo = SEGREDO_REDE) {
  if (!assinaturaHex || typeof assinaturaHex !== 'string') return false;
  const esperada = assinarMensagem(objeto, segredo);
  const a = Buffer.from(esperada, 'hex');
  const b = Buffer.from(assinaturaHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Avalia objetivamente se transferir a tarefa para o Z Fold 2 é vantajoso.
 */
function avaliarVantagemDelegacao({ tipoTarefa, payload = {}, telemetriaZFold = null, forcarDelegacao = false } = {}) {
  if (!TAREFAS_DELEGAVEIS.has(tipoTarefa)) {
    return {
      delegar: false,
      motivo: `Tarefa "${tipoTarefa}" não pertence à lista de tarefas delegáveis ao Z Fold 2.`
    };
  }

  const serializado = JSON.stringify(payload);
  if (CAMPOS_MEMORIA_PROIBIDOS.test(serializado)) {
    return {
      delegar: false,
      bloqueadoSeguranca: true,
      motivo: 'Bloqueio de segurança: memórias canônicas do S23 Ultra jamais podem ser enviadas ao Z Fold 2.'
    };
  }

  // Controle térmico e de carga do Z Fold 2
  if (telemetriaZFold) {
    if (typeof telemetriaZFold.temperaturaC === 'number' && telemetriaZFold.temperaturaC > 42.0) {
      return {
        delegar: false,
        motivo: `Z Fold 2 acima do limite térmico seguro (${telemetriaZFold.temperaturaC}°C > 42°C). Mantendo execução no S23 Ultra.`
      };
    }
    if (typeof telemetriaZFold.ramLivreMb === 'number' && telemetriaZFold.ramLivreMb < 800) {
      return {
        delegar: false,
        motivo: `Z Fold 2 com RAM livre baixa (${telemetriaZFold.ramLivreMb} MB < 800 MB). Mantendo execução no S23 Ultra.`
      };
    }
  }

  // Tarefas visuais multimodais pesadas (Qwen2.5-VL-3B já está no disco do Z Fold 2) sempre justificam delegação
  if (tipoTarefa === 'visao_multimodal_qwen25vl') {
    return {
      delegar: true,
      transportePreferencial: 'lan_http_hmac',
      motivo: 'Modelo multimodal Qwen2.5-VL-3B reside nos 143 GB livres do Z Fold 2; delegação vantajosa.'
    };
  }

  const bytesPayload = Buffer.byteLength(serializado, 'utf8');
  if (forcarDelegacao || bytesPayload >= 512) {
    return {
      delegar: true,
      transportePreferencial: 'lan_http_hmac',
      motivo: forcarDelegacao
        ? 'Delegação autorizada explicitamente pelo coordenador S23 Ultra.'
        : `Payload (${bytesPayload} bytes) justifica processamento auxiliar distribuído.`
    };
  }

  return {
    delegar: false,
    motivo: `Payload pequeno (${bytesPayload} bytes): latência de rede não compensa; execução direta no S23 Ultra é mais eficiente.`
  };
}

function requisicaoHttpJson({ host, porta, caminho, metodo = 'POST', corpo = null, timeoutMs = 4000 }) {
  return new Promise((resolve, reject) => {
    const dadosStr = corpo ? JSON.stringify(corpo) : '';
    const req = http.request({
      hostname: host,
      port: porta,
      path: caminho,
      method: metodo,
      headers: corpo ? {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(dadosStr, 'utf8')
      } : {}
    }, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const txt = Buffer.concat(chunks).toString('utf8');
        try {
          resolve({ statusCode: res.statusCode, body: JSON.parse(txt) });
        } catch (e) {
          reject(new Error(`Resposta inválida do nó remoto (HTTP ${res.statusCode}): ${txt.slice(0, 120)}`));
        }
      });
    });

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error(`Timeout de ${timeoutMs}ms ao comunicar com ${host}:${porta}`));
    });
    req.on('error', reject);
    if (dadosStr) req.write(dadosStr);
    req.end();
  });
}

/**
 * Executa fallback local no próprio S23 Ultra caso o Z Fold 2 esteja indisponível.
 */
async function executarFallbackLocalS23(tipoTarefa, payload, solicitante = 'Rafael') {
  const Oficina = require('./nucleo-oficina-utilidades');
  const Doc = require('./nucleo-ferramentas-documentos');

  if (tipoTarefa === 'analisar_planilha_csv') {
    return Doc.analisarPlanilhaCsv(payload);
  }
  if (tipoTarefa === 'ler_documento_estruturado') {
    return Doc.lerDocumentoEstruturado(payload);
  }
  return await Oficina.executarFerramentaOficina({
    ferramentaId: tipoTarefa,
    entrada: payload,
    solicitante,
    entidade: 'icaro'
  });
}

/**
 * Despacha uma tarefa a partir do coordenador S23 Ultra:
 * - Verifica idempotência (proteção contra execução duplicada)
 * - Avalia vantagem da delegação
 * - Autentica via HMAC-SHA256 e envia ao Z Fold 2
 * - Valida assinatura de retorno e confirmação de recebimento
 * - Se o Z Fold 2 estiver offline/timeout, faz failover automático para o S23 Ultra!
 */
async function despacharTarefaDistribuida({
  tipoTarefa,
  payload = {},
  chaveIdempotencia = null,
  hostZFold = '192.168.0.180',
  portaZFold = 8815,
  timeoutMs = 3000,
  forcarDelegacao = false,
  solicitante = 'Rafael',
  segredo = SEGREDO_REDE
} = {}) {
  const chaveIdemp = chaveIdempotencia || `idemp_${tipoTarefa}_${crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 12)}`;

  // 1. Proteção contra execução duplicada
  if (cacheIdempotencia.has(chaveIdemp)) {
    const previa = cacheIdempotencia.get(chaveIdemp);
    return {
      ...previa,
      deduplicadaPorIdempotencia: true
    };
  }

  // 2. Avaliação de vantagem e segurança
  const aval = avaliarVantagemDelegacao({ tipoTarefa, payload, forcarDelegacao });
  if (aval.bloqueadoSeguranca) {
    return {
      ok: false,
      bloqueadoSeguranca: true,
      executadoEmNo: null,
      erro: aval.motivo
    };
  }

  const tarefaId = 'task_' + Date.now().toString(36) + '_' + crypto.randomBytes(3).toString('hex');
  const itemFila = {
    tarefaId,
    chaveIdempotencia: chaveIdemp,
    tipoTarefa,
    criadaEm: new Date().toISOString(),
    status: 'enfileirada'
  };
  filaTarefas.push(itemFila);
  if (filaTarefas.length > 50) filaTarefas.shift();

  // 3. Se não compensa delegar, executa diretamente no S23 Ultra
  if (!aval.delegar) {
    itemFila.status = 'executando_local_s23';
    const resLocal = await executarFallbackLocalS23(tipoTarefa, payload, solicitante);
    itemFila.status = 'concluida_local_s23';
    const saida = {
      ok: Boolean(resLocal && resLocal.ok !== false),
      tarefaId,
      chaveIdempotencia: chaveIdemp,
      executadoEmNo: ID_NO_LOCAL,
      delegadaParaZFold: false,
      fallbackLocalAtivado: false,
      motivoDecisao: aval.motivo,
      resultado: resLocal
    };
    cacheIdempotencia.set(chaveIdemp, saida);
    return saida;
  }

  // 4. Tenta delegar ao Z Fold 2 com autenticação HMAC-SHA256
  const envelopeEnvio = {
    tarefaId,
    chaveIdempotencia: chaveIdemp,
    deviceIdOrigem: ID_NO_LOCAL,
    deviceIdDestino: ID_NO_REMOTO,
    tipoTarefa,
    payload,
    timestamp: new Date().toISOString(),
    nonce: crypto.randomBytes(8).toString('hex')
  };
  const assinatura = assinarMensagem(envelopeEnvio, segredo);

  try {
    itemFila.status = 'delegada_zfold2';
    const resp = await requisicaoHttpJson({
      host: hostZFold,
      porta: portaZFold,
      caminho: '/worker/executar',
      metodo: 'POST',
      corpo: { envelope: envelopeEnvio, assinatura },
      timeoutMs
    });

    if (resp.statusCode !== 200 || !resp.body || !resp.body.ok) {
      throw new Error((resp.body && resp.body.erro) || `Z Fold 2 rejeitou a tarefa (HTTP ${resp.statusCode})`);
    }

    const { respostaEnvelope, assinaturaResposta } = resp.body;
    const assinaturaValida = verificarAssinatura(respostaEnvelope, assinaturaResposta, segredo);
    if (!assinaturaValida || respostaEnvelope.deviceIdExecutor !== ID_NO_REMOTO) {
      throw new Error('Falha na verificação criptográfica HMAC ou identidade do nó executor Z Fold 2.');
    }

    itemFila.status = 'concluida_zfold2';
    const saidaRemota = {
      ok: true,
      tarefaId,
      chaveIdempotencia: chaveIdemp,
      executadoEmNo: ID_NO_REMOTO,
      delegadaParaZFold: true,
      fallbackLocalAtivado: false,
      confirmacaoRecebimento: {
        confirmado: true,
        assinaturaRemotaVerificada: true,
        recebidoEm: new Date().toISOString(),
        tempoExecucaoRemotoMs: respostaEnvelope.duracaoMs
      },
      resultado: respostaEnvelope.resultado
    };
    cacheIdempotencia.set(chaveIdemp, saidaRemota);
    return saidaRemota;
  } catch (errRemoto) {
    // 5. FAILOVER OBRIGATÓRIO: Se o Z Fold 2 estiver offline, S23 Ultra continua operando normalmente!
    itemFila.status = 'failover_local_s23';
    const resFallback = await executarFallbackLocalS23(tipoTarefa, payload, solicitante);
    itemFila.status = 'concluida_failover_s23';
    const saidaFallback = {
      ok: Boolean(resFallback && resFallback.ok !== false),
      tarefaId,
      chaveIdempotencia: chaveIdemp,
      executadoEmNo: ID_NO_LOCAL,
      delegadaParaZFold: false,
      fallbackLocalAtivado: true,
      motivoFailover: errRemoto.message,
      resultado: resFallback
    };
    cacheIdempotencia.set(chaveIdemp, saidaFallback);
    return saidaFallback;
  }
}

function obterEstadoRedeDistribuida() {
  return {
    coordenador: ID_NO_LOCAL,
    noComplementar: ID_NO_REMOTO,
    protocolosSuportados: [
      { id: 'lan_http_hmac', status: 'implementado_e_testado', descricao: 'HTTP local / Tailscale com autenticação HMAC-SHA256 e idempotência' },
      { id: 'wifi_direct_bridge', status: 'arquitetura_documentada', descricao: 'Ponte P2P Wi-Fi Direct Android quando sem roteador comum (requer plugin nativo APK)' },
      { id: 'nearby_connections_bridge', status: 'arquitetura_documentada', descricao: 'Google Nearby Connections P2P_POINT_TO_POINT para descoberta e troca direta offline (requer plugin nativo APK)' }
    ],
    tarefasDelegaveis: Array.from(TAREFAS_DELEGAVEIS),
    totalFilaRecente: filaTarefas.length,
    ultimasTarefas: filaTarefas.slice(-10)
  };
}

module.exports = {
  ID_NO_LOCAL,
  ID_NO_REMOTO,
  TAREFAS_DELEGAVEIS,
  assinarMensagem,
  verificarAssinatura,
  avaliarVantagemDelegacao,
  despacharTarefaDistribuida,
  obterEstadoRedeDistribuida
};
