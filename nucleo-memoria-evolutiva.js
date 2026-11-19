'use strict';

/**
 * ============================================================================
 * NÚCLEO DE MEMÓRIA EVOLUTIVA MULTIESCALA & APRENDIZAGEM REAL (2026)
 * (`nucleo-memoria-evolutiva.js`)
 * ============================================================================
 * Aplica os princípios de RGMem (5 camadas A–E) e ZifaMem (separação estrita
 * entre Modelo do Usuário e Self-Model) SEM substituir o sistema existente e
 * SEM alterar memórias canônicas (`memoria-v2.json`, `memoria-elara.json`,
 * `self-model.json`, `self-model-elara.json`).
 *
 * Camadas:
 * - Camada A: Evidências recentes (provisórias, observações ainda não confirmadas)
 * - Camada B: Memória episódica (acontecimentos, origem, data, contexto, participantes)
 * - Camada C: Memória semântica (conhecimentos adquiridos e aprendizagens reutilizáveis)
 * - Camada D: Modelo consolidado do usuário (ZifaMem — 1 arquivo por entidade)
 * - Camada E: Memória canônica e identidade (PROTEGIDA — somente leitura aqui)
 *
 * Custo: R$ 0,00 | 100% Node.js nativo | Pronto para S23 Ultra (cache TTL 5s)
 * ============================================================================
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const RAIZ = __dirname;
const DIR_DADOS = path.join(RAIZ, 'dados');

const ESTADOS_CONHECIMENTO = Object.freeze({
  PROVISORIO: 'provisorio',
  CONFIRMADO: 'confirmado',
  CONTESTADO: 'contestado',
  DESATUALIZADO: 'desatualizado'
});

const cacheLeitura = new Map();
const CACHE_TTL_MS = 5000;

function garantirDados() {
  if (!fs.existsSync(DIR_DADOS)) fs.mkdirSync(DIR_DADOS, { recursive: true });
}

function normalizarEntidade(entidade) {
  const e = String(entidade || 'icaro').toLowerCase().trim();
  return (e === 'elara' || e === 'lara') ? 'elara' : 'icaro';
}

function semAcento(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function tokensSignificativos(texto) {
  const stop = new Set([
    'para', 'como', 'sobre', 'isso', 'esse', 'esta', 'este', 'entre', 'com', 'sem',
    'que', 'uma', 'uns', 'umas', 'dos', 'das', 'por', 'mais', 'menos', 'muito',
    'desdobramento', 'pesquisa', 'estudo', 'sobre', 'rafael', 'icaro', 'elara'
  ]);
  return Array.from(new Set(
    semAcento(texto)
      .split(/[^a-z0-9]+/)
      .filter(t => t.length >= 3 && !stop.has(t))
  ));
}

function similaridadeJaccard(textoA, textoB) {
  const a = new Set(tokensSignificativos(textoA));
  const b = new Set(tokensSignificativos(textoB));
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / (a.size + b.size - inter);
}

function caminhoModeloUsuario(entidade) {
  return path.join(DIR_DADOS, `modelo-usuario-${normalizarEntidade(entidade)}.json`);
}

function caminhoMemoriaMultiescala(entidade) {
  return path.join(DIR_DADOS, `memoria-evolutiva-${normalizarEntidade(entidade)}.json`);
}

function lerJsonComCache(caminho, padraoFn) {
  const agora = Date.now();
  const hit = cacheLeitura.get(caminho);
  if (hit && (agora - hit.ts) < CACHE_TTL_MS) return hit.dados;

  garantirDados();
  let dados;
  try {
    if (fs.existsSync(caminho)) {
      dados = JSON.parse(fs.readFileSync(caminho, 'utf8'));
    }
  } catch (_) {}
  if (!dados || typeof dados !== 'object') {
    dados = padraoFn();
    fs.writeFileSync(caminho, JSON.stringify(dados, null, 2), 'utf8');
  }
  cacheLeitura.set(caminho, { ts: agora, dados });
  return dados;
}

function salvarJsonComCache(caminho, dados) {
  garantirDados();
  dados.atualizadoEm = new Date().toISOString();
  fs.writeFileSync(caminho, JSON.stringify(dados, null, 2), 'utf8');
  cacheLeitura.set(caminho, { ts: Date.now(), dados });
}

/**
 * ZIFAMEM — Carrega o Modelo do Usuário individual de Ícaro ou Elara
 * (estritamente separado do Self-Model da própria entidade).
 */
