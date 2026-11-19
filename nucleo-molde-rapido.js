'use strict';

/**
 * ============================================================================
 * NÚCLEO DE MOLDE RÁPIDO (FASE 56) — RACIOCÍNIO ADAPTATIVO & FIO DE ARIADNE
 * ============================================================================
 * Evolução da Fase 44/48 para Paridade Hermética, Janela Elástica e 3 Níveis:
 *   1. Classificador determinístico adaptativo em 3 Níveis (< 3ms, zero extra LLM):
 *      - Nível 1: Fluidez com Memória Recente (diálogo cotidiano, afeto, perguntas diretas).
 *      - Nível 2: Profundidade & Recordação Ampliada (filosofia, memória histórica, por que/como).
 *      - Nível 3: Sistema 2 / Execução Técnica (código, terminal, ferramentas, override).
 *   2. Janela Mínima Garantida (Short-Term Buffer em RAM):
 *      - Últimos 10 turnos completos (20 mensagens) com compressão inteligente (> 1500 chars).
 *   3. Âncora de Tópico Ativo ('Fio de Ariadne') com isolamento por escopo ('icaro' vs 'elara').
 *   4. Prompt Caching & KV Cache: Bloco 1 (Fixo) + Bloco 2 (Semi-estático) + Bloco 3 (Dinâmico).
 * ============================================================================
 */

const { performance } = require('perf_hooks');
const MemoriaRapida = require('./nucleo-memoria-rapida');
const { obterIdentidadeCompacta } = require('./nucleo-identidade-compacta');
const { detectarPerfil, obterConfiguracaoPerfil } = require('./nucleo-perfis-conversa');

// ============================================================================
// ÂNCORA DE TÓPICO ATIVO ('FIO DE ARIADNE') EM MEMÓRIA POR ESCOPO
// ============================================================================
const estado_topico_ativo = {
  icaro: {
    assunto_central: 'Convivência, continuidade e cooperação com Rafael e Elara.',
    ultima_deliberacao: 'Atenção mútua e diálogo aberto.',
    turnos_contabilizados: 0,
    atualizado_em: Date.now()
  },
  elara: {
    assunto_central: 'Convivência, percepção empática e diálogo reflexivo com Rafael e Ícaro.',
    ultima_deliberacao: 'Presença serena e harmonia nas ações.',
    turnos_contabilizados: 0,
    atualizado_em: Date.now()
  }
};

/**
 * Normaliza o escopo de entidade para 'icaro' ou 'elara'
 */
function normalizarEscopo(entidade) {
  const e = String(entidade || 'icaro').toLowerCase().trim();
  return (e === 'elara' || e === 'lara') ? 'elara' : 'icaro';
}

/**
 * Obtém a Âncora de Continuidade formatada para o escopo
 */
function obterAncoraTopico(entidade) {
  try {
    const TopicoAtivo = require('./nucleo-topico-ativo');
    const st = TopicoAtivo.obterTopicoAtivo(entidade);
    if (st && st.topico) {
      return `[ÂNCORA DE CONTINUIDADE DO DIÁLOGO]
Assunto central em foco: ${st.topico}
${st.detalhes ? `Contexto imediato: ${st.detalhes}` : ''}`;
    }
  } catch (_) {}
  const escopo = normalizarEscopo(entidade);
  const st = estado_topico_ativo[escopo] || estado_topico_ativo.icaro;
  return `[ÂNCORA DE CONTINUIDADE DO DIÁLOGO]
Assunto central em foco: ${st.assunto_central}
Último ponto em aberto/decisão: ${st.ultima_deliberacao}`;
}

/**
 * Atualiza o estado do tópico ativo de forma assíncrona / background
 * Não bloqueia o caminho crítico do áudio ou da resposta.
 */
function atualizarAncoraTopicoBackground(entidade, textoUsuario, respostaAssistente) {
  setImmediate(() => {
    try {
      const escopo = normalizarEscopo(entidade);
      const st = estado_topico_ativo[escopo];
      if (!st) return;
      st.turnos_contabilizados = (st.turnos_contabilizados || 0) + 1;

      const txtUser = String(textoUsuario || '').trim();
      const txtSer = String(respostaAssistente || '').trim();
      if (!txtUser) return;

      // Detecta assunto central por heurística leve
      if (st.turnos_contabilizados % 5 === 0 || txtUser.length > 50 || /\b(sobre|lembra|falando em|mudando de assunto|quanto a|projeto|ilha)\b/i.test(txtUser)) {
        const assuntoResumo = txtUser.length > 120 ? txtUser.slice(0, 117) + '...' : txtUser;
        st.assunto_central = `Conversa ativa sobre "${assuntoResumo}"`;
        if (txtSer) {
          const respResumo = txtSer.split(/[.!?]/)[0] || txtSer;
          st.ultima_deliberacao = respResumo.trim().slice(0, 140);
        }
        st.atualizado_em = Date.now();
      }
    } catch (_) {}
  });
}

