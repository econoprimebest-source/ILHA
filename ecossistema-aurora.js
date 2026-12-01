'use strict';

/**
 * ecossistema-aurora.js
 * 
 * MOTOR ECOLÓGICO DETERMINÍSTICO E CONTABILIDADE UNIVERSAL DE RECURSOS (FASE 2)
 * Projeto Ícaro & Elara / Ilha Aurora
 * 
 * PRINCÍPIOS FUNDAMENTAIS:
 * 1. A natureza é a fonte suprema da verdade. Nenhum LLM pode inventar estoques nem burlar regras físicas.
 * 2. Recursos são rigorosamente finitos e rastreáveis por região.
 * 3. Toda alteração gera um evento auditável com origem, ciclo e quantidade.
 * 4. Proteção Anti-Alucinação: Ações impossíveis são bloqueadas antes da execução.
 * 5. Habitantes recebem pistas sensoriais observáveis e aprendem por experiência empírica.
 */

const fs = require('fs');
const path = require('path');
const calculadora = require('./calculadora-temporal-aurora');
const http = require('http');

const ARQ_ECOSSISTEMA = path.join(__dirname, 'ecossistema-aurora.json');
const ARQ_ECOSSISTEMA_TMP = path.join(__dirname, 'ecossistema-aurora.tmp');

// Estágios Biológicos Oficiais das Árvores (0 a 6 - Fase 2.1)
const ESTAGIOS_ARVORE = {
  0: { nivel: 0, id: 'toco_cortado', nome: 'Toco / Cepa Cortada', madeira: 0, ciclosParaEvoluir: null, cortada: true },
  1: { nivel: 1, id: 'muda', nome: 'Muda Pequena', madeira: 0, ciclosParaEvoluir: 18 },
  2: { nivel: 2, id: 'jovem', nome: 'Árvore Jovem', madeira: 0, ciclosParaEvoluir: 24 },
  3: { nivel: 3, id: 'crescendo', nome: 'Em Crescimento', madeira: 1, ciclosParaEvoluir: 30 },
  4: { nivel: 4, id: 'adulta', nome: 'Árvore Adulta', madeira: 2, ciclosParaEvoluir: 36 },
  5: { nivel: 5, id: 'madura', nome: 'Árvore Madura', madeira: 4, ciclosParaEvoluir: 42 },
  6: { nivel: 6, id: 'ancian', nome: 'Árvore Anciã / Centenária', madeira: 8, ciclosParaEvoluir: null }
};

/**
 * Recalcula o percentual de cobertura vegetal da floresta baseado na biomassa das árvores vivas.
 * @param {object} floresta 
 */
function recalcularCoberturaVegetal(floresta) {
  if (!floresta || !Array.isArray(floresta.arvores)) return 75;
  const vivas = floresta.arvores.filter(a => a.estagio > 0 && a.status !== 'cortada');
  // Cada árvore viva contribui com peso proporcional ao seu estágio (1 a 6)
  const somaBiomassa = vivas.reduce((acc, a) => acc + (a.estagio || 1), 0);
  // Capacidade referencial: 10 árvores adultas (peso 5) = 50 pontos = 100% de cobertura
  const percentual = Math.min(100, Math.max(15, Math.round((somaBiomassa / 45) * 100)));
  floresta.coberturaVegetalPercentual = percentual;
  return percentual;
}

// Parâmetros Agrícolas Específicos por Cultura
const PARAMETROS_AGRICULTURA = {
  milho: {
    especie: 'milho',
    nome: 'Milho Amarelo',
    mesesPlantio: [1, 2, 11, 12],
    umidadeMinimaSolo: 0.45,
    temperaturaIdeal: { min: 18, max: 32 },
    ciclosGerminacao: 6,
    ciclosMaturacao: 24,
    producaoMaximaPorCanteiro: 6,
    aguaNecessariaPorCiclo: 0.2
  },
  feijao: {
    especie: 'feijao',
    nome: 'Feijão-Verde',
    mesesPlantio: [2, 3, 4],
    umidadeMinimaSolo: 0.40,
    temperaturaIdeal: { min: 16, max: 28 },
    ciclosGerminacao: 4,
    ciclosMaturacao: 18,
    producaoMaximaPorCanteiro: 8,
    aguaNecessariaPorCiclo: 0.15
  },
  mandioca: {
    especie: 'mandioca',
    nome: 'Mandioca Mansa',
    mesesPlantio: [1, 2, 3, 4, 5],
    umidadeMinimaSolo: 0.25, // resistente a solo mais seco
    temperaturaIdeal: { min: 20, max: 35 },
    ciclosGerminacao: 8,
    ciclosMaturacao: 36,
    producaoMaximaPorCanteiro: 10,
    aguaNecessariaPorCiclo: 0.1
  }
};

/**
 * Cria o estado ecológico padrão inicial de Aurora caso ecossistema-aurora.json não exista.
 */