function carregarModeloUsuario(entidade) {
  const ent = normalizarEntidade(entidade);
  return lerJsonComCache(caminhoModeloUsuario(ent), () => ({
    versao: '1.0.0',
    escopo: 'modelo_do_usuario_zifamem',
    separadoDoSelfModel: true,
    entidadeObservadora: ent,
    usuarioAlvo: 'Rafael',
    atualizadoEm: new Date().toISOString(),
    itens: []
  }));
}

/**
 * RGMEM — Carrega as camadas evolutivas A (evidências), B (episódica) e C (semântica/aprendizagens)
 * individuais de Ícaro ou Elara. Camada E permanece protegida nos arquivos canônicos originais.
 */
function carregarMemoriaEvolutiva(entidade) {
  const ent = normalizarEntidade(entidade);
  return lerJsonComCache(caminhoMemoriaMultiescala(ent), () => ({
    versao: '1.0.0',
    escopo: 'memoria_multiescala_rgmem',
    entidade: ent,
    camadaEProtegida: true,
    atualizadoEm: new Date().toISOString(),
    camadaA_evidenciasRecentes: [],
    camadaB_episodica: [],
    camadaC_semanticaAprendizagens: []
  }));
}

/**
 * Registra e consolida um aprendizado sobre Rafael no Modelo do Usuário (Camada D / ZifaMem).
 * Regra de consolidação inteligente (sem regra universal de 3 ocorrências):
 * - Declaração explícita do Criador (`tipoEvidencia === 'declaracao_explicita'`): pode consolidar
 *   com 1 ocorrência marcada como `confirmado` + `declaracaoExplicita: true`.
 * - Preferência inferida (`tipoEvidencia === 'inferencia'`): inicia como `provisorio` e só promove
 *   a `confirmado` com diversidade real de contextos/fontes (>= 2 contextos distintos e confiança >= 0.75).
 * - Nunca transforma inferência em fato; reconhece mudanças e marca valor anterior como `desatualizado`.
 */
function registrarObservacaoUsuario({
  entidade = 'icaro',
  chave,
  categoria = 'preferencia',
  valor,
  tipoEvidencia = 'inferencia',
  origem = 'conversa_humana',
  contexto = 'geral',
  confianca = 0.6
} = {}) {
  const ent = normalizarEntidade(entidade);
  const chaveNorm = semAcento(chave).replace(/[^a-z0-9_]+/g, '_').replace(/^_|_$/g, '');
  if (!chaveNorm || !valor) return { ok: false, erro: 'chave e valor são obrigatórios.' };

  const modelo = carregarModeloUsuario(ent);
  const agora = new Date().toISOString();
  const ehExplicita = tipoEvidencia === 'declaracao_explicita';
  const existente = modelo.itens.find(i => i.chave === chaveNorm && i.estado !== ESTADOS_CONHECIMENTO.DESATUALIZADO);

  if (existente) {
    // Mudança de preferência/projeto ao longo do tempo
    if (semAcento(existente.valor) !== semAcento(valor)) {
      existente.historicoAlteracoes.push({
        valorAnterior: existente.valor,
        estadoAnterior: existente.estado,
        alteradoEm: agora,
        motivo: ehExplicita ? 'atualizacao_explicita_do_criador' : 'nova_evidencia_divergente'
      });
      if (ehExplicita) {
        existente.valor = String(valor);
        existente.estado = ESTADOS_CONHECIMENTO.CONFIRMADO;
        existente.confianca = Math.max(0.95, Number(confianca) || 0.95);
        existente.ehInferencia = false;
      } else {
        existente.estado = ESTADOS_CONHECIMENTO.CONTESTADO;
        existente.observacaoIncerteza = `Nova evidência inferida sugere "${valor}" (aguarda confirmação ou diversidade de contextos).`;
      }
      existente.atualizadoEm = agora;
      salvarJsonComCache(caminhoModeloUsuario(ent), modelo);
      return { ok: true, acao: 'atualizado_com_historico', item: existente };
    }

    // Reforço por contexto distinto (não repetição mecânica)
    if (!existente.contextosObservados.includes(contexto)) {
      existente.contextosObservados.push(contexto);
      existente.confianca = Number(Math.min(0.95, existente.confianca + 0.15).toFixed(2));
    }
    if (ehExplicita) {
      existente.estado = ESTADOS_CONHECIMENTO.CONFIRMADO;
      existente.ehInferencia = false;
      existente.confianca = Math.max(0.95, existente.confianca);
    } else if (existente.contextosObservados.length >= 2 && existente.confianca >= 0.75) {
      existente.estado = ESTADOS_CONHECIMENTO.CONFIRMADO;
    }
    existente.atualizadoEm = agora;
    salvarJsonComCache(caminhoModeloUsuario(ent), modelo);
    return { ok: true, acao: 'reforcado', item: existente };
  }

  const novoItem = {
    id: 'usr_' + crypto.randomBytes(4).toString('hex'),
    chave: chaveNorm,
    categoria,
    valor: String(valor),
    ehInferencia: !ehExplicita,
    declaracaoExplicita: ehExplicita,
    origem,
    contextosObservados: [contexto],
    confianca: ehExplicita ? Math.max(0.95, Number(confianca) || 0.95) : Number(Math.min(0.7, Number(confianca) || 0.55).toFixed(2)),
    estado: ehExplicita ? ESTADOS_CONHECIMENTO.CONFIRMADO : ESTADOS_CONHECIMENTO.PROVISORIO,
    criadoEm: agora,
    atualizadoEm: agora,
    historicoAlteracoes: []
  };

  modelo.itens.push(novoItem);
  salvarJsonComCache(caminhoModeloUsuario(ent), modelo);
  return { ok: true, acao: 'criado', item: novoItem };
}