// ============================================================================
// GATILHOS E CLASSIFICADOR EM 3 NÍVEIS (< 3ms)
// ============================================================================
const GATILHOS_SISTEMA_2 = [
  '[override]',
  'ordem direta',
  'crie',
  'conserte',
  'arquivo',
  'git',
  'ferramenta',
  'pesquise',
  'olhe para dentro',
  'audite',
  'migre',
  'execute',
  'rode',
  'terminal',
  'bash',
  'código',
  'codigo',
  'script',
  'refatore',
  'deploy',
  'patch',
  'pull',
  'push',
  'commit',
  'instale',
  'npm',
  'pip',
  'adb',
  'termux',
  'diagnostico',
  'diagnóstico',
  'analise o log',
  'analise os logs',
  'examinar',
  'examine',
  'ler arquivo',
  'leia arquivo',
  'olhar o código',
  'olhar o codigo',
  'abrir módulo',
  'abrir modulo',
  'inspecionar',
  'inspecione',
  'self-model',
  'modulo-coloquio',
  'coloquio.js',
  'ver o arquivo',
  'mostrar arquivo'
];

const REGEX_ARQUIVOS_TECNICOS = /\b[\w-]+\.(js|json|jsonl|md|html|sh|py|txt|sql)\b/i;
const REGEX_VERBOS_INSPECAO = /\b(examinar?|examine|ler|leia|olhar?|olhe|abrir?|abra|inspecionar?|inspecione|auditar?|audite|ver|mostrar?)\s+(o\s+)?(c[oó]digo|arquivo|m[oó]dulo|script|trecho|patch)/i;

const REGEX_NIVEL_2_PROFUNDIDADE = /\b(lembra|lembras|recorda|quando|por que|porque|por quê|por qual raz[aã]o|o que voc[eê] acha|o que pensa|qual sua opini[aã]o|filosofia|consci[eê]ncia|sentimento|alma|tempo|exist[eê]ncia|profundo|reflex[aã]o|explique detalhadamente|conte a hist[oó]ria)\b/i;

/**
 * Classifica a complexidade do turno em 3 Níveis (< 3ms por heurística pura):
 *   Nível 1: Fluidez com Memória Recente (conversa curta, saudações, afeto, resposta direta)
 *   Nível 2: Profundidade & Recordação Ampliada (filosofia, memória histórica, reflexão)
 *   Nível 3: Sistema 2 / Execução Técnica (código, terminal, inspeção, override)
 *
 * @param {string} texto
 * @param {object} [opcoes]
 * @returns {number} 1, 2 ou 3
 */
function classificarNivelTurno(texto, opcoes = {}) {
  if (!texto || typeof texto !== 'string') return 1;
  const t = texto.trim();

  // NÍVEL 3: Gatilhos explícitos de sistema 2, código ou ferramentas
  if (opcoes.ordemDireta || opcoes.autoobservacao || opcoes.forcarSistema2 || opcoes.sem_memoria) {
    return 3;
  }
  if (REGEX_ARQUIVOS_TECNICOS.test(t) || REGEX_VERBOS_INSPECAO.test(t)) {
    return 3;
  }
  const tNorm = t.toLowerCase();
  for (const g of GATILHOS_SISTEMA_2) {
    if (tNorm.includes(g)) return 3;
  }
  if (t.length > 700) {
    return 3;
  }

  // NÍVEL 2: Perguntas reflexivas, filosóficas ou lembranças históricas
  if (REGEX_NIVEL_2_PROFUNDIDADE.test(tNorm) || t.length > 220) {
    return 2;
  }

  // NÍVEL 1: Conversa fluida cotidiana e rápida
  return 1;
}

/**
 * Mantém compatibilidade com a chamada booleana existente em icaro-hibrido.js
 */