function criarEstadoEcologicoInicial() {
  return {
    versao: '2.0.0',
    ultimaAtualizacaoCiclo: 0,
    historicoEventos: [],
    // 1. Recursos Globais e Regionais
    recursos: {
      agua: {
        nascente: { id: 'agua_nascente', regiao: 'rio', nivelAtual: 900, capacidadeMax: 1000, qualidade: 0.95, recargaPorCiclo: 2.5, unidade: 'litros' },
        lago: { id: 'agua_lago', regiao: 'cachoeira', nivelAtual: 750, capacidadeMax: 800, qualidade: 0.88, recargaPorCiclo: 1.8, unidade: 'litros' },
        poco: { id: 'agua_poco', regiao: 'acampamento', nivelAtual: 120, capacidadeMax: 200, qualidade: 0.75, recargaPorCiclo: 0.5, unidade: 'litros' }
      },
      pedra: {
        caverna: { id: 'pedra_caverna', regiao: 'caverna', quantidade: 450, capacidadeMax: 500, regeneracaoCiclo: 0.05, unidade: 'blocos' },
        pedreira_costeira: { id: 'pedra_costeira', regiao: 'praia_e_pier_sul', quantidade: 180, capacidadeMax: 200, regeneracaoCiclo: 0.02, unidade: 'blocos' }
      }
    },
    // 2. Floresta e Madeira (Árvores Individuais)
    floresta: {
      arvores: [
        { id: 'arv_floresta_01', regiao: 'floresta', especie: 'ipe_nobre', estagio: 6, saude: 100, madeiraDisponivel: 8, ciclosNoEstagio: 50 },
        { id: 'arv_floresta_02', regiao: 'floresta', especie: 'pinheiro', estagio: 5, saude: 95, madeiraDisponivel: 4, ciclosNoEstagio: 10 },
        { id: 'arv_floresta_03', regiao: 'floresta', especie: 'pinheiro', estagio: 4, saude: 90, madeiraDisponivel: 2, ciclosNoEstagio: 15 },
        { id: 'arv_floresta_04', regiao: 'floresta', especie: 'coqueiro', estagio: 6, saude: 100, madeiraDisponivel: 8, ciclosNoEstagio: 60 },
        { id: 'arv_floresta_05', regiao: 'floresta', especie: 'ipe_nobre', estagio: 3, saude: 85, madeiraDisponivel: 1, ciclosNoEstagio: 5 },
        { id: 'arv_floresta_06', regiao: 'floresta', especie: 'pinheiro', estagio: 2, saude: 80, madeiraDisponivel: 0, ciclosNoEstagio: 2 },
        { id: 'arv_bosque_01', regiao: 'bosque', especie: 'coqueiro', estagio: 5, saude: 95, madeiraDisponivel: 4, ciclosNoEstagio: 20 }
      ],
      coberturaVegetalPercentual: 88
    },
    // 3. Pomares e Frutíferas (Frutas Finitas)
    pomares: {
      frutiferas: [
        { id: 'frut_manga_01', regiao: 'bosque', especie: 'manga', estagio: 'frutificando', saude: 100, capacidadeSafra: 15, frutosRestantes: 12, frutosPerdidos: 0, mesesProducao: [1, 2, 11, 12] },
        { id: 'frut_banana_01', regiao: 'bosque', especie: 'banana', estagio: 'frutificando', saude: 95, capacidadeSafra: 20, frutosRestantes: 16, frutosPerdidos: 0, mesesProducao: [1, 2, 3, 4] },
        { id: 'frut_caju_01', regiao: 'bosque', especie: 'caju', estagio: 'dormencia', saude: 90, capacidadeSafra: 12, frutosRestantes: 0, frutosPerdidos: 0, mesesProducao: [4, 5, 6] },
        { id: 'frut_abacate_01', regiao: 'bosque', especie: 'abacate', estagio: 'dormencia', saude: 85, capacidadeSafra: 10, frutosRestantes: 0, frutosPerdidos: 0, mesesProducao: [5, 6, 7] },
        { id: 'frut_coco_01', regiao: 'praia_e_pier_sul', especie: 'coco', estagio: 'frutificando', saude: 100, capacidadeSafra: 18, frutosRestantes: 14, frutosPerdidos: 0, mesesProducao: [1, 2, 3, 4, 10, 11, 12] }
      ]
    },
    // 4. Rios, Lagos e Fauna Aquática (Peixes por Espécie e Região)
    faunaAquatica: {
      especies: [
        { id: 'peixe_rio_tilapia', regiao: 'rio', especie: 'tilapia_do_rio', populacaoAtual: 110, capacidadeSuporte: 160, limiteSustentavel: 35, taxaReproducao: 0.04, mesesReproducao: [1, 2, 3, 11, 12] },
        { id: 'peixe_cachoeira_traira', regiao: 'cachoeira', especie: 'traira_da_queda', populacaoAtual: 45, capacidadeSuporte: 70, limiteSustentavel: 15, taxaReproducao: 0.03, mesesReproducao: [2, 3, 4] },
        { id: 'peixe_mar_tainha', regiao: 'mar', especie: 'tainha_dos_recifes', populacaoAtual: 320, capacidadeSuporte: 500, limiteSustentavel: 80, taxaReproducao: 0.05, mesesReproducao: [1, 2, 3, 4, 10, 11, 12] }
      ]
    },
    // 5. Agricultura e Canteiros
    agricultura: {
      canteiros: [
        { id: 'canteiro_01', regiao: 'fazenda', cultura: 'milho', estagio: 'crescimento', saude: 90, aguaAcumulada: 1.5, cicloPlantio: 2680, ciclosRestantes: 12, producaoEstimada: 6, plantadoPor: 'maria' },
        { id: 'canteiro_02', regiao: 'fazenda', cultura: null, estagio: 'vazio', saude: 100, aguaAcumulada: 0, cicloPlantio: null, ciclosRestantes: 0, producaoEstimada: 0, plantadoPor: null },
        { id: 'canteiro_03', regiao: 'casa_leste_horta', cultura: 'feijao', estagio: 'germinando', saude: 95, aguaAcumulada: 1.0, cicloPlantio: 2695, ciclosRestantes: 15, producaoEstimada: 8, plantadoPor: 'maria' }
      ]
    },
    // 6. Curral e Animais Domésticos
    curral: {
      animais: [
        { id: 'cabra_01', nome: 'Mocinha (Cabra)', especie: 'cabra', saude: 95, alimentada: true, ciclosSemComer: 0, leiteDisponivel: 2 },
        { id: 'galinha_01', nome: 'Pintadinha', especie: 'galinha', saude: 90, alimentada: true, ciclosSemComer: 0, ovosDisponiveis: 3 },
        { id: 'galinha_02', nome: 'Carijó', especie: 'galinha', saude: 90, alimentada: true, ciclosSemComer: 0, ovosDisponiveis: 2 }
      ],
      racaoEstoque: 12
    },
    // 7. Fauna Selvagem e Biodiversidade
    faunaSelvagem: [
      { id: 'pantera', nome: 'Pantera das Sombras', regiao: 'caverna', populacao: 1, agressividade: 70, status: 'viva' },
      { id: 'tubarao', nome: 'Tubarão dos Recifes', regiao: 'mar', populacao: 1, agressividade: 60, status: 'vivo' },
      { id: 'aves_bosque', nome: 'Aves Marinhas & Pássaros', regiao: 'bosque', populacao: 80, limiteSustentavel: 20 },
      { id: 'roedores_floresta', nome: 'Capivaras e Roedores da Mata', regiao: 'floresta', populacao: 45, limiteSustentavel: 15 }
    ]
  };
}