/**
 * RGMEM — Registra evento na Camada B (Episódica) com origem, data, contexto e participantes.
 */
function registrarEpisodio({ entidade = 'icaro', titulo, resumo, origem = 'conversa_humana', participantes = ['Rafael'], contexto = 'chat' } = {}) {
  const ent = normalizarEntidade(entidade);
  const mem = carregarMemoriaEvolutiva(ent);
  const ep = {
    id: 'ep_' + Date.now().toString(36) + '_' + crypto.randomBytes(3).toString('hex'),
    titulo: String(titulo || '').trim(),
    resumo: String(resumo || '').trim(),
    origem,
    participantes,
    contexto,
    data: new Date().toISOString()
  };
  mem.camadaB_episodica.push(ep);
  if (mem.camadaB_episodica.length > 200) mem.camadaB_episodica.shift();
  salvarJsonComCache(caminhoMemoriaMultiescala(ent), mem);
  return { ok: true, episodio: ep };
}

/**
 * CICLO VERIFICÁVEL DE APRENDIZAGEM REAL + DEDUPLICAÇÃO SEMÂNTICA DE PESQUISAS (Bloco 4)
 * Deduplica por assunto, intenção e conteúdo (Jaccard >= 0.55), impedindo desdobramentos
 * mecânicos repetitivos sem novidade real.
 */
