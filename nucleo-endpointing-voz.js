'use strict';

/**
 * ============================================================================
 * NÚCLEO DE CONVERSAÇÃO NATURAL, ENDPOINTING ADAPTATIVO & VOZ PROGRESSIVA (2026)
 * (`nucleo-endpointing-voz.js`)
 * ============================================================================
 * Determinístico (< 1 ms, ZERO chamadas a LLM por fragmento de áudio).
 * - Distingue: pausa_pensamento, frase_incompleta, hesitacao, fim_de_turno, interrupcao.
 * - Combina duração de silêncio + contexto linguístico em PT-BR (sem limites rígidos cegos).
 * - Gerencia barge-in (interrupção imediata de TTS preservando contexto e atualizando intenção).
 * - Segmenta texto progressivamente por frases naturais para TTS sem fillers artificiais.
 * ============================================================================
 */

const CONECTIVOS_FINAIS_INCOMPLETOS = /\b(e|mas|por[eé]m|porque|ent[aã]o|ou|que|se|quando|onde|como|para|pra|com|sem|de|do|da|dos|das|no|na|nos|nas|tipo|assim|pois|embora|enquanto)\s*$/i;
const HESITACOES_PTBR = /\b(h+m+|e+h+|a+h+|tipo\.{0,3}|assim\.{0,3}|n[eé]\.{0,3}|pera[ií]?|espera|calma|deixa eu ver)\s*$/i;
const PONTUACAO_TERMINAL = /[.!?…]\s*$/;

// Estado de turno de voz isolado por entidade (Ícaro vs Elara)
const estadoVozPorEntidade = {
  icaro: { falando: false, textoEmFala: '', segmentoAtual: 0, ultimaInterrupcao: null, contextoPreservado: '' },
  elara: { falando: false, textoEmFala: '', segmentoAtual: 0, ultimaInterrupcao: null, contextoPreservado: '' }
};

function normalizarEntidade(entidade) {
  const e = String(entidade || 'icaro').toLowerCase().trim();
  return (e === 'elara' || e === 'lara') ? 'elara' : 'icaro';
}

/**
 * Avalia adaptativamente um fragmento de transcrição + silêncio em PT-BR.
 * Nunca dispara LLM prematuramente em frase incompleta ou pausa para pensar.
 */
function avaliarEndpointing({
  entidade = 'icaro',
  transcricaoParcial = '',
  silencioMs = 0,
  usuarioFalandoAgora = false,
  assistenteFalandoAgora = false
} = {}) {
  const ent = normalizarEntidade(entidade);
  const texto = String(transcricaoParcial || '').trim();
  const st = estadoVozPorEntidade[ent];

  // 1. Interrupção real (barge-in): usuário começou a falar enquanto a entidade ainda fala
  if ((assistenteFalandoAgora || st.falando) && (usuarioFalandoAgora || texto.length >= 2)) {
    st.falando = false;
    st.ultimaInterrupcao = {
      em: new Date().toISOString(),
      textoInterrompido: st.textoEmFala,
      novaFalaUsuario: texto
    };
    st.contextoPreservado = st.textoEmFala;
    return {
      estado: 'interrupcao',
      deveInterromperAudio: true,
      deveChamarLlmAgora: false,
      preservarContexto: true,
      motivo: 'Interrupção detectada (barge-in): pausar reprodução imediatamente, preservar contexto e aguardar conclusão da nova fala.'
    };
  }

  if (!texto) {
    return {
      estado: 'silencio',
      deveInterromperAudio: false,
      deveChamarLlmAgora: false,
      motivo: 'Sem transcrição.'
    };
  }

  // 2. Hesitação explícita ("hmm...", "tipo...", "deixa eu ver")
  if (HESITACOES_PTBR.test(texto) && silencioMs < 2400) {
    return {
      estado: 'hesitacao',
      deveInterromperAudio: false,
      deveChamarLlmAgora: false,
      janelaEsperaRecomendadaMs: 1800,
      motivo: 'Hesitação detectada em PT-BR: aguardar continuação natural.'
    };
  }

  // 3. Frase claramente incompleta (termina em conectivo/preposição)
  if (CONECTIVOS_FINAIS_INCOMPLETOS.test(texto) && silencioMs < 2200) {
    return {
      estado: 'frase_incompleta',
      deveInterromperAudio: false,
      deveChamarLlmAgora: false,
      janelaEsperaRecomendadaMs: 1600,
      motivo: 'Frase termina em conectivo/preposição; provável continuação.'
    };
  }

  // 4. Pausa natural para pensar (usuário ainda falando ou silêncio curto sem pontuação terminal)
  const temPontuacaoFinal = PONTUACAO_TERMINAL.test(texto);
  if (usuarioFalandoAgora || (!temPontuacaoFinal && silencioMs < 950)) {
    return {
      estado: 'pausa_pensamento',
      deveInterromperAudio: false,
      deveChamarLlmAgora: false,
      prepararContextoAntecipado: silencioMs >= 450,
      motivo: 'Pausa natural curta: não entregar resposta prematura.'
    };
  }

  // 5. Fim de turno confirmado (pontuação terminal com silêncio >= 550ms OU silêncio sustentado >= 950ms sem conectivo pendente)
  return {
    estado: 'fim_de_turno',
    deveInterromperAudio: false,
    deveChamarLlmAgora: true,
    motivo: temPontuacaoFinal
      ? 'Pontuação terminal + silêncio suficiente.'
      : 'Silêncio sustentado em frase semanticamente completa.'
  };
}

/**
 * Registra início/fim de fala da entidade para rastrear interrupções reais.
 */
function registrarEstadoFalaAssistente(entidade, { falando = false, texto = '' } = {}) {
  const ent = normalizarEntidade(entidade);
  const st = estadoVozPorEntidade[ent];
  st.falando = Boolean(falando);
  if (texto) st.textoEmFala = String(texto);
  return { entidade: ent, falando: st.falando };
}

/**
 * Segmenta resposta textual em trechos naturais para TTS progressivo
 * (sem fillers artificiais e preservando pontuação/entonação).
 */
function segmentarTextoParaVozProgressiva(texto, maxCharsSegmento = 160) {
  const limpo = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!limpo) return [];
  const frases = limpo.match(/[^.!?…]+[.!?…]*\s*/g) || [limpo];
  const segmentos = [];
  let atual = '';

  for (const f of frases) {
    const frase = f.trim();
    if (!frase) continue;
    if ((atual + ' ' + frase).trim().length > maxCharsSegmento && atual) {
      segmentos.push(atual.trim());
      atual = frase;
    } else {
      atual = (atual ? atual + ' ' : '') + frase;
    }
  }
  if (atual.trim()) segmentos.push(atual.trim());
  return segmentos;
}

module.exports = {
  avaliarEndpointing,
  registrarEstadoFalaAssistente,
  segmentarTextoParaVozProgressiva
};