/**
 * Carrega o ecossistema com recuperação segura caso o arquivo esteja corrompido ou ausente.
 * @returns {object} Estado ecológico
 */
function carregarEcossistema() {
  try {
    if (fs.existsSync(ARQ_ECOSSISTEMA)) {
      const conteudo = fs.readFileSync(ARQ_ECOSSISTEMA, 'utf8');
      const obj = JSON.parse(conteudo);
      if (obj && obj.recursos && obj.floresta) return obj;
    }
  } catch (err) {
    console.error('[ECOSSISTEMA] Erro ao ler ecossistema-aurora.json, restaurando backup ou padrão:', err.message);
  }

  const inicial = criarEstadoEcologicoInicial();
  salvarEcossistema(inicial);
  return inicial;
}

/**
 * Salva o ecossistema de forma atômica (grava em .tmp e renomeia).
 * @param {object} estadoEcologico
 */
function salvarEcossistema(estadoEcologico) {
  try {
    const texto = JSON.stringify(estadoEcologico, null, 2);
    fs.writeFileSync(ARQ_ECOSSISTEMA_TMP, texto, 'utf8');
    fs.renameSync(ARQ_ECOSSISTEMA_TMP, ARQ_ECOSSISTEMA);
  } catch (err) {
    console.error('[ECOSSISTEMA] Erro crítico na persistência atômica:', err.message);
  }
}

/**
 * Registra um evento ecológico no histórico auditável (teto de 100 eventos).
 */
function registrarEventoAuditavel(eco, evento) {
  eco.historicoEventos = Array.isArray(eco.historicoEventos) ? eco.historicoEventos : [];
  eco.historicoEventos.push({
    timestamp: new Date().toISOString(),
    ...evento
  });
  if (eco.historicoEventos.length > 100) {
    eco.historicoEventos.splice(0, eco.historicoEventos.length - 100);
  }
}

/**
 * PORTÃO MANDATÓRIO ANTI-ALUCINAÇÃO
 * 
 * Valida se uma ação proposta por um habitante é fisicamente autorizada pelo mundo natural.
 * Se autorizada, debita/credita o recurso real. Se inválida, bloqueia com motivo factual.
 * 
 * @param {object} eco Estado ecológico
 * @param {string} serId Identificador do habitante ('joao', 'maria', 'icaro', 'elara')
 * @param {string} acao Tipo de ação ('cortar_arvore', 'colher_frutas', 'pescar', 'plantar', 'colher_horta', 'coletar_pedra', 'coletar_agua')
 * @param {string} regiao Região em que o habitante se encontra
 * @param {object} [parametros] Parâmetros extras da ação (ex: espécie, canteiroId)
 * @param {number} [cicloAtual] Ciclo atual de execução
 * @returns {object} { autorizado: boolean, motivo: string, recursoAlterado: object|null, percepcaoSensorial: string }
 */