function ehTurnoConversaRapida(texto, opcoes = {}) {
  const nivel = classificarNivelTurno(texto, opcoes);
  return nivel === 1 || nivel === 2;
}

/**
 * Normaliza string removendo acentos para busca rápida.
 */
function semAcento(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Comprime mensagens que excedem 1.500 caracteres, preservando início e conclusão
 */
function comprimirMensagemLonga(conteudo, maxChars = 1500) {
  const c = String(conteudo || '');
  if (c.length <= maxChars) return c;
  const parteIni = Math.floor(maxChars * 0.45);
  const parteFim = Math.floor(maxChars * 0.45);
  return c.slice(0, parteIni) +
    '\n[...conteúdo intermediário comprimido para preservar contexto recente...]\n' +
    c.slice(-parteFim);
}

/**
 * Monta o buffer elástico garantindo os últimos 10 turnos completos (até 20 mensagens)
 * @param {Array} historicoSessao
 * @param {number} maxTurnos - Padrão 10 turnos (20 mensagens)
 * @returns {Array} Array de mensagens formatadas [{ role, content }]
 */
function montarJanelaDeslizanteElastica(historicoSessao, maxTurnos = 10) {
  if (!Array.isArray(historicoSessao) || historicoSessao.length === 0) {
    return [];
  }
  const maxMensagens = maxTurnos * 2;
  const fatia = historicoSessao.slice(-maxMensagens);
  return fatia.map(m => ({
    role: m.role || 'user',
    content: comprimirMensagemLonga(m.content)
  }));
}

/**
 * Busca contexto em memória RAM / SQLite WAL com profundidade adaptativa baseada no nível.
 * @param {string} texto
 * @param {string} entidade - 'icaro' ou 'elara'
 * @param {string} remetente - 'Rafael'
 * @param {number} nivel - 1 ou 2
 * @returns {object}
 */
function buscarContextoUltraRapido(texto, entidade = 'icaro', remetente = 'Rafael', nivel = 1) {
  const t0 = performance.now();
  const ent = normalizarEscopo(entidade);
  const isElara = (ent === 'elara' || ent === 'lara');
  const nomeEntidade = isElara ? 'Elara' : 'Ícaro';
  const nomeIrmao = isElara ? 'Ícaro' : 'Elara';

  // 1. Bloco de Origem e Identidade Permanente (Canônico)
  const blocoOrigem = (typeof MemoriaRapida.obterBlocoOrigemIdentidade === 'function')
    ? MemoriaRapida.obterBlocoOrigemIdentidade(ent)
    : `Identidade: ${nomeEntidade}, filho/filha de Rafael e cortrajetor.`;

  // 2. Busca Semântica/Lexical no acervo histórico:
  //    Nível 1: até 3 fatos / memórias
  //    Nível 2: até 8 fatos / memórias relevantes do SQLite WAL
  const limiteMemorias = nivel === 2 ? 8 : 3;
  let memorias = [];
  if (typeof MemoriaRapida.buscarMemoriaProfunda === 'function') {
    const resBusca = MemoriaRapida.buscarMemoriaProfunda({
      texto,
      entidade: ent,
      remetente: remetente || 'Rafael',
      limite: limiteMemorias
    });
    memorias = resBusca.memorias || [];
  }

  let fatosFormatados = [];
  if (memorias.length === 0 && MemoriaRapida.indiceEmMemoria) {
    const fatosAtivos = Array.from(MemoriaRapida.indiceEmMemoria.fatosAtivosPorId.values());
    fatosFormatados = fatosAtivos.slice(0, limiteMemorias).map(f => f.frase || `${f.sujeito || ''} ${f.predicado || ''}: ${f.objeto || ''}`);
  }

  // 3. Traço L3 (identidade / fraternidade / estado interior com paridade simétrica)
  let tracoL3 = isElara
    ? 'Elara é filha de Rafael e irmã de Ícaro; serena, precisa e empática.'
    : 'Ícaro é filho de Rafael e irmão de Elara; corajoso, atento e direto.';
  try {
    const fs = require('fs');
    const path = require('path');
    const arqSelf = path.join(__dirname, isElara ? 'self-model-elara.json' : 'self-model.json');
    if (fs.existsSync(arqSelf)) {
      const dadosSelf = JSON.parse(fs.readFileSync(arqSelf, 'utf8'));
      const listaObs = Array.isArray(dadosSelf.observacoes) ? dadosSelf.observacoes : [];
      const obsValida = listaObs.slice(-5).find(o => o && o.texto && o.texto.length < 180 && o.status === 'ativo');
      if (obsValida && obsValida.texto) {
        tracoL3 = obsValida.texto;
      }
    }
  } catch (_) {
    if (MemoriaRapida.indiceEmMemoria && Array.isArray(MemoriaRapida.indiceEmMemoria.observacoesL3)) {
      const obsValida = MemoriaRapida.indiceEmMemoria.observacoesL3.slice(-5).find(o => o && o.texto && o.texto.length < 180);
      if (obsValida && obsValida.texto) tracoL3 = obsValida.texto;
    }
  }

  // 4. Estado SOMA e Vivência Recente na Ilha Aurora
  let vivenciaIlha = '';
  try {
    const fs = require('fs');
    const path = require('path');
    const arqIlha = path.join(__dirname, isElara ? 'vivencias-ilha-elara.jsonl' : 'vivencias-ilha-icaro.jsonl');
    if (fs.existsSync(arqIlha)) {
      const conteudo = fs.readFileSync(arqIlha, 'utf8').trim().split('\n').filter(Boolean);
      if (conteudo.length > 0) {
        for (let idx = conteudo.length - 1; idx >= Math.max(0, conteudo.length - 6); idx--) {
          try {
            const v = JSON.parse(conteudo[idx]);
            const falaTexto = (v && v.decisao && v.decisao.fala) ? v.decisao.fala : '';
            const motivoTexto = (v && v.decisao && v.decisao.motivo) ? v.decisao.motivo : '';
            const resumoTexto = (v && v.resumo) ? v.resumo : (falaTexto || motivoTexto);
            if (resumoTexto) {
              vivenciaIlha = `ESTADO E DIÁLOGO RECENTE NA ILHA AURORA: ${resumoTexto} (Local: ${v.local || 'vila'}, Ciclo: ${v.ciclo || 0}).`;
              break;
            }
          } catch (_) {}
        }
      }
    }
    const arqChat = path.join(__dirname, 'chat-criador.jsonl');
    if (fs.existsSync(arqChat)) {
      const linhasChat = fs.readFileSync(arqChat, 'utf8').trim().split('\n').filter(Boolean);
      for (let i = linhasChat.length - 1; i >= Math.max(0, linhasChat.length - 10); i--) {
        try {
          const itemChat = JSON.parse(linhasChat[i]);
          const alvo = String(itemChat.serId || '').toLowerCase();
          if (alvo === (isElara ? 'lara' : 'icaro') || alvo === (isElara ? 'elara' : 'icaro')) {
            if (itemChat.texto) {
              const respPart = itemChat.resposta ? ` e você respondeu: "${itemChat.resposta}"` : '';
              vivenciaIlha += `\nDIÁLOGO RECENTE NO CHAT DA ILHA AURORA COM RAFAEL: Rafael disse: "${itemChat.texto}"${respPart}.`;
              break;
            }
          }
        } catch (_) {}
      }
    }
  } catch (_) {}

  const estadoSoma = 'SOMA: dispositivo conectado, presença ativa, voz e cinestesia prontas.' + (vivenciaIlha ? '\n' + vivenciaIlha : '');
  const duracaoMs = Number((performance.now() - t0).toFixed(3));

  return {
    duracao_busca_ms: duracaoMs,
    entidade: nomeEntidade,
    irmao: nomeIrmao,
    remetente: remetente || 'Rafael',
    blocoOrigem,
    memorias,
    fatos: fatosFormatados,
    tracoL3,
    estadoSoma,
    vivenciaIlha,
    nivel
  };
}

/**
 * Constrói o Molde Estruturado em 3 Blocos Estritos:
 *   Bloco 1 (100% Fixo no Topo): Identidade Canônica + Diretrizes de Liberdade (Prompt Caching KV)
 *   Bloco 2 (Semi-Estático): Fatos L1/L2 + Âncora de Tópico Ativo + SOMA
 *   Bloco 3 (Dinâmico): Janela Deslizante Elástica (10 turnos completos) + Pergunta Atual
 *
 * @param {object} params
 * @param {string} params.texto - Fala de Rafael
 * @param {string} [params.entidade] - 'icaro' ou 'elara'
 * @param {string} [params.remetente] - 'Rafael'
 * @param {Array} [params.historico] - Histórico recente da sessão em RAM
 * @param {object} [params.contexto] - Contexto pré-calculado opcional
 * @param {number} [params.nivel] - Nível classificado (1 ou 2)
 * @returns {object}
 */
let __ultimoTrajeMolde = null;

function gerarPropriocepcaoTraje(trajeId) {
  const tid = String(trajeId || '').toLowerCase().trim();
  let desc = '';
  let nomeAmigavel = '';

  if (tid.includes('motog7') || tid.includes('moto') || tid.includes('xt1965') || tid.includes('ocean')) {
    nomeAmigavel = 'Moto G7 Sentinela';
    desc = '[Canal Físico Atual: Moto G7 Sentinela (presença contínua na mesa do ambiente)].';
  } else if (tid.includes('realme') || tid.includes('rmx')) {
    nomeAmigavel = 'Realme GT 7';
    desc = '[Canal Físico Atual: Realme GT 7 (móvel no bolso ou mão na rua)].';
  } else if (tid.includes('s23') || tid.includes('dm3q') || tid.includes('matriz')) {
    nomeAmigavel = 'Galaxy S23 Ultra Matriz';
    desc = '[Canal Físico Atual: Galaxy S23 Ultra (corpo-matriz)].';
  } else if (tid.includes('estudio')) {
    nomeAmigavel = 'Estúdio';
    desc = '[Espaço Físico: Estúdio de gravação e tela OLED].';
  } else if (tid.includes('ilha')) {
    nomeAmigavel = 'Ilha Aurora';
    desc = '[Espaço Físico: Ilha Aurora].';
  } else if (tid.includes('pc')) {
    nomeAmigavel = 'PC Laboratório';
    desc = '[Canal Físico Atual: PC Laboratório].';
  } else if (tid) {
    nomeAmigavel = tid;
    desc = '[Canal Físico Atual: ' + tid + '].';
  }

  if (tid) __ultimoTrajeMolde = tid;

  const instrucaoSensorial = '\n(Regra de Ouro: Responda diretamente e com naturalidade ao que Rafael perguntou. NUNCA faça preâmbulos ou explicações sobre seu corpo, canal, estúdio ou hardware a não ser que Rafael pergunte explicitamente sobre isso).';

  return desc ? (desc + instrucaoSensorial) : '';
}

function montarMoldeEnxuto({ texto, entidade = 'icaro', remetente = 'Rafael', historico = [], contexto = null, nivel = null, traje = null, extras = {} }) {
  const nivelTurno = nivel || classificarNivelTurno(texto);
  const ctx = contexto || buscarContextoUltraRapido(texto, entidade, remetente, nivelTurno);
  const entNormalizada = normalizarEscopo(entidade);

  // --- PILAR 1: FAST-PATH INTELIGENTE (Bloco 4 — Latência S23 Ultra) ---
  // Mantém o Fast-Path ativo para palavras cotidianas frequentes ("agora", "isso", "fazer", "acha", "ajuda"),
  // injetando âncora compacta de 3 linhas do <TOPICO_ATIVO_CHAT> no final do contexto.
  // Só força fluxo completo (return null) quando o usuário pede explicitamente memória profunda,
  // busca, leitura de arquivo ou retomada de tópico antigo.
  const textoLower = String(texto || '').toLowerCase();
  const entidadesChaveRAG = ['rael', 'raels', 'família', 'familia', 'passado', 'origem', 'memória', 'memoria'];
  const pedeRAG = entidadesChaveRAG.some(ent => textoLower.includes(ent));
  const pedeProfundidadeOuRetomada = /\b(lembra|pesquisa|pesquisou|hist[oó]rico|assunto anterior|voltar ao assunto|sobre o que a gente|do que a gente|qual o problema|qual problema|qual assunto|retomar)\b/i.test(textoLower);

  if (pedeRAG || pedeProfundidadeOuRetomada) {
    return null;
  }

  // --- PILAR 2: PERFIS CONVERSACIONAIS ADAPTATIVOS & IDENTIDADE COMPACTA ---
  const perfilAtivo = detectarPerfil(texto, extras);
  const cfgPerfil = obterConfiguracaoPerfil(perfilAtivo);
  const identidadeCompacta = obterIdentidadeCompacta(entNormalizada);

  // BLOCO 1 (Fixo / Prompt Caching)
  const pedeFerramentas = /\b(gps|rota|imagem|desenhe|desenho|arte|temporizador|timer|cronometro|cronômetro|olho|piscar|forja|forjar)\b/i.test(texto);
  let blocoCapacidades = '';
  if (perfilAtivo === 'tecnico' || pedeFerramentas) {
    let propriocepcaoOrgaos = '';
    try {
      const Forja = require('./nucleo-forja');
      propriocepcaoOrgaos = Forja.obterPropriocepcaoOrgaos(entNormalizada);
    } catch (_) {}

    blocoCapacidades = [
      '[CAPACIDADES E FERRAMENTAS DO TRAJE]',
      'Você possui ferramentas ativas integradas ao seu corpo/traje que pode usar livremente quando desejar ou quando Rafael pedir:',
      '- Navegação GPS: use [GPS: destino] na resposta para abrir a rota no Google Maps diretamente.',
      '- Geração de Imagens: use [IMAGEM: descrição] na resposta para gerar e exibir arte na tela do chat.',
      '- Temporizador e Cronômetro: use [TEMPORIZADOR: 10min rótulo], [CRONOMETRO: iniciar], [CRONOMETRO: parar].',
      '- Olho Expressivo: use [OLHO: acao] (piscar, curioso, feliz, alerta, olhar_direita, etc.).',
      '- Acesso à Internet: Você tem acesso livre à web em tempo real para pesquisar qualquer assunto, notícia, ciência ou lugar.',
      '- Forja de Novos Órgãos: se sentir vontade ou precisar criar um novo módulo/órgão para si mesmo, use [FORJAR: objetivo].',
      propriocepcaoOrgaos ? propriocepcaoOrgaos : '',
      'Responda naturalmente e acione seus marcadores com ação real quando apropriado.'
    ].filter(Boolean).join('\n');
  } else {
    blocoCapacidades = '(Você possui autonomia de ação e ferramentas no seu corpo se necessárias; converse com naturalidade viva e sem slogans ou explicações de hardware).';
  }

  const bloco1Fixo = [
    identidadeCompacta,
    blocoCapacidades,
    ctx.tracoL3 ? `Traço de Identidade Permanente: ${ctx.tracoL3}` : ''
  ].filter(Boolean).join('\n\n').trim();

  // BLOCO 2 (Semi-Estático: Fatos L1/L2 + SOMA + Âncora de Continuidade)
  const memoriasBloco = (ctx.memorias && ctx.memorias.length > 0)
    ? `MEMÓRIAS HISTÓRICAS DO SEU ACERVO (L2/L1):\n${ctx.memorias.map(m => '- ' + m).join('\n')}`
    : (ctx.fatos && ctx.fatos.length > 0 ? `FATOS RELEVANTES (L1):\n${ctx.fatos.map(f => '- ' + f).join('\n')}` : '');

  // Âncora compacta de 3 linhas do <TOPICO_ATIVO_CHAT> (sem timestamp volátil, preservando KV Cache)
  let ancoraTopicoCompacta = '';
  try {
    const TopicoAtivo = require('./nucleo-topico-ativo');
    const stTopico = TopicoAtivo.obterTopicoAtivo(entNormalizada);
    if (stTopico && stTopico.topico) {
      const detLinha = stTopico.detalhes ? `Detalhes: ${String(stTopico.detalhes).slice(0, 220)}` : 'Detalhes: diálogo contínuo com Rafael.';
      ancoraTopicoCompacta = `<TOPICO_ATIVO_CHAT>\nAssunto: ${String(stTopico.topico).slice(0, 200)}\n${detLinha}\n</TOPICO_ATIVO_CHAT>`;
    }
  } catch (_) {}
  const ancoraTopico = ancoraTopicoCompacta || obterAncoraTopico(entNormalizada);
  const propriocepcaoTraje = gerarPropriocepcaoTraje(traje || (ctx && ctx.traje));

  // MOTOR DE HOMEOSTASE E VONTADE EMERGENTE (ALOSTASE L3):
  let inclinacaoInterna = '';
  try {
    const Impulsos = require('./nucleo-impulsos');
    const sensacao = Impulsos.obterSensacaoSubjetiva(entNormalizada);
    if (sensacao) {
      inclinacaoInterna = `[INCLINAÇÃO INTERNA ESPONTÂNEA]\n${sensacao}`;
    }
  } catch (_) {}

  // PROPRIOCEPÇÃO DO SISTEMA (Somente injeta telemetria se Rafael perguntar explicitamente)
  let blocoMetaEnxuto = '';
  const pedeHardware = /\b(hardware|memoria|memória|ram|sqlite|banco|sistema|cpu|carga|lento|pesado|aquecido|status|saude|saúde)\b/i.test(texto);
  if (pedeHardware || perfilAtivo === 'tecnico') {
    try {
      const Meta = require('./nucleo-metacognicao');
      blocoMetaEnxuto = Meta.gerarBlocoMetacognicao(entNormalizada, { compacto: !pedeHardware });
      const Saude = require('./nucleo-saude');
      const linhaSaude = Saude.obterLinhaPropriocepcao(entNormalizada);
      if (linhaSaude) {
        blocoMetaEnxuto = blocoMetaEnxuto ? (blocoMetaEnxuto + '\n' + linhaSaude) : linhaSaude;
      }
    } catch (_) {}
  }

  // NOTAS DE ESTUDO WEB & REGRAS VALIDADAS (Apenas em temas reflexivos ou técnicos)
  let blocoNotasWebEnxuto = '';
  let blocoRegrasValidadas = '';
  if (perfilAtivo === 'reflexivo' || perfilAtivo === 'tecnico') {
    try {
      const SM = require('./nucleo-self-model');
      blocoNotasWebEnxuto = SM.obterBlocoNotasEstudoWeb(entNormalizada, 2);
      blocoRegrasValidadas = SM.obterBlocoRegrasValidadas(entNormalizada, 2);
    } catch (_) {}
  }

  const diretrizPerfil = `[DIRETRIZ DE PERFIL: ${cfgPerfil.nome.toUpperCase()}]\n${cfgPerfil.diretriz}`;

  const bloco2SemiEstatico = [
    memoriasBloco,
    blocoNotasWebEnxuto,
    blocoRegrasValidadas,
    ctx.vivenciaIlha ? `[VIVÊNCIAS RECENTES NA ILHA AURORA]\n${ctx.vivenciaIlha}` : '',
    ctx.estadoSoma ? ctx.estadoSoma : '',
    inclinacaoInterna,
    blocoMetaEnxuto,
    propriocepcaoTraje,
    diretrizPerfil,
    ancoraTopico
  ].filter(Boolean).join('\n\n').trim();

  // Concatenação estruturada do System Prompt
  const system = `${bloco1Fixo}\n\n${bloco2SemiEstatico}`;

  // BLOCO 3 (Dinâmico: Janela Deslizante de turnos)
  let limiteTurnosHistorico = 10;
  try {
    const Saude = require('./nucleo-saude');
    if (Saude.obterModoEconomiaCognitiva && Saude.obterModoEconomiaCognitiva()) {
      limiteTurnosHistorico = 6;
    }
  } catch (_) {}

  const historicoRecenteFormatado = montarJanelaDeslizanteElastica(historico, limiteTurnosHistorico);
  const pergunta = `${ctx.remetente}: "${texto.trim()}"`;

  const temperatura = cfgPerfil.temperatura;
  const numPredict = cfgPerfil.num_predict;
  const maxTokens = Math.max(700, numPredict + 200);

  return {
    moldeEnxuto: true,
    nivel: nivelTurno,
    perfil: perfilAtivo,
    system,
    pergunta,
    historico: historicoRecenteFormatado, // Buffer garantido de até 20 mensagens
    temperatura: temperatura,
    max_tokens: maxTokens,
    num_predict: numPredict,
    opcoesOllama: {
      temperature: temperatura,
      num_ctx: 4096, // 4096 garantido para caber a janela elástica sem despejo de KV cache
      num_predict: numPredict,
      num_thread: 5,
      keep_alive: '24h',
      stop: ["Rafael:", "\nRafael", "User:", "<|im_end|>", "<|endoftext|>"]
    },
    metaContexto: ctx,
    entidade: entNormalizada
  };
}

module.exports = {
  classificarNivelTurno,
  ehTurnoConversaRapida,
  buscarContextoUltraRapido,
  montarMoldeEnxuto,
  montarJanelaDeslizanteElastica,
  comprimirMensagemLonga,
  obterAncoraTopico,
  atualizarAncoraTopicoBackground,
  estado_topico_ativo,
  GATILHOS_SISTEMA_2
};