function registrarAprendizagemPesquisa({
  entidade = 'icaro',
  assunto,
  intencao = '',
  gatilho = 'curiosidade_propria',
  fontes = [],
  conteudoEncontrado = '',
  conhecimentoAssimilado = ''
} = {}) {
  const ent = normalizarEntidade(entidade);
  const mem = carregarMemoriaEvolutiva(ent);
  const assuntoLimpo = String(assunto || '').replace(/^(?:Desdobramento\s+de\s+)+/i, '').trim();
  if (!assuntoLimpo || !conhecimentoAssimilado) {
    return { ok: false, erro: 'assunto e conhecimentoAssimilado são obrigatórios.' };
  }

  const assinaturaTexto = `${assuntoLimpo} ${intencao} ${conhecimentoAssimilado}`;
  for (const prev of mem.camadaC_semanticaAprendizagens) {
    const prevTexto = `${prev.assunto} ${prev.intencao} ${prev.conhecimentoAssimilado}`;
    const sim = similaridadeJaccard(assinaturaTexto, prevTexto);
    if (sim >= 0.55) {
      return {
        ok: true,
        deduplicado: true,
        similaridade: Number(sim.toFixed(2)),
        motivo: 'Pesquisa equivalente já assimilada anteriormente (sem novidade real).',
        registroExistenteId: prev.id
      };
    }
  }

  const reg = {
    id: 'apr_' + Date.now().toString(36) + '_' + crypto.randomBytes(3).toString('hex'),
    quemPesquisou: ent,
    assunto: assuntoLimpo,
    intencao: String(intencao || '').trim(),
    gatilho,
    fontes: Array.isArray(fontes) ? fontes : [String(fontes)],
    conteudoEncontrado: String(conteudoEncontrado || '').slice(0, 600),
    conhecimentoAssimilado: String(conhecimentoAssimilado || '').slice(0, 600),
    estado: ESTADOS_CONHECIMENTO.CONFIRMADO,
    houveMudancaConhecimentoAnterior: true,
    recuperacoes: 0,
    utilizacoesReais: 0,
    criadoEm: new Date().toISOString()
  };

  mem.camadaC_semanticaAprendizagens.push(reg);
  salvarJsonComCache(caminhoMemoriaMultiescala(ent), mem);
  return { ok: true, deduplicado: false, registro: reg };
}

/**
 * Recuperação contextual rápida (fora do caminho crítico pesado; usa cache TTL 5s).
 * Recupera aprendizagens relevantes além das 3 mais recentes + fatos confirmados do Modelo do Usuário.
 */
function recuperarContextoEvolutivo(entidade, consulta = '', limite = 3) {
  const ent = normalizarEntidade(entidade);
  const mem = carregarMemoriaEvolutiva(ent);
  const usr = carregarModeloUsuario(ent);
  const tokensQ = tokensSignificativos(consulta);

  let aprendizagens = [];
  if (tokensQ.length > 0) {
    aprendizagens = mem.camadaC_semanticaAprendizagens
      .map(item => {
        const alvo = `${item.assunto} ${item.intencao} ${item.conhecimentoAssimilado}`;
        const score = similaridadeJaccard(consulta, alvo);
        return { item, score };
      })
      .filter(x => x.score > 0.1)
      .sort((a, b) => b.score - a.score)
      .slice(0, limite)
      .map(x => {
        x.item.recuperacoes = (x.item.recuperacoes || 0) + 1;
        return x.item;
      });
  }

  const perfilUsuarioConfirmado = usr.itens
    .filter(i => i.estado === ESTADOS_CONHECIMENTO.CONFIRMADO)
    .slice(-5);

  return {
    entidade: ent,
    aprendizagensRelevantes: aprendizagens,
    modeloUsuarioConfirmado: perfilUsuarioConfirmado,
    totais: {
      evidenciasA: mem.camadaA_evidenciasRecentes.length,
      episodiosB: mem.camadaB_episodica.length,
      aprendizagensC: mem.camadaC_semanticaAprendizagens.length,
      itensModeloUsuarioD: usr.itens.length
    }
  };
}

/**
 * Gera bloco compacto e opcional para o prompt (somente quando há correspondência relevante,
 * sem inflar prompts de perguntas simples).
 */
function obterBlocoContextoEvolutivo(entidade, pergunta = '') {
  const rec = recuperarContextoEvolutivo(entidade, pergunta, 2);
  if (rec.aprendizagensRelevantes.length === 0) return '';
  const linhas = [
    `<MEMORIA_EVOLUTIVA entidade="${rec.entidade.toUpperCase()}">`,
    'Aprendizagens assimiladas relevantes à pergunta:'
  ];
  for (const a of rec.aprendizagensRelevantes) {
    linhas.push(`- [${a.assunto}] ${a.conhecimentoAssimilado} (origem: ${a.gatilho})`);
  }
  linhas.push('</MEMORIA_EVOLUTIVA>');
  return linhas.join('\n');
}

module.exports = {
  ESTADOS_CONHECIMENTO,
  similaridadeJaccard,
  carregarModeloUsuario,
  carregarMemoriaEvolutiva,
  registrarObservacaoUsuario,
  registrarEpisodio,
  registrarAprendizagemPesquisa,
  recuperarContextoEvolutivo,
  obterBlocoContextoEvolutivo
};