function validarAcaoEcologica(eco, serId, acao, regiao, parametros = {}, cicloAtual = 0) {
  const reg = String(regiao || '').toLowerCase();
  const tempo = calculadora.converterCicloParaTempoAurora(cicloAtual);

  // 1. CORTAR ÁRVORE (Fase 2.1: A árvore cortada vira toco inerte; histórico preservado; NÃO vira muda)
  if (acao === 'cortar_arvore' || acao === 'coletar_madeira') {
    // Procura árvore viva na região no estágio >= 4 e com madeiraDisponivel > 0
    const arvoreApta = eco.floresta.arvores.find(a => 
      (a.regiao === reg || (reg === 'floresta' && a.regiao === 'floresta')) && 
      a.estagio >= 4 && 
      a.status !== 'cortada' &&
      a.madeiraDisponivel > 0
    );

    if (!arvoreApta) {
      return {
        autorizado: false,
        motivo: `Ação bloqueada: Não há árvores aptas para corte na região ${reg}. As árvores existentes são mudas ou jovens que ainda não formaram cerne aproveitável.`,
        recursoAlterado: null,
        percepcaoSensorial: 'Você observa as copas ao redor: os troncos disponíveis são finos demais ou já foram colhidos recentemente.'
      };
    }

    // Autorizado: colhe a madeira e converte a árvore em toco/cepa cortada permanente
    const madeiraObtida = arvoreApta.madeiraDisponivel;
    arvoreApta.madeiraDisponivel = 0;
    arvoreApta.estagio = 0; // Toco / Cepa cortada
    arvoreApta.status = 'cortada';
    arvoreApta.cicloCorte = cicloAtual;
    arvoreApta.cortadaPor = serId;
    arvoreApta.ciclosNoEstagio = 0;
    arvoreApta.saude = 0;

    // Recalcula a cobertura vegetal real da floresta após a perda do tronco
    recalcularCoberturaVegetal(eco.floresta);

    registrarEventoAuditavel(eco, {
      tipo: 'CORTE_ARVORE',
      serId,
      arvoreId: arvoreApta.id,
      regiao: arvoreApta.regiao,
      madeiraObtida,
      ciclo: cicloAtual
    });

    return {
      autorizado: true,
      motivo: `Árvore ${arvoreApta.id} (${arvoreApta.especie}) cortada com sucesso, gerando ${madeiraObtida} unidades de madeira sólida. O toco permanece no solo da floresta.`,
      recursoAlterado: { tipo: 'madeira', quantidade: madeiraObtida, arvoreId: arvoreApta.id },
      percepcaoSensorial: `O tronco cedeu com um estalo limpo e você recolheu ${madeiraObtida} toras pesadas de madeira.`
    };
  }

  // 1b. PLANTAR ÁRVORE / MUDA (Fase 2.1: Gera um novo indivíduo com ID único e histórico novo)
  if (acao === 'plantar_arvore' || acao === 'plantar_muda') {
    const regioesFlorestais = ['floresta', 'bosque', 'clareira', 'acampamento'];
    if (!regioesFlorestais.includes(reg)) {
      return {
        autorizado: false,
        motivo: `Ação bloqueada: Solo na região ${reg} inadequado para silvicultura. Plante em áreas de floresta ou bosque.`,
        recursoAlterado: null,
        percepcaoSensorial: 'O terreno aqui é pedregoso ou arenoso demais para fixar raízes profundas.'
      };
    }

    const especie = parametros.especie || 'ipe_nobre';
    const novoId = `arv_${reg}_${cicloAtual}_${eco.floresta.arvores.length + 1}`;
    const novaMuda = {
      id: novoId,
      regiao: reg === 'acampamento' ? 'bosque' : reg,
      especie,
      estagio: 1, // Muda Pequena
      status: 'viva',
      saude: 100,
      madeiraDisponivel: 0,
      ciclosNoEstagio: 0,
      plantadoPor: serId,
      cicloPlantio: cicloAtual,
      origem: 'plantio_manual'
    };

    eco.floresta.arvores.push(novaMuda);
    recalcularCoberturaVegetal(eco.floresta);

    registrarEventoAuditavel(eco, {
      tipo: 'PLANTIO_ARVORE',
      serId,
      arvoreId: novoId,
      regiao: novaMuda.regiao,
      especie,
      ciclo: cicloAtual
    });

    return {
      autorizado: true,
      motivo: `Nova muda de ${especie} (${novoId}) plantada com sucesso na região ${novaMuda.regiao}.`,
      recursoAlterado: { tipo: 'muda_plantada', arvoreId: novoId, especie },
      percepcaoSensorial: `Você abriu uma cova no solo macio, acomodou a muda jovem de ${especie} e firmou a terra em volta com cuidado.`
    };
  }

  // 2. COLHER FRUTAS
  if (acao === 'colher_frutas' || acao === 'colher_bosque') {
    // Procura frutífera com frutos restantes > 0
    const frutiferaApta = eco.pomares.frutiferas.find(f => 
      (f.regiao === reg || (reg === 'bosque' && f.regiao === 'bosque') || (reg === 'praia_e_pier_sul' && f.regiao === 'praia_e_pier_sul')) && 
      f.frutosRestantes > 0
    );

    if (!frutiferaApta) {
      return {
        autorizado: false,
        motivo: `Ação bloqueada: Os frutos do pomar estão esgotados nesta temporada em ${reg}. É necessário aguardar a próxima safra ou estação de frutificação.`,
        recursoAlterado: null,
        percepcaoSensorial: 'Você caminha entre as copas do pomar: os galhos mostram folhas verdes e flores em botão, mas não há frutos maduros prontos para colheita.'
      };
    }

    // Autorizado: colhe 1 ou 2 frutos
    const qtdColhida = Math.min(2, frutiferaApta.frutosRestantes);
    frutiferaApta.frutosRestantes -= qtdColhida;

    registrarEventoAuditavel(eco, {
      tipo: 'COLHEITA_FRUTAS',
      serId,
      frutiferaId: frutiferaApta.id,
      especie: frutiferaApta.especie,
      qtdColhida,
      ciclo: cicloAtual
    });

    return {
      autorizado: true,
      motivo: `Colheita realizada com sucesso: ${qtdColhida} frutos de ${frutiferaApta.especie} retirados da árvore ${frutiferaApta.id} (restam ${frutiferaApta.frutosRestantes} frutos).`,
      recursoAlterado: { tipo: 'alimento', especie: frutiferaApta.especie, quantidade: qtdColhida },
      percepcaoSensorial: `Você estica o braço até os galhos mais baixos e colhe ${qtdColhida} frutos frescos de ${frutiferaApta.especie}.`
    };
  }

  // 3. PESCAR
  if (acao === 'pescar' || acao === 'pesca_rio' || acao === 'pesca_mar') {
    // Procura espécie de peixe na região aquática
    const faunaRegiao = eco.faunaAquatica.especies.find(p => 
      p.regiao === reg || 
      (reg === 'rio' && p.regiao === 'rio') ||
      (reg === 'cachoeira' && p.regiao === 'cachoeira') ||
      ((reg === 'mar' || reg === 'barco') && p.regiao === 'mar')
    );

    if (!faunaRegiao) {
      return {
        autorizado: false,
        motivo: `Ação bloqueada: Não há corpo d'água navegável ou cardumes catalogados nesta região (${reg}).`,
        recursoAlterado: null,
        percepcaoSensorial: 'A água aqui é rasa e turbulenta demais; você não avista nenhum sinal de peixes.'
      };
    }

    if (faunaRegiao.populacaoAtual <= faunaRegiao.limiteSustentavel) {
      return {
        autorizado: false,
        motivo: `Ação bloqueada: Cardume de ${faunaRegiao.especie} em ${faunaRegiao.regiao} está no limite crítico de sobrevivência (${faunaRegiao.populacaoAtual} peixes). Pesca impedida para prevenir colapso da espécie.`,
        recursoAlterado: null,
        percepcaoSensorial: 'As águas correm limpas, mas nenhum peixe morde a isca. O cardume está escasso e arisco, recolhido nas pedras profundas.'
      };
    }

    // Autorizado: pesca 1 unidade
    faunaRegiao.populacaoAtual -= 1;

    registrarEventoAuditavel(eco, {
      tipo: 'PESCA_SUCESSO',
      serId,
      especie: faunaRegiao.especie,
      regiao: faunaRegiao.regiao,
      populacaoRestante: faunaRegiao.populacaoAtual,
      ciclo: cicloAtual
    });

    return {
      autorizado: true,
      motivo: `Pesca bem-sucedida: 1 exemplar de ${faunaRegiao.especie} capturado em ${faunaRegiao.regiao} (população restante: ${faunaRegiao.populacaoAtual}).`,
      recursoAlterado: { tipo: 'alimento', subTipo: 'peixe', especie: faunaRegiao.especie, quantidade: 1 },
      percepcaoSensorial: `A linha tensiona na água e você puxa um belo peixe de ${faunaRegiao.especie}, fresco e prateado.`
    };
  }

  // 4. PLANTAR NA HORTA / FAZENDA
  if (acao === 'plantar' || acao === 'plantar_cultura' || acao === 'plantar_horta') {
    const especie = (parametros.cultura || parametros.especie || 'milho').toLowerCase();
    const configAgri = PARAMETROS_AGRICULTURA[especie];

    if (!configAgri) {
      return {
        autorizado: false,
        motivo: `Ação bloqueada: A cultura "${especie}" não possui protocolo biológico reconhecido pelo solo da Ilha.`,
        recursoAlterado: null,
        percepcaoSensorial: 'Você examina as sementes: são desconhecidas e não há garantia de brotação neste solo.'
      };
    }

    // Valida janela biológica de plantio (meses permitidos de Aurora)
    if (!configAgri.mesesPlantio.includes(tempo.mes)) {
      return {
        autorizado: false,
        motivo: `Ação bloqueada: Plantio de ${configAgri.nome} fora da janela biológica (Mês atual de Aurora: ${tempo.mes} - ${tempo.mesNome}). Época propícia: Meses ${configAgri.mesesPlantio.join(', ')}.`,
        recursoAlterado: null,
        percepcaoSensorial: `O clima do Mês ${tempo.mes} (${tempo.mesNome}) não favorece ${configAgri.nome}; o solo frio ou seco demais mataria a semente antes de germinar.`
      };
    }

    // Procura canteiro vazio
    const canteiroVazio = eco.agricultura.canteiros.find(c => c.estagio === 'vazio');
    if (!canteiroVazio) {
      return {
        autorizado: false,
        motivo: 'Ação bloqueada: Todos os canteiros da horta/fazenda estão ocupados. Colha ou limpe um canteiro existente primeiro.',
        recursoAlterado: null,
        percepcaoSensorial: 'Todos os canteiros estão preenchidos com plantas em crescimento.'
      };
    }

    // Autorizado: planta no canteiro
    canteiroVazio.cultura = configAgri.especie;
    canteiroVazio.estagio = 'germinando';
    canteiroVazio.saude = 100;
    canteiroVazio.cicloPlantio = cicloAtual;
    canteiroVazio.ciclosRestantes = configAgri.ciclosMaturacao;
    canteiroVazio.producaoEstimada = configAgri.producaoMaximaPorCanteiro;
    canteiroVazio.plantadoPor = serId;

    registrarEventoAuditavel(eco, {
      tipo: 'PLANTIO_SUCESSO',
      serId,
      canteiroId: canteiroVazio.id,
      cultura: configAgri.especie,
      ciclo: cicloAtual
    });

    return {
      autorizado: true,
      motivo: `Plantio de ${configAgri.nome} realizado no ${canteiroVazio.id} com sucesso. Maturação estimada em ${configAgri.ciclosMaturacao} ciclos.`,
      recursoAlterado: { tipo: 'agricultura', canteiroId: canteiroVazio.id, cultura: configAgri.especie },
      percepcaoSensorial: `Você revolve a terra úmida, deposita as sementes de ${configAgri.nome} e cobre com uma camada suave de adubo.`
    };
  }

  // 5. COLHER NA HORTA / FAZENDA
  if (acao === 'colher_horta' || acao === 'colher_fazenda') {
    const canteiroMaduro = eco.agricultura.canteiros.find(c => c.estagio === 'maduro' && c.producaoEstimada > 0);
    if (!canteiroMaduro) {
      return {
        autorizado: false,
        motivo: 'Ação bloqueada: Não há canteiros com culturas maduras prontas para colheita neste momento.',
        recursoAlterado: null,
        percepcaoSensorial: 'Você inspeciona os canteiros: os brotos ainda estão verdes e as raízes ainda não encorparam o suficiente.'
      };
    }

    const qtdColhida = canteiroMaduro.producaoEstimada;
    const culturaNome = canteiroMaduro.cultura;

    // Reseta o canteiro para vazio
    canteiroMaduro.estagio = 'vazio';
    canteiroMaduro.cultura = null;
    canteiroMaduro.producaoEstimada = 0;
    canteiroMaduro.ciclosRestantes = 0;

    registrarEventoAuditavel(eco, {
      tipo: 'COLHEITA_HORTA',
      serId,
      canteiroId: canteiroMaduro.id,
      cultura: culturaNome,
      qtdColhida,
      ciclo: cicloAtual
    });

    return {
      autorizado: true,
      motivo: `Colheita no ${canteiroMaduro.id} finalizada: ${qtdColhida} unidades de ${culturaNome} colhidas com sucesso.`,
      recursoAlterado: { tipo: 'alimento', cultura: culturaNome, quantidade: qtdColhida },
      percepcaoSensorial: `Você colheu uma cesta farta com ${qtdColhida} unidades maduras de ${culturaNome}.`
    };
  }

  // 6. COLETAR PEDRA
  if (acao === 'coletar_pedra' || acao === 'minerar') {
    const fontePedra = eco.recursos.pedra.caverna;
    if (!fontePedra || fontePedra.quantidade <= 10) {
      return {
        autorizado: false,
        motivo: 'Ação bloqueada: Os veios superficiais de pedra nesta rocha estão esgotados temporariamente.',
        recursoAlterado: null,
        percepcaoSensorial: 'A rocha está lisa e firme; não há blocos soltos ou veios quebráveis sem ferramentas pesadas.'
      };
    }

    fontePedra.quantidade -= 2;
    registrarEventoAuditavel(eco, {
      tipo: 'COLETA_PEDRA',
      serId,
      quantidade: 2,
      ciclo: cicloAtual
    });

    return {
      autorizado: true,
      motivo: '2 blocos de pedra extraídos da caverna com sucesso.',
      recursoAlterado: { tipo: 'pedra', quantidade: 2 },
      percepcaoSensorial: 'Com um golpe firme da picareta, você desprendeu 2 blocos sólidos de pedra cinzenta.'
    };
  }

  // 7. COLETAR ÁGUA
  if (acao === 'coletar_agua' || acao === 'beber_rio' || acao === 'beber') {
    const nascente = eco.recursos.agua.nascente;
    if (!nascente || nascente.nivelAtual < 5) {
      return {
        autorizado: false,
        motivo: 'Ação bloqueada: A nascente está com vazão crítica insuficiente para coleta segura.',
        recursoAlterado: null,
        percepcaoSensorial: 'A água da nascente corre como um fio frágil sobre as pedras, quase sem poça para encher o cantil.'
      };
    }

    const qtd = acao === 'beber' ? 1 : 2;
    nascente.nivelAtual = Math.max(0, nascente.nivelAtual - qtd);

    registrarEventoAuditavel(eco, {
      tipo: 'COLETA_AGUA',
      serId,
      quantidade: qtd,
      ciclo: cicloAtual
    });

    return {
      autorizado: true,
      motivo: `${qtd} litros de água límpida coletados da nascente.`,
      recursoAlterado: { tipo: 'agua', quantidade: qtd },
      percepcaoSensorial: 'A água fresca e pura da nascente sacia sua sede com alívio imediato.'
    };
  }

  // Ação neutra ou não ambiental
  return {
    autorizado: true,
    motivo: `Ação ${acao} não restrita pelo motor ecológico.`,
    recursoAlterado: null,
    percepcaoSensorial: ''
  };
}

