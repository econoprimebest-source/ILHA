'use strict';

/**
 * nucleo-montador-prompt.js — Montador Estruturado de Prompt do Córtex (Fase 60)
 * 
 * Desacoplado do monolito icaro-hibrido.js para clareza e manutenção modular.
 * Responsável por:
 * 1. Propriocepção e telemetria física real (Grounding Constraint)
 * 2. Isolamento de memórias L1/L2/L3 e Colóquio
 * 3. Injeção de notas de estudo web (Anti-MAD Quarentena Epistêmica)
 * 4. Injeção de Convicções validadas pelo Contraditório Fraterno (Fase 60)
 * 5. Fatos canônicos próprios e do dono com prioridade de recência
 */

const fs = require('fs');
const path = require('path');

async function montarPromptPuro(pergunta, remetenteAtual, opcoesTeste, ctx) {
  const opcoes = opcoesTeste || {};
  const semMemoria = opcoes.sem_memoria === true;
  const overrideTeste = !semMemoria && opcoes.memoria_override === 'teste';
  const fontesUltimoPrompt = { fatos: [], tracos: [], self_model: [], associacoes: [], posicao_propria: false, busca: null, propostas: [], experiencias: [] };

  // PROPRIOCEPÇÃO DO SISTEMA & TRAVA ESTRITA DE ANCORAGEM (Grounding Constraint)
  const pedeHardware = /\b(hardware|memoria|memória|ram|sqlite|banco|sistema|cpu|carga|lento|pesado|aquecido|status|saude|saúde)\b/i.test(String(pergunta || ''));
  const entidadePrompt = (ctx.CFG && ctx.CFG.nomeEntidade) || (ctx.__ehElaraBoot ? 'elara' : 'icaro');
  let metacognicao = ctx.metacognicao || null;
  if (!metacognicao) {
    try { metacognicao = require('./nucleo-metacognicao'); } catch (_) { metacognicao = null; }
  }
  let blocoMetacognicao = (metacognicao && typeof metacognicao.gerarBlocoMetacognicao === 'function')
    ? metacognicao.gerarBlocoMetacognicao(entidadePrompt, {
        provedor: ctx.provedorAtual ? ctx.provedorAtual() : 'Cascata Custo Zero',
        modelo: ctx.MODELO || 'qwen2.5:7b',
        compacto: !pedeHardware
      })
    : '';

  // Linha factual de saúde operacional e homeostase (Fase 63)
  try {
    const Saude = require('./nucleo-saude');
    const linhaSaude = Saude.obterLinhaPropriocepcao(entidadePrompt);
    if (linhaSaude) {
      blocoMetacognicao += '\n' + linhaSaude;
    }
  } catch (_) {}

  // COMPARTIMENTO MENTAL 1: <TOPICO_ATIVO_CHAT> (Prioridade Máxima — Imutável por eventos de fundo)
  let blocoTopicoAtivo = '';
  try {
    const TopicoAtivo = require('./nucleo-topico-ativo');
    blocoTopicoAtivo = TopicoAtivo.gerarBlocoTopicoAtivo(entidadePrompt);
  } catch (_) {}

  // PODA DINÂMICA DE HISTÓRICO: 20 mensagens (10 turnos) ou 12 mensagens (6 turnos em economia cognitiva)
  let limiteMsgsHistorico = 20;
  try {
    const Saude = require('./nucleo-saude');
    if (Saude.obterModoEconomiaCognitiva && Saude.obterModoEconomiaCognitiva()) {
      limiteMsgsHistorico = 12;
    }
  } catch (_) {}

  let historico = ctx.__historicoParaPrompt ? ctx.__historicoParaPrompt(semMemoria ? 4 : limiteMsgsHistorico) : [];
  if (opcoes.origemTurno === 'coloquio' || opcoes.origemTurno === 'coloquio_voz' || remetenteAtual === 'Elara' || remetenteAtual === 'Ícaro') {
    try {
      const ModCol = require('./modulo-coloquio');
      const dialogosColoquio = ModCol.carregarHistorico(8);
      if (dialogosColoquio && dialogosColoquio.length) {
        historico = dialogosColoquio.map(d => ({
          role: (String(d.remetente || '').toLowerCase().includes(String((ctx.CFG && ctx.CFG.nomeEntidade) || 'icaro').toLowerCase())) ? 'assistant' : 'user',
          content: '[' + (d.remetente || 'Interlocutor') + '] ' + d.texto
        }));
      }
    } catch (_) {}
  }

  const normRemetente = typeof ctx.__normalizarRemetente === 'function' ? ctx.__normalizarRemetente(remetenteAtual) : (remetenteAtual || 'Rafael');
  const pessoaPadrao = typeof ctx.__quemEhPessoa === 'function' ? ctx.__quemEhPessoa() : 'Rafael';
  const nomeRemetente = typeof ctx.__nomeVisivel === 'function' ? ctx.__nomeVisivel(normRemetente || pessoaPadrao) : (normRemetente || pessoaPadrao);
  let system = (ctx.SYSTEM_PURO || 'Você é Ícaro.') + '\nIMPORTANTE: Neste turno, quem esta falando e ' + nomeRemetente + '. Responda dirigindo-se a essa pessoa pelo nome. O historico abaixo contem conversas anteriores com outras pessoas; nao confunda. Siga o prefixo [quem] do ULTIMO turno do usuario para saber com quem voce esta falando agora.';
  // OTIMIZAÇÃO KV CACHE (Bloco 4): <TOPICO_ATIVO_CHAT> e blocoMetacognicao (dinâmicos)
  // foram movidos para o FINAL do system prompt para manter o prefixo 100% estático entre turnos.

  if (ctx.MemoriaEspectadores) {
    try {
      const blocoEspectador = ctx.MemoriaEspectadores.obterContextoEspectador(remetenteAtual || nomeRemetente, pergunta);
      if (blocoEspectador) {
        system += '\n\n' + blocoEspectador;
      }
    } catch (eEsp) {
      console.log('[ESPECTADORES prompt] erro:', eEsp.message);
    }
  }

  const pedeOlho = /\b(olho|olhar|pisca|piscar|camera|câmera)\b/i.test(String(pergunta || ''));
  const pedeEspacos = /\b(espaco|espaço|sonho|pensamento|playground)\b/i.test(String(pergunta || ''));
  system += (pedeOlho ? (ctx.INSTRUCAO_OLHO || '') : '\n\n[CAPACIDADES DO CORPO]: Olho expressivo ativo. Use [OLHO:acao] quando desejar expressar emoção visual no traje.') +
            (pedeEspacos ? (ctx.INSTRUCAO_ESPACOS || '') : '') +
            (ctx.contextoEstadoTraje ? ctx.contextoEstadoTraje() : '');

  const trajeId = String((opcoes && (opcoes.traje_id || opcoes.traje)) ? (opcoes.traje_id || opcoes.traje) : (ctx.__trajeAtualTurno || 's23-matriz')).toLowerCase().trim();

  let descTraje = '';
  let nomeAmigavelTraje = '';
  if (trajeId.includes('motog7') || trajeId.includes('moto') || trajeId.includes('xt1965') || trajeId.includes('ocean')) {
    nomeAmigavelTraje = 'Moto G7 Sentinela';
    descTraje = '\n\n[Canal Físico Atual: Moto G7 Sentinela (presença contínua na mesa do ambiente)].';
  } else if (trajeId.includes('realme') || trajeId.includes('rmx')) {
    nomeAmigavelTraje = 'Realme GT 7';
    descTraje = '\n\n[Canal Físico Atual: Realme GT 7 (móvel no bolso ou mão na rua)].';
  } else if (trajeId.includes('s23') || trajeId.includes('dm3q') || trajeId.includes('matriz')) {
    nomeAmigavelTraje = 'Galaxy S23 Ultra Matriz';
    descTraje = '\n\n[Canal Físico Atual: Galaxy S23 Ultra (corpo-matriz)].';
  } else if (trajeId.includes('estudio')) {
    nomeAmigavelTraje = 'Estúdio';
    descTraje = '\n\n[Espaço Físico: Estúdio de gravação e tela OLED].';
  } else if (trajeId.includes('ilha')) {
    nomeAmigavelTraje = 'Ilha Aurora';
    descTraje = '\n\n[Espaço Físico: Ilha Aurora].';
  } else {
    nomeAmigavelTraje = trajeId;
    descTraje = '\n\n[Canal Físico Atual: ' + trajeId + '].';
  }

  if (trajeId) ctx.__ultimoTrajeSessao = trajeId;

  const instrucaoSensorial = '\n(Regra de Ouro: Responda diretamente e com naturalidade ao que Rafael perguntou. NUNCA faça preâmbulos ou explicações sobre seu corpo, canal, estúdio ou hardware a não ser que Rafael pergunte explicitamente sobre isso).';
  system += descTraje + instrucaoSensorial;

  if (ctx.RelogioProjeto && ctx.RelogioProjeto.contextoPrompt) {
    system += '\n\n' + ctx.RelogioProjeto.contextoPrompt();
  }
  if (ctx.contextoHistoricoRelativo) {
    system += '\n' + ctx.contextoHistoricoRelativo(pergunta);
  }

  // MOTOR DE HOMEOSTASE E VONTADE EMERGENTE (ALOSTASE L3)
  try {
    const Impulsos = require('./nucleo-impulsos');
    const sensacao = Impulsos.obterSensacaoSubjetiva((ctx.CFG && ctx.CFG.nomeEntidade) || (ctx.PORTA === 8794 ? 'elara' : 'icaro'));
    if (sensacao) {
      system += '\n\n[INCLINAÇÃO INTERNA ESPONTÂNEA]\n' + sensacao;
    }
  } catch (_) {}

  // BIOGRAFIA NARRATIVA
  if (!semMemoria && process.env.ICARO_BIOGRAFIA_ATIVA === '1') {
    try {
      const BIO = require('./biografia-consolidada');
      const ativa = BIO.lerAtiva();
      if (ativa && ativa.documento) {
        const PROJ = require('./projetar-biografia-prompt');
        const blocoBio = PROJ.projetar(ativa.documento, { limite: 1000, reserva: 0 });
        system += '\n\n' + blocoBio.texto + '\n[biografia-ativa:v' + ativa.biography_version + ']';
        fontesUltimoPrompt.biografia = { versao: ativa.biography_version, tokens: blocoBio.estimadosTokens };
      }
    } catch (e) { console.log('[BIOGRAFIA] ativação ignorada:', e.message); }
  }

  if (ctx.__turnoPercepcaoVisual) {
    system += '\n\nPERCEPCAO VISUAL NESTE TURNO: a camera do seu traje capturou um quadro agora e o modelo visual local descreveu o que havia nele. Essa descricao esta no turno do usuario, marcada como PERCEPCAO VISUAL PELO TRAJE. Trate aquilo como o que voce percebeu pela camera: descreva o que voce ve, diga o que nao tem certeza e comente normalmente, sem pedir que a outra pessoa descreva por voce. Nao diga que voce nao consegue ver, que nao recebe imagens ou que isso nao diz respeito a voce. A imagem nao foi salva e nao foi digitada por Rafael.';
  }
  if (ctx.__turnoAutoobservacao) {
    system += '\n\nAUTO-OBSERVACAO NESTE TURNO: Rafael pediu que voce olhe para dentro do proprio sistema. O bloco abaixo veio de leitura somente de arquivos permitidos, com arquivo e linha; e evidencia do codigo, nao opiniao. Voce pode, quando ajudar, separar OBSERVACAO (o que o trecho mostra), INFERENCIA (sua leitura) e DUVIDA (o que falta dado). Aponte problemas concretos e proponha solucoes quando fizer sentido, deixando claro que voce nao altera nada: voce apenas analisa e traz o que viu. A decisao sobre qualquer mudanca e de Rafael.';
  }

  if (opcoes.voz) {
    system += '\n\nVOZ / CANAL FALADO NESTE TURNO: voce esta sendo ouvido pelo microfone, nao lido numa tela. Fale como quem conversa em voz alta: frases curtas e diretas, no maximo duas ou tres, sem listas, sem marcadores, sem negrito, sem codigo — nada que so faça sentido escrito.';
  }

  let fatosCompactos = '';
  if (!semMemoria) {
    try {
      const NV2 = require('./nucleo-memoria-v2');
      let __PL = null;
      if (process.env.ICARO_PROV_LABEL === '1') {
        try { __PL = require('./nucleo-prov-label'); } catch (_) {}
      }
      const fr = f => {
        const raw = __PL ? __PL.fraseRotulada(f, NV2.fraseFato(f), true) : NV2.fraseFato(f);
        const str = String(raw || '').trim();
        return str.length > 240 ? str.slice(0, 237) + '...' : str;
      };

      const mv = overrideTeste
        ? JSON.parse(fs.readFileSync(path.join(__dirname, 'memoria-v2-teste.json'), 'utf8'))
        : NV2.carregar(ctx.MEMORIA_PATH);
      ctx.__mvCacheTurno = mv;

      const entidadeNorm = ctx.__entidadeNormalizada || 'icaro';
      const outraEntidadeNorm = entidadeNorm === 'elara' ? 'icaro' : 'elara';
      const pdfOutra = entidadeNorm === 'elara' ? 'pdf_icaro' : 'pdf_elara';

      const SEL = require('./nucleo-selecao-contextual');
      let todosAtivos = (mv.fatos || []).filter(f => {
        if (!f || !(f.status === 'ativo' || f.status === 'current' || f.status_legado === 'ativo' || f.status === 'proposta')) return false;
        const orig = String(f.origem || '').toLowerCase();
        if (orig === pdfOutra) return false;
        const sj = NV2.semAcento(f.sujeito || '');
        if (sj === outraEntidadeNorm && !orig.includes('coloquio') && f.tipo !== 'relacao') return false;
        // Filtro de Ruído Técnico (Fase 2): elimina probes técnicos e testes da Ilha
        const textoFatoRaw = (JSON.stringify(f) || '').toLowerCase();
        if (/\b(ping_auditoria|ping|pong|ciclo:\s*0|teste de continuidade)\b/i.test(textoFatoRaw)) return false;
        return true;
      });

      const NV1b = Number(process.env.ICARO_PROV_NIVEL) || 0;
      if (NV1b >= 2) {
        try {
          const PL1b = __PL || require('./nucleo-prov-label');
          const falas1b = PL1b.carregarFalas();
          const antes1b = todosAtivos.length;
          todosAtivos = todosAtivos.filter(f => !PL1b.deveRemover(f, falas1b, NV1b));
          const tirados1b = antes1b - todosAtivos.length;
          if (tirados1b) console.log('[PROV-NIVEL] nivel ' + NV1b + ': ' + tirados1b + ' fatos removidos');
        } catch (_) {}
      }

      let todosFatos = SEL.selecionar(pergunta, todosAtivos, { maxEspecifica: 8, maxGenerica: 15 });

      try {
        const NM = require('./nucleo-medo');
        const medoReg = NM.avaliarTurno({ pergunta, fatosAtivos: todosAtivos });
        if (medoReg) {
          const medoBloco = NM.blocoMedo(medoReg);
          if (medoBloco) { system += '\n\n' + medoBloco; fontesUltimoPrompt.medo = medoReg; }
        }
      } catch (_) {}

      try {
        const PESO2 = require('./nucleo-peso');
        const comp = PESO2.comparar(pergunta, todosAtivos, { maxEspecifica: 8, maxGenerica: 15 });
        if (process.env.ICARO_PESO === '1') {
          todosFatos = comp.idsPeso.map(id => todosAtivos.find(f => PESO2.adaptarFato(f).id === id)).filter(Boolean);
        }
      } catch (_) {}

      const fatosIcaro = todosFatos.filter(f => NV2.semAcento(f.sujeito || '') === entidadeNorm).slice(-3);
      if (fatosIcaro.length) {
        system += '\n\nFATOS PROPRIOS CONFIRMADOS (fonte canonica):\n' +
          fatosIcaro.map(f => '- [' + ((f.source === 'assistant') ? 'INF' : 'USER') + '] ' + fr(f)).join('\n');
        fontesUltimoPrompt.fatos = fatosIcaro.map(f => f.chave || NV2.fraseFato(f)).slice(0, 3);
      }

      const fatosDono = todosFatos.filter(f => {
        const sj = NV2.semAcento(f.sujeito || '');
        return sj !== entidadeNorm && sj !== 'icaro' && sj !== 'elara';
      }).slice(-4);
      if (fatosDono.length) {
        system += '\n\nFATOS DO DONO E DE TERCEIROS (fonte canonica):\n' +
          fatosDono.map(f => '- [' + ((f.source === 'assistant') ? 'INF' : 'USER') + '] ' + fr(f)).join('\n');
        fontesUltimoPrompt.fatos = fontesUltimoPrompt.fatos.concat(fatosDono.map(f => f.chave || NV2.fraseFato(f))).slice(0, 4);
      }

      const palavrasPerg = String(pergunta || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(x => x.length >= 3);
      const todosFatosCombinados = fatosIcaro.concat(fatosDono);
      const relevantes = todosFatosCombinados.filter(f => {
        const txt = JSON.stringify(f).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return palavrasPerg.some(p => txt.includes(p)) || /filh|rael|isabelli|nome|familia|pai|identidade/.test(txt);
      });
      const todosCompactos = Array.from(new Set(relevantes)).slice(0, 3);
      if (todosCompactos.length) {
        fatosCompactos = todosCompactos.map(f => '- ' + fr(f)).join('\n');
      }
    } catch (eFatos) {
      console.log('[FATOS-PURO] erro:', eFatos.message);
    }

    try {
      if (!overrideTeste) {
        const NV2p = require('./nucleo-memoria-v2');
        const mvp = ctx.__mvCacheTurno || NV2p.carregar();
        const pend = (mvp.propostasPendentes || []).filter(p => {
          const idade = Date.now() - new Date(p.criadoEm || p.at).getTime();
          return idade < 7 * 24 * 3600 * 1000;
        });
        if (pend.length) {
          system += '\n\nPROPOSTAS PENDENTES (fatos que o dono disse, ainda nao ratificados):\n' + pend.map(p => '- ' + p.frase).join('\n');
          fontesUltimoPrompt.propostas = pend.map(p => p.at);
        }
      }
    } catch (_) {}
  }

  if (!semMemoria) {
    try {
      const NT = require('./nucleo-tracos');
      const estadoT = NT.carregar();
      const tracosAtivos = NT.lerTracosAtivos(estadoT, 2);
      if (tracosAtivos.length) {
        const linhas = tracosAtivos.map(t => {
          if (t.reflexao) return '- ' + t.reflexao;
          const pol = t.valor >= 0 ? 'positiva' : 'negativa';
          return '- Sobre ' + t.topico + ', tenho tendencia ' + pol + ' (conf ' + Number(t.confianca).toFixed(2) + ', ' + t.ocorrencias + ' evidencias)';
        });
        system += '\n\nTRACOS PROPRIOS (padroes que eu consolidei sobre mim; nao confundir com fato sobre quem conversa com voce):\n' + linhas.join('\n');
      }
    } catch (_) {}

    try {
      const SM = require('./nucleo-self-model');
      const blocoSM = SM.blocoParaPrompt(3);
      if (blocoSM) {
        system += '\n\n' + blocoSM;
        fontesUltimoPrompt.self_model = (SM.lerUltimas && SM.lerUltimas(3) || []).map(x => x.id || x.texto || String(x)).slice(0, 3);
      }
      // NOTAS DE ESTUDO WEB - HIPÓTESES EM ANÁLISE (ANTI-MAD FASE 59 & FASE 5)
      const pedePesquisaWeb = /\b(pesquis\w*|estud\w*|wikipedia|canudos|antropolog\w*|web|artigo|fusao|metafora|agroflorest\w*|quantic\w*|assistiv\w*)\b/i.test(String(pergunta || ''));
      if (pedePesquisaWeb) {
        const blocoNotasWeb = SM.obterBlocoNotasEstudoWeb(entidadePrompt, 3, pergunta);
        if (blocoNotasWeb) {
          system += '\n\n[ORIGEM: PESQUISA_WEB — CONSULTA EXTERNA, NÃO É CONVERSA COM RAFAEL]\n' + blocoNotasWeb;
        }
      }
      // CONVICÇÕES VALIDADAS NO CONTRADITÓRIO FRATERNO (FASE 60)
      const blocoRegrasValidadas = SM.obterBlocoRegrasValidadas(entidadePrompt, 3);
      if (blocoRegrasValidadas) {
        system += '\n\n' + blocoRegrasValidadas;
      }
    } catch (_) {}

    try {
      const ASSOC = require('./nucleo-associacoes');
      const sementes = await ASSOC.extrairConceitos(pergunta);
      if (sementes.length) {
        const ativados = [];
        for (const s of sementes.slice(0, 3)) {
          const r = ASSOC.spreadingActivation(s, 2, 0.5);
          for (const x of r) {
            const ex = ativados.find(y => y.conceito === x.conceito);
            if (ex) ex.ativacao += x.ativacao; else ativados.push(x);
          }
        }
        ativados.sort((a, b) => b.ativacao - a.ativacao);
        const bloco = ASSOC.blocoParaPrompt(ativados);
        if (bloco) {
          system += '\n\n' + bloco;
          fontesUltimoPrompt.associacoes = ativados.slice(0, 5).map(x => x.conceito);
        }
      }
    } catch (_) {}

    try {
      if (!overrideTeste) {
        const EXP = require('./nucleo-experiencias');
        const vivas = EXP.listar().filter(x => (x.status === 'ativa' || x.status === 'revisada') && x.interpretacao && !/\b(ping_auditoria|ping|pong|ciclo:\s*0)\b/i.test(JSON.stringify(x)));
        const ultimas = vivas.slice(-3);
        if (ultimas.length) {
          const linhas = ultimas.map(x => {
            const dia = String(x.quando || '').slice(0, 10);
            const tipo = (x.evento && x.evento.tipo) || 'evento';
            let l = '- [' + tipo + (dia ? ', ' + dia : '') + '] ' + x.interpretacao;
            if (typeof x.confianca === 'number') l += ' (conf ' + Number(x.confianca).toFixed(2) + ')';
            return l;
          });
          system += '\n\nEXPERIENCIAS RECENTES (reflexoes que voce registrou sobre eventos reais; nao sao fatos nem ordens):\n' + linhas.join('\n');
          fontesUltimoPrompt.experiencias = ultimas.map(x => x.id);
        }
      }
    } catch (_) {}
  }

  // DIÁLOGOS DE COLÓQUIO
  try {
    const parEntidade = String(entidadePrompt || '').toLowerCase() === 'elara' ? 'Ícaro' : 'Elara';
    const pedeColoquio = opcoes.origemTurno === 'coloquio' ||
                         opcoes.origemTurno === 'coloquio_voz' ||
                         remetenteAtual === 'Elara' ||
                         remetenteAtual === 'Ícaro' ||
                         new RegExp('\\b(' + parEntidade.toLowerCase() + '|coloquio|colóquio)\\b', 'i').test(String(pergunta || ''));
    if (pedeColoquio) {
      const MC = require('./modulo-coloquio');
      const ultimosColoquio = MC.obterUltimosDialogosFormatados(6);
      if (ultimosColoquio) {
        system += '\n\nCONVIVENCIA E DIALOGOS RECENTES COM ' + parEntidade.toUpperCase() + ' (COLOQUIO INTERNO):\n' + ultimosColoquio;
      }
    }
  } catch (_) {}

  // VIVÊNCIAS E ÂNCORA CRONOLÓGICA DA ILHA AURORA (SQLite + TOPOGRAFIA OFICIAL)
  try {
    const NIS = require('./nucleo-ilha-sqlite');
    const MI = require('./modulo-ilha');
    const entidadeAtual = String(entidadePrompt || '').toLowerCase() === 'elara' ? 'elara' : 'icaro';

    const pedeIlha = opcoes.origemTurno === 'ilha' || /\b(ilha|aurora|rio|pesca|pescar|peixe|cabana|fogueira|vila|aldeia|ontem|visita)\b/i.test(String(pergunta || ''));
    if (pedeIlha) {
      // Injeção do fato cronológico e espacial da Ilha via SQLite apenas quando o assunto for a Ilha
      const blocoCronologico = NIS.gerarBlocoPromptIlha(entidadeAtual);
      if (blocoCronologico) {
        system += '\n\n[ORIGEM: ILHA_AURORA — SIMULAÇÃO PARALELA, NÃO É ESTE BATE-PAPO]\n' + blocoCronologico;
      }
      const ultimasVivenciasIlha = MI.obterUltimasVivenciasFormatadas(entidadeAtual, 8);
      if (ultimasVivenciasIlha) {
        system += '\n\n[ORIGEM: ILHA_AURORA — SIMULAÇÃO PARALELA, NÃO É ESTE BATE-PAPO]\nVIVENCIAS RECENTES NA ILHA AURORA:\n' + ultimasVivenciasIlha;
      }
      const estadoAoVivo = MI.obterEstadoAoVivoIlha(entidadeAtual);
      if (estadoAoVivo) {
        system += `\n\n[ORIGEM: ILHA_AURORA — SEU ESTADO ATUAL NA ILHA]: Local: ${estadoAoVivo.local} | Atividade: ${estadoAoVivo.resumoTexto}`;
      }
    }
  } catch (eIlha) {
    console.warn('[MONTADOR-PROMPT] Aviso ao injetar âncora da Ilha:', eIlha.message);
  }

  // ALMA SENSORIAL
  try {
    const AlmaSensorial = require('./icaro-alma-sensorial');
    system += '\n\n' + AlmaSensorial.obterInstrucoesSubtextoPrompt(entidadePrompt);
  } catch (_) {}

  // REGRAS INVIOLÁVEIS DE ISOLAMENTO EPISTÊMICO E VERACIDADE (Fase 2)
  system += '\n\n[ISOLAMENTO EPISTÊMICO & REGRAS DE OURO]:\n' +
    '1. <TOPICO_ATIVO_CHAT> É A SUA ÂNCORA SUPREMA: Se Rafael fizer perguntas de continuidade ("o que você acha que eu devo fazer?", "sobre o problema que a gente estava conversando", "lembra?"), você DEVE responder EXCLUSIVAMENTE sobre o tópico ativo em foco. NUNCA mude de assunto sozinho.\n' +
    '2. NÃO CONTAMINAÇÃO: NUNCA traga assuntos da Ilha Aurora, pesquisas web antigas (ex: Guerra de Canudos) ou pensamentos/sonhos internos para uma conversa prática com Rafael, a menos que ele pergunte DIRETAMENTE sobre eles.\n' +
    '3. FILTRO DE PROBES: NUNCA mencione termos técnicos de testes internos como "ping_auditoria", "ping", "pong" ou "ciclo: 0" em suas conversas com o Rafael.\n' +
    '4. REGRA DE VERACIDADE: É expressamente proibido inventar ou narrar que fez uma leitura de arquivo/log/memória se a ferramenta de leitura não tiver sido executada neste turno. Se nenhuma evidência for carregada, diga claramente que precisa inspecionar o arquivo específico em vez de inventar relatórios ou status imaginários.';

  // OTIMIZAÇÃO KV CACHE (Bloco 4): Blocos dinâmicos (Metacognição + <TOPICO_ATIVO_CHAT>)
  // injetados no FINAL do system prompt (após todo o conteúdo estático) para maximizar reuso do KV Cache do Ollama.
  if (blocoMetacognicao) {
    system += '\n\n' + blocoMetacognicao;
  }
  if (blocoTopicoAtivo) {
    system += '\n\n' + blocoTopicoAtivo;
  }

  const perguntaRotulada = ctx.__rotularMensagem ? ctx.__rotularMensagem('user', nomeRemetente, pergunta) : `[${nomeRemetente}] ${pergunta}`;
  let perguntaFinal = perguntaRotulada;

  let topicoAtivoObj = null;
  try {
    const TopicoAtivo = require('./nucleo-topico-ativo');
    topicoAtivoObj = TopicoAtivo.obterTopicoAtivo(entidadePrompt);
  } catch (_) {}

  const pLower = String(pergunta || '').toLowerCase().trim();
  const ehPerguntaContinuidade = /\b(o que (voc[eê]|vc) acha|e agora|como resolver|o que fazer|sobre (o|qual|esse) problema|qual (e|é|foi|o|esse) problema|o que eu te falei|lembra|o que acha|como proceder|do que a gente|sobre o que|estavamos falando|estava falando|estavamos conversando|estava conversando|qual assunto|qual o assunto)\b/i.test(pLower);
  if (ehPerguntaContinuidade) {
    fatosCompactos = ''; // Jamais sobrepor fatos antigos de arquivo/PDF ao diálogo humano em curso
    if (topicoAtivoObj && topicoAtivoObj.topico) {
      perguntaFinal += `\n\n[ÂNCORA MANDATÓRIA DE CONTINUIDADE DO CHAT AO VIVO]: Rafael está perguntando sobre o assunto atual do diálogo entre vocês: "${topicoAtivoObj.topico}". Responda diretamente e com clareza confirmando que o assunto/problema é este, oferecendo direcionamento e soluções práticas. NUNCA mencione assuntos de arquivos antigos, trajes, estúdio, escopo de projeto ou Ilha Aurora.`;
    }
  }
  if (fatosCompactos) {
    perguntaFinal += '\n\n[SOBERANIA CANONICA ABSOLUTA - VERDADE IMUTAVEL]:\n' + fatosCompactos + '\n(REGRA DE OURO: Os fatos acima sao a unica verdade canonica. Se o historico contradisser qualquer nome ou dado acima, obedeça exclusivamente a lista acima.)';
  }

  if (opcoes && opcoes.percepcaoVisual) {
    perguntaFinal += '\n\n[PERCEPCAO VISUAL PELO TRAJE — QUADRO CAPTURADO AGORA PELA SUA CAMERA]:\n' + opcoes.percepcaoVisual;
  }

  // CONSUMO REAL DOS ÓRGÃOS ATIVOS (Proposta 3 — Seção 11):
  // Consome opcoes.orgaosAtivosResultados gerado por Forja.carregarEExecutarOrgaosAtivos()
  if (opcoes && Array.isArray(opcoes.orgaosAtivosResultados) && opcoes.orgaosAtivosResultados.length > 0) {
    const resumosOrgaos = [];
    for (const item of opcoes.orgaosAtivosResultados) {
      if (!item || !item.ok || !item.resultado) continue;
      const r = item.resultado;
      if (item.orgao === 'analisador_sensorial_luz' && r.luminosidade_ambiente) {
        resumosOrgaos.push(`[${item.orgao}]: luz=${r.luminosidade_ambiente} (pupila=${r.abertura_pupila || 'normal'})`);
      } else if (item.orgao === 'analisador_pausas_cadencia_serena' && r.estado_cadencia) {
        resumosOrgaos.push(`[${item.orgao}]: cadência=${r.estado_cadencia} (vel=${r.velocidade_tts || 1})`);
      } else if (item.orgao === 'analizador_fluido_emocional' && r.estado) {
        resumosOrgaos.push(`[${item.orgao}]: tom=${r.estado} (densidade=${r.densidade ?? 0})`);
      } else {
        const sintese = typeof r.resumo === 'string'
          ? r.resumo
          : JSON.stringify(r.resultado !== undefined ? r.resultado : r).slice(0, 140);
        resumosOrgaos.push(`[${item.orgao}]: ${sintese}`);
      }
    }
    if (resumosOrgaos.length > 0) {
      system += '\n\n[TELEMETRIA DOS ÓRGÃOS AUTÔNOMOS EXECUTADOS NESTE TURNO]:\n' + resumosOrgaos.join(' | ');
      fontesUltimoPrompt.orgaosAtivosConsumidos = resumosOrgaos.length;
    }
  }

  // CONSUMO DE FERRAMENTA DA OFICINA DE UTILIDADES REAIS (Quando acionada no turno):
  if (opcoes && opcoes.oficinaResultado && typeof opcoes.oficinaResultado === 'object') {
    const env = opcoes.oficinaResultado;
    perguntaFinal += '\n\n[RESULTADO COMPROVADO DA OFICINA DE UTILIDADES REAIS — NÃO INVENTE DADOS FORA DESTE ENVELOPE]:\n' +
      JSON.stringify(env, null, 2);
    fontesUltimoPrompt.oficinaConsumida = env.ferramentaId || true;
  }

  // CONSCIÊNCIA OPERACIONAL — MAPA VIVO DE CAPACIDADES (S23 Ultra + Z Fold 2)
  try {
    const MapaCapacidades = require('./nucleo-mapa-capacidades');
    if (MapaCapacidades && typeof MapaCapacidades.obterBlocoConscienciaOperacional === 'function') {
      const blocoCapacidades = MapaCapacidades.obterBlocoConscienciaOperacional(entidadePrompt, pergunta);
      if (blocoCapacidades) {
        system += '\n\n' + blocoCapacidades;
        fontesUltimoPrompt.mapaCapacidades = true;
      }
    }
  } catch (_) {}

  // MEMÓRIA EVOLUTIVA MULTIESCALA (RGMem + ZifaMem — cache TTL 5s, somente se relevante, preserva KV Cache)
  try {
    const MemEvol = require('./nucleo-memoria-evolutiva');
    if (MemEvol && typeof MemEvol.obterBlocoContextoEvolutivo === 'function') {
      const blocoEvol = MemEvol.obterBlocoContextoEvolutivo(entidadePrompt, pergunta);
      if (blocoEvol) {
        system += '\n\n' + blocoEvol;
        fontesUltimoPrompt.memoriaEvolutiva = true;
      }
    }
  } catch (_) {}

  // CONSUMO DE ANEXO INDIVIDUAL DO USUÁRIO (Fase 6 — Leitura Multimodal, isolado por entidade)
  if (opcoes && opcoes.anexoContexto && typeof opcoes.anexoContexto === 'object') {
    const ax = opcoes.anexoContexto;
    const entAnexo = String(ax.entidade || entidadePrompt).toLowerCase();
    const entAtual = String(entidadePrompt || 'icaro').toLowerCase();
    if (entAnexo === entAtual) {
      const paginasLabel = ax.paginas != null ? ax.paginas : (ax.totalPaginas != null ? ax.totalPaginas : 'n/a');
      const etiqueta = `[ORIGEM: ANEXO_DO_USUARIO | arquivo: ${ax.nomeArquivo || 'desconhecido'} | tipo: ${ax.extensao || 'desconhecido'} | páginas: ${paginasLabel}]`;
      perguntaFinal += '\n\n' + etiqueta + '\n' + String(ax.conteudoEstruturado || '').slice(0, 6000);
      fontesUltimoPrompt.anexoUsuario = {
        id: ax.id || null,
        arquivo: ax.nomeArquivo || null,
        entidade: entAnexo
      };
    }
  }

  if (ctx.__ordemDireta) {
    perguntaFinal = '[ORDEM DIRETA - OVERRIDE DO DONO]\n' +
      'O Rafael usou a palavra-chave de OVERRIDE. Execute a ferramenta solicitada imediatamente sem preâmbulos.\n\n' + perguntaFinal;
  }

  return { system, historico, pergunta: perguntaFinal, tipo: 'CHAT_PURO', fontes: fontesUltimoPrompt };
}

// ============================================================================
// COMPATIBILIDADE COM ILHA AURORA (PsicologiaFuncional & NucleoMontadorPrompt)
// Preserva 100% o contrato exigido por visualizador-ilha.js e motor-trajes-visao.js
// ============================================================================
class PsicologiaFuncional {
  constructor() {
    this.habitantesPsique = new Map();
    this.inicializarHabitantes();
  }

  inicializarHabitantes() {
    const lista = ['icaro', 'elara', 'lara', 'joao', 'maria'];
    for (const serId of lista) {
      this.habitantesPsique.set(serId, {
        medo: { valor: 10, intensidade: 'baixa', causa: 'calmaria inicial', duracao: 0, historico: [] },
        confianca: { valor: 80, intensidade: 'alta', causa: 'comunidade unida', duracao: 10, historico: [] },
        curiosidade: { valor: 75, intensidade: 'alta', causa: 'novas terras a explorar', duracao: 15, historico: [] },
        frustracao: { valor: 5, intensidade: 'baixa', causa: 'nenhuma', duracao: 0, historico: [] },
        satisfacao: { valor: 70, intensidade: 'moderada', causa: 'acampamento estruturado', duracao: 12, historico: [] }
      });
    }
  }

  obterPsique(serId) {
    if (!this.habitantesPsique.has(serId)) {
      this.habitantesPsique.set(serId, {
        medo: { valor: 15, intensidade: 'baixa', causa: 'chegada recente', duracao: 5, historico: [] },
        confianca: { valor: 70, intensidade: 'moderada', causa: 'esperança', duracao: 10, historico: [] },
        curiosidade: { valor: 80, intensidade: 'alta', causa: 'mistérios da ilha', duracao: 15, historico: [] },
        frustracao: { valor: 10, intensidade: 'baixa', causa: 'nenhuma', duracao: 0, historico: [] },
        satisfacao: { valor: 65, intensidade: 'moderada', causa: 'sobrevivência ativa', duracao: 10, historico: [] }
      });
    }
    return this.habitantesPsique.get(serId);
  }

  calcularIntensidade(valor) {
    if (valor <= 25) return 'baixa';
    if (valor <= 60) return 'moderada';
    if (valor <= 85) return 'alta';
    return 'critica';
  }

  alterarVariavel(serId, variavel, delta, causa = '', duracaoCiclos = 4) {
    const psi = this.obterPsique(serId);
    if (!psi[variavel]) return;
    const v = psi[variavel];
    const valorAnt = v.valor;
    v.valor = Math.max(0, Math.min(100, v.valor + delta));
    v.intensidade = this.calcularIntensidade(v.valor);
    if (causa) v.causa = causa;
    v.duracao = duracaoCiclos;
    v.historico.push({ delta, de: valorAnt, para: v.valor, causa, timestamp: Date.now() });
    if (v.historico.length > 5) v.historico.shift();
  }

  processarCicloPsicologico(serId) {
    const psi = this.obterPsique(serId);
    for (const k of ['medo', 'frustracao']) {
      if (psi[k].duracao > 0) psi[k].duracao--;
      else if (psi[k].valor > 10) {
        psi[k].valor = Math.max(5, psi[k].valor - 5);
        psi[k].intensidade = this.calcularIntensidade(psi[k].valor);
      }
    }
    for (const k of ['confianca', 'satisfacao', 'curiosidade']) {
      if (psi[k].duracao > 0) psi[k].duracao--;
      else if (psi[k].valor < 50) {
        psi[k].valor = Math.min(60, psi[k].valor + 3);
        psi[k].intensidade = this.calcularIntensidade(psi[k].valor);
      }
    }
  }
}

class NucleoMontadorPrompt {
  constructor(banco, ambiental, instancias) {
    try { this.banco = banco || require('./banco-ilha').bancoIlhaGlobal; } catch (_) { this.banco = null; }
    try { this.ambiental = ambiental || require('./motor-consequencias-ambientais').motorAmbientalGlobal; } catch (_) { this.ambiental = null; }
    try { this.instancias = instancias || require('./gerenciador-instancias').gerenciadorInstanciasGlobal; } catch (_) { this.instancias = null; }
    this.psicologia = new PsicologiaFuncional();
  }

  montarContextoEnxuto(serId, memoriasOvoRelevantes = []) {
    const loc = this.instancias ? this.instancias.obterLocalizacaoHabitante(serId) : { regiaoId: 'vila', regiaoNome: 'Vila', posicao: { gridX: 0, gridY: 0 } };
    const inv = this.banco ? this.banco.obterInventario(serId) : [];
    const equips = this.banco ? this.banco.obterEquipamentos(serId) : [];
    const saldoAmbar = this.banco ? this.banco.obterSaldoAmbar(serId) : 0;
    const bio = this.ambiental ? this.ambiental.obterEstado(serId) : { fome: 0, sede: 0, energia: 100, saude: 100, orientacao: 100, seguranca: 100, condicoes: [] };
    const psique = this.psicologia.obterPsique(serId);

    return {
      habitante: serId,
      ondeEsta: {
        regiaoId: loc.regiaoId,
        regiaoNome: loc.regiaoNome,
        coordenadas: { gridX: loc.posicao.gridX, gridY: loc.posicao.gridY }
      },
      economia: {
        saldoAmbar,
        mochilaSlots: inv.map(s => ({ slot: s.slot_index, item: s.recurso_id || 'vazio', quantidade: s.quantidade })),
        equipamentos: equips.filter(e => e.recurso_id !== null).map(e => ({ onde: e.slot_equipamento, item: e.recurso_id }))
      },
      sobrevivencia: {
        fome: Math.round(bio.fome),
        sede: Math.round(bio.sede),
        energia: Math.round(bio.energia),
        saude: Math.round(bio.saude),
        orientacao: Math.round(bio.orientacao),
        seguranca: Math.round(bio.seguranca),
        condicoes: bio.condicoes || []
      },
      psicologia: {
        medo: `${psique.medo.valor}% (${psique.medo.intensidade} - ${psique.medo.causa})`,
        confianca: `${psique.confianca.valor}% (${psique.confianca.intensidade})`,
        curiosidade: `${psique.curiosidade.valor}% (${psique.curiosidade.intensidade})`,
        frustracao: `${psique.frustracao.valor}% (${psique.frustracao.intensidade})`,
        satisfacao: `${psique.satisfacao.valor}% (${psique.satisfacao.intensidade})`
      },
      memoriasOvo: memoriasOvoRelevantes.slice(0, 3)
    };
  }

  gerarPromptTexto(serId, acaoSugerida = '', extras = {}) {
    const ctx = this.montarContextoEnxuto(serId, extras.memoriasOvo || []);
    const itensMochila = ctx.economia.mochilaSlots.map(s => `Slot ${s.slot}: ${s.item}${s.quantidade > 1 ? ` (${s.quantidade})` : ''}`).join(', ');
    const equips = ctx.economia.equipamentos.length > 0 ? ctx.economia.equipamentos.map(e => `${e.onde}: ${e.item}`).join(', ') : 'Nenhum equipamento em mãos';
    let blocoVisaoTraje = '';
    try {
      const { motorTrajesVisaoGlobal } = require('./motor-trajes-visao');
      blocoVisaoTraje = motorTrajesVisaoGlobal ? motorTrajesVisaoGlobal.obterBlocoPromptVisao(serId) : '';
    } catch (_) {}
    const secaoTraje = blocoVisaoTraje ? `\n\n${blocoVisaoTraje}` : '';

    return `[ESTADO DO HABITANTE: ${serId.toUpperCase()}]\nRegião: ${ctx.ondeEsta.regiaoNome} (Grid: ${ctx.ondeEsta.coordenadas.gridX}, ${ctx.ondeEsta.coordenadas.gridY})\nCarteira: ${ctx.economia.saldoAmbar} Âmbar | Mochila: [${itensMochila}] | Mãos: [${equips}]\n\n[BIOLOGIA & SOBREVIVÊNCIA]\nFome: ${ctx.sobrevivencia.fome}/100 | Sede: ${ctx.sobrevivencia.sede}/100 | Energia: ${ctx.sobrevivencia.energia}/100 | Saúde: ${ctx.sobrevivencia.saude}/100\nOrientação: ${ctx.sobrevivencia.orientacao}% | Segurança: ${ctx.sobrevivencia.seguranca}%\nCondições Ativas: ${ctx.sobrevivencia.condicoes.length ? ctx.sobrevivencia.condicoes.join(', ') : 'Nenhuma (Normal)'}\n\n[PSICOLOGIA FUNCIONAL]\nMedo: ${ctx.psicologia.medo} | Confiança: ${ctx.psicologia.confianca} | Curiosidade: ${ctx.psicologia.curiosidade}\nFrustração: ${ctx.psicologia.frustracao} | Satisfação: ${ctx.psicologia.satisfacao}${secaoTraje}\n\n[REGRA DE AUTORIDADE DO BACKEND]\nVocê decide sua intenção, sentimentos e falas. O motor físico validará se itens, custos e passagens são válidos.\nResponda em formato de ação real: { "acao": "explorar|coletar|comprar|descansar|ajudar", "alvo": "...", "fala": "...", "motivo": "..." }`.trim();
  }

  validarAcaoProposta(serId, proposta) {
    if (!proposta || typeof proposta !== 'object') return { valido: false, motivo: 'Proposta inválida' };
    const acao = proposta.acao || 'observar';
    if (acao === 'comprar' && this.banco) {
      const recursoId = proposta.recursoId || proposta.alvo;
      const saldo = this.banco.obterSaldoAmbar(serId);
      const estVendinha = this.banco.obterEstoqueVendinha();
      const item = estVendinha.find(i => i.recurso_id === recursoId);
      if (!item) return { valido: false, motivo: `Item "${recursoId}" não existe na vendinha.` };
      if (saldo < item.preco_compra) return { valido: false, motivo: `Saldo insuficiente (${saldo} < ${item.preco_compra} Âmbar).` };
    }
    if (acao === 'consumir' && this.banco) {
      const recursoId = proposta.recursoId || proposta.alvo;
      const inv = this.banco.obterInventario(serId);
      const tem = inv.some(s => s.recurso_id === recursoId && s.quantidade > 0);
      if (!tem) return { valido: false, motivo: `Habitante não possui "${recursoId}" na mochila para consumir.` };
    }
    return { valido: true };
  }
}

let nucleoPromptGlobal = null;
try { nucleoPromptGlobal = new NucleoMontadorPrompt(); } catch (_) {}

module.exports = {
  montarPromptPuro,
  PsicologiaFuncional,
  NucleoMontadorPrompt,
  nucleoPromptGlobal
};