/**
 * Chama o worker QRNG local e retorna evento quântico para o ciclo.
 * Fallback: calmaria silenciosa se worker estiver fora (modo offline).
 * @returns {Object} evento com tipo, descricao e fonte
 */
function gerarEventoQuantico() {
  return new Promise((resolve) => {
    const req = http.get('http://localhost:8815/evento', { timeout: 2000 }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({
            tipo: parsed.evento.tipo,
            descricao: parsed.evento.descricao,
            fonte: 'quantum',
            valor_quantico: parsed.valor_quantico
          });
        } catch (e) {
          console.error('[QUANTUM] parse error:', e.message);
          resolve({ tipo: 'calmaria', descricao: 'Tudo permanece tranquilo', fonte: 'fallback' });
        }
      });
    });
    req.on('error', () => {
      resolve({ tipo: 'calmaria', descricao: 'Tudo permanece tranquilo', fonte: 'fallback-offline' });
    });
    req.on('timeout', () => {
      req.destroy();
      resolve({ tipo: 'calmaria', descricao: 'Tudo permanece tranquilo', fonte: 'fallback-timeout' });
    });
  });
}

/**
 * Atualização biológica e ecológica do mundo (executada a cada ciclo confirmado).
 * Regenera fontes de água, faz árvores e plantações crescerem e repõe fauna sustentável.
 * 
 * @param {object} eco Estado ecológico
 * @param {number} cicloAtual Ciclo do mundo
 * @returns {Promise<void>}
 */
async function atualizarCicloEcologico(eco, cicloAtual = 0) {
  // EVENTO QUÂNTICO DO CICLO
  const eventoQuantico = await gerarEventoQuantico();
  if (eventoQuantico && eventoQuantico.tipo !== 'calmaria') {
    registrarEventoAuditavel(eco, {
      tipo: eventoQuantico.tipo,
      descricao: eventoQuantico.descricao,
      fonte: eventoQuantico.fonte
    });
  }

  eco.ultimaAtualizacaoCiclo = cicloAtual;
  const tempo = calculadora.converterCicloParaTempoAurora(cicloAtual);

  // 1. Regeneração de Fontes de Água
  for (const f of Object.values(eco.recursos.agua)) {
    const recarga = f.recargaPorCiclo * (tempo.estacaoInterna === 'chuvas' ? 1.5 : (tempo.estacaoInterna === 'seca' ? 0.6 : 1.0));
    f.nivelAtual = Math.min(f.capacidadeMax, Math.round((f.nivelAtual + recarga) * 10) / 10);
  }

  // 2. Crescimento e Regeneração das Árvores (Fase 2.1: tocos cortados não evoluem; mudas novas surgem por dispersão)
  for (const arv of eco.floresta.arvores) {
    // Tocos cortados (estagio 0) permanecem inertes no solo
    if (arv.status === 'cortada' || arv.estagio === 0) continue;

    arv.ciclosNoEstagio = (arv.ciclosNoEstagio || 0) + 1;
    const estagioInfo = ESTAGIOS_ARVORE[arv.estagio];

    if (estagioInfo && estagioInfo.ciclosParaEvoluir && arv.ciclosNoEstagio >= estagioInfo.ciclosParaEvoluir) {
      arv.estagio = Math.min(6, arv.estagio + 1);
      arv.ciclosNoEstagio = 0;
      arv.madeiraDisponivel = ESTAGIOS_ARVORE[arv.estagio].madeira;
      arv.saude = Math.min(100, arv.saude + 10);
    }
  }

  // 2b. Dispersão Natural de Sementes nas Chuvas (Regeneração Biológica da Floresta)
  // Se houver árvores maduras (>= 5) soltando sementes na estação das chuvas
  if (tempo.estacaoInterna === 'chuvas' && cicloAtual % 60 === 0) {
    const arvoresMaduras = eco.floresta.arvores.filter(a => a.estagio >= 5 && a.status !== 'cortada');
    const totalVivas = eco.floresta.arvores.filter(a => a.estagio > 0 && a.status !== 'cortada').length;
    // Se a floresta tiver árvores maduras e houver clareira (menos de 15 árvores vivas)
    if (arvoresMaduras.length > 0 && totalVivas < 15) {
      const matriz = arvoresMaduras[Math.floor(Math.random() * arvoresMaduras.length)];
      const novaId = `arv_nativa_${cicloAtual}_${eco.floresta.arvores.length + 1}`;
      eco.floresta.arvores.push({
        id: novaId,
        regiao: matriz.regiao || 'floresta',
        especie: matriz.especie,
        estagio: 1, // Muda Pequena
        status: 'viva',
        saude: 100,
        madeiraDisponivel: 0,
        ciclosNoEstagio: 0,
        origem: 'dispersao_natural',
        arvoreMatriz: matriz.id,
        cicloOrigem: cicloAtual
      });
    }
  }

  // Recalcula a cobertura vegetal real baseada na biomassa viva
  recalcularCoberturaVegetal(eco.floresta);

  // 3. Pomares: Frutificação e Apodrecimento Natural
  for (const frut of eco.pomares.frutiferas) {
    const emEpoca = frut.mesesProducao.includes(tempo.mes);
    if (emEpoca) {
      frut.estagio = 'frutificando';
      // Produz frutos gradualmente se houver espaço na safra
      if (frut.frutosRestantes < frut.capacidadeSafra && cicloAtual % 6 === 0) {
        frut.frutosRestantes = Math.min(frut.capacidadeSafra, frut.frutosRestantes + 1);
      }
    } else {
      frut.estagio = 'dormencia';
      // Frutos não colhidos apodrecem fora de época
      if (frut.frutosRestantes > 0 && cicloAtual % 3 === 0) {
        frut.frutosRestantes = Math.max(0, frut.frutosRestantes - 1);
        frut.frutosPerdidos = (frut.frutosPerdidos || 0) + 1;
      }
    }
  }

  // 4. Fauna Aquática: Reprodução Sustentável
  for (const peixe of eco.faunaAquatica.especies) {
    const emReproducao = peixe.mesesReproducao.includes(tempo.mes);
    if (emReproducao && peixe.populacaoAtual < peixe.capacidadeSuporte && cicloAtual % 6 === 0) {
      const novos = Math.max(1, Math.floor(peixe.populacaoAtual * peixe.taxaReproducao));
      peixe.populacaoAtual = Math.min(peixe.capacidadeSuporte, peixe.populacaoAtual + novos);
    }
  }

  // 5. Canteiros da Agricultura: Germinação e Maturação
  for (const cant of eco.agricultura.canteiros) {
    if (cant.estagio === 'germinando' || cant.estagio === 'crescimento') {
      cant.ciclosRestantes = Math.max(0, cant.ciclosRestantes - 1);
      if (cant.ciclosRestantes <= 0) {
        cant.estagio = 'maduro';
      } else if (cant.estagio === 'germinando' && cant.ciclosRestantes < 12) {
        cant.estagio = 'crescimento';
      }
    }
  }

  // 6. Curral: Produção de Ovos e Leite
  if (eco.curral && Array.isArray(eco.curral.animais)) {
    for (const animal of eco.curral.animais) {
      if (animal.especie === 'cabra' && cicloAtual % 12 === 0) {
        animal.leiteDisponivel = Math.min(4, (animal.leiteDisponivel || 0) + 1);
      } else if (animal.especie === 'galinha' && cicloAtual % 6 === 0) {
        animal.ovosDisponiveis = Math.min(6, (animal.ovosDisponiveis || 0) + 1);
      }
    }
  }
}

/**
 * Registra a descoberta individual de um habitante na sua memória pessoal.
 * Respeita a privacidade mnemônica: a descoberta NÃO é copiada para outras entidades.
 * 
 * @param {string} serId ('joao', 'maria', 'icaro', 'elara')
 * @param {object} dadosDescoberta
 */
function registrarDescobertaIndividual(serId, dadosDescoberta) {
  const entidade = String(serId || '').toLowerCase();
  const dirMemoria = path.join(__dirname, 'memorias', entidade === 'elara' ? 'lara' : entidade);

  if (!fs.existsSync(dirMemoria)) {
    try { fs.mkdirSync(dirMemoria, { recursive: true }); } catch (_) {}
  }

  const arqDiario = path.join(dirMemoria, 'diario.jsonl');
  const entrada = {
    tipo: 'descoberta_ecologica_individual',
    entidade,
    descoberta: dadosDescoberta.descoberta || '',
    evidencia: dadosDescoberta.evidencia || '',
    regiao: dadosDescoberta.regiao || 'vila',
    ciclo: dadosDescoberta.ciclo || 0,
    dataTerrestre: dadosDescoberta.dataTerrestre || new Date().toISOString().split('T')[0],
    confianca: dadosDescoberta.confianca || 0.3,
    validadoEmpiricamente: true,
    compartilhadoComVila: false,
    timestamp: new Date().toISOString()
  };

  try {
    fs.appendFileSync(arqDiario, JSON.stringify(entrada) + '\n', 'utf8');
    console.log(`[DESCOBERTA:${entidade.toUpperCase()}] Registrada observação empírica: "${entrada.descoberta}" (Confiança: ${entrada.confianca})`);
  } catch (err) {
    console.error(`[DESCOBERTA:${entidade}] Erro ao gravar descoberta:`, err.message);
  }

  return entrada;
}

module.exports = {
  ESTAGIOS_ARVORE,
  PARAMETROS_AGRICULTURA,
  criarEstadoEcologicoInicial,
  carregarEcossistema,
  salvarEcossistema,
  validarAcaoEcologica,
  atualizarCicloEcologico,
  registrarDescobertaIndividual
};
