'use strict';

/**
 * calculadora-temporal-aurora.js
 * 
 * MOTOR DE TEMPO DUPLO E CALCULADORA TEMPORAL OFICIAL DE AURORA (FASE 2)
 * Projeto Ícaro & Elara / Ilha Aurora
 * 
 * ESCALA MATEMÁTICA OFICIAL:
 * - 1 ciclo = 20 segundos reais de tempo de execução contínua.
 * - 6 ciclos = 1 dia de Aurora (120 segundos terrestres = 2 minutos).
 * - 180 ciclos = 30 dias = 1 mês de Aurora (3.600 segundos terrestres = 1 hora).
 * - 2.160 ciclos = 12 meses = 1 ano de Aurora = 360 dias (43.200 segundos terrestres = 12 horas).
 * - 4.320 ciclos = 2 anos de Aurora = 720 dias (86.400 segundos terrestres = 24 horas).
 * 
 * O calendário de Aurora é estritamente de 12 meses com 30 dias cada (360 dias/ano).
 * O tempo de Aurora avança UNICAMENTE quando seus ciclos são efetivamente executados.
 */

const CONSTANTES = {
  SEGUNDOS_POR_CICLO: 20,
  CICLOS_POR_DIA: 6,
  DIAS_POR_MES: 30,
  CICLOS_POR_MES: 180,       // 6 * 30
  MESES_POR_ANO: 12,
  DIAS_POR_ANO: 360,         // 30 * 12
  CICLOS_POR_ANO: 2160,      // 180 * 12
  CICLOS_DOIS_ANOS: 4320,    // 2160 * 2
  DIAS_POR_ESTACAO: 90,      // 3 meses por estação = 90 dias
  CICLOS_POR_ESTACAO: 540    // 90 * 6
};

// Época de Origem Canônica de Aurora (Timestamp de referência UTC-3: America/Bahia)
const EPOCA_INICIAL_AURORA = {
  dataTerrestre: '2026-10-01',
  timestamp: '2026-10-01T00:00:00-03:00',
  descricao: 'Marco zero da fundação da Ilha Aurora (Ciclo Absoluto 0 = Ano 1, Mês 1, Dia 1, Ciclo 0)'
};

// 4 Estações do Ano de Aurora (90 dias / 540 ciclos cada)
const ESTACOES = [
  { id: 'chuvas', nome: 'Estação das Chuvas', meses: [1, 2, 3], descricao: 'Águas fartas, rio cheio, solo fértil' },
  { id: 'transicao_umida', nome: 'Transição Úmida', meses: [4, 5, 6], descricao: 'Clima ameno, maturação e início da colheita' },
  { id: 'seca', nome: 'Estação Seca', meses: [7, 8, 9], descricao: 'Sol forte, estiagem, entressafra e necessidade de poupar água' },
  { id: 'transicao_seca', nome: 'Transição Seca (Florada)', meses: [10, 11, 12], descricao: 'Florescimento, brotos e retorno das brisas' }
];

// 6 Períodos do Dia de Aurora (4 horas simuladas por ciclo)
const PERIODOS_DO_DIA = [
  { cicloNoDia: 0, horaAurora: '05:00', periodo: 'alvorada', nome: 'Alvorada (Despertar)' },
  { cicloNoDia: 1, horaAurora: '08:00', periodo: 'manha', nome: 'Manhã (Luz Plena)' },
  { cicloNoDia: 2, horaAurora: '14:00', periodo: 'tarde', nome: 'Tarde (Calor & Sol a Pino)' },
  { cicloNoDia: 3, horaAurora: '19:00', periodo: 'entardecer', nome: 'Entardecer (Retorno ao Abrigo)' },
  { cicloNoDia: 4, horaAurora: '22:00', periodo: 'noite', nome: 'Noite (Fogueira & Serenidade)' },
  { cicloNoDia: 5, horaAurora: '01:00', periodo: 'madrugada', nome: 'Madrugada Profunda (Repouso)' }
];

// Nomes dos 12 Meses de Aurora (30 dias cada)
const MESES_AURORA = [
  { mes: 1, nome: 'Primeira Chuva', estacao: 'chuvas' },
  { mes: 2, nome: 'Águas Claras', estacao: 'chuvas' },
  { mes: 3, nome: 'Várzea Verde', estacao: 'chuvas' },
  { mes: 4, nome: 'Fruto Maduro', estacao: 'transicao_umida' },
  { mes: 5, nome: 'Brisa Mansa', estacao: 'transicao_umida' },
  { mes: 6, nome: 'Colheita Dourada', estacao: 'transicao_umida' },
  { mes: 7, nome: 'Sol Alto', estacao: 'seca' },
  { mes: 8, nome: 'Rio Baixo', estacao: 'seca' },
  { mes: 9, nome: 'Tronco Seco', estacao: 'seca' },
  { mes: 10, nome: 'Primeiro Broto', estacao: 'transicao_seca' },
  { mes: 11, nome: 'Florada da Mata', estacao: 'transicao_seca' },
  { mes: 12, nome: 'Véspera das Águas', estacao: 'transicao_seca' }
];

/**
 * Converte um ciclo absoluto em sua representação completa no calendário de Aurora.
 * @param {number} cicloAbsoluto Contador inteiro >= 0
 * @returns {object} Detalhamento temporal de Aurora
 */
function converterCicloParaTempoAurora(cicloAbsoluto) {
  const c = Math.max(0, Math.floor(Number(cicloAbsoluto) || 0));

  const ano = Math.floor(c / CONSTANTES.CICLOS_POR_ANO) + 1;
  const cicloNoAno = c % CONSTANTES.CICLOS_POR_ANO;

  const mes = Math.floor(cicloNoAno / CONSTANTES.CICLOS_POR_MES) + 1;
  const cicloNoMes = cicloNoAno % CONSTANTES.CICLOS_POR_MES;

  const dia = Math.floor(cicloNoMes / CONSTANTES.CICLOS_POR_DIA) + 1;
  const cicloNoDia = cicloNoMes % CONSTANTES.CICLOS_POR_DIA;

  const diaAbsoluto = Math.floor(c / CONSTANTES.CICLOS_POR_DIA) + 1;
  const diaDoAno = Math.floor(cicloNoAno / CONSTANTES.CICLOS_POR_DIA) + 1;

  // Estação Interna (4 estações de 90 dias / 540 ciclos cada)
  const estacaoIdx = Math.min(3, Math.floor(cicloNoAno / CONSTANTES.CICLOS_POR_ESTACAO));
  const estacaoInfo = ESTACOES[estacaoIdx];
  const cicloNaEstacao = cicloNoAno % CONSTANTES.CICLOS_POR_ESTACAO;
  const diaDaEstacao = Math.floor(cicloNaEstacao / CONSTANTES.CICLOS_POR_DIA) + 1;

  // Período do Dia e Hora de Aurora
  const periodoInfo = PERIODOS_DO_DIA[cicloNoDia] || PERIODOS_DO_DIA[0];
  const mesInfo = MESES_AURORA[mes - 1] || MESES_AURORA[0];

  return {
    cicloAbsoluto: c,
    ano,
    mes,
    mesNome: mesInfo.nome,
    dia,
    diaDoAno,
    diaAbsoluto,
    cicloNoDia,
    horaAurora: periodoInfo.horaAurora,
    periodo: periodoInfo.periodo,
    periodoNome: periodoInfo.nome,
    estacaoInterna: estacaoInfo.id,
    estacaoNome: estacaoInfo.nome,
    diaDaEstacao,
    formatado: `Ano ${ano}, Mês ${mes} (${mesInfo.nome}), Dia ${dia} - ${periodoInfo.horaAurora} (${periodoInfo.nome})`
  };
}

/**
 * Converte data de Aurora de volta para o ciclo absoluto correspondente.
 * @param {number} ano (>= 1)
 * @param {number} mes (1 a 12)
 * @param {number} dia (1 a 30)
 * @param {number} cicloNoDia (0 a 5)
 * @returns {number} Ciclo absoluto correspondente
 */
function converterTempoAuroraParaCiclo(ano, mes, dia, cicloNoDia = 0) {
  const a = Math.max(1, Math.floor(Number(ano) || 1));
  const m = Math.max(1, Math.min(12, Math.floor(Number(mes) || 1)));
  const d = Math.max(1, Math.min(30, Math.floor(Number(dia) || 1)));
  const c = Math.max(0, Math.min(5, Math.floor(Number(cicloNoDia) || 0)));

  const ciclosAnosAnteriores = (a - 1) * CONSTANTES.CICLOS_POR_ANO;
  const ciclosMesesAnteriores = (m - 1) * CONSTANTES.CICLOS_POR_MES;
  const ciclosDiasAnteriores = (d - 1) * CONSTANTES.CICLOS_POR_DIA;

  return ciclosAnosAnteriores + ciclosMesesAnteriores + ciclosDiasAnteriores + c;
}

/**
 * Calcula a equivalência exata entre ciclos executados e tempo terrestre/Aurora.
 * @param {number} ciclos Quantidade de ciclos executados
 * @returns {object} Métricas de tempo terrestre e simulado
 */
function calcularEquivalenciaTerrestre(ciclos) {
  const c = Math.max(0, Number(ciclos) || 0);
  const segundosReais = c * CONSTANTES.SEGUNDOS_POR_CICLO;
  const minutosReais = segundosReais / 60;
  const horasReais = segundosReais / 3600;
  const diasTerrestres = horasReais / 24;

  const diasAurora = c / CONSTANTES.CICLOS_POR_DIA;
  const mesesAurora = c / CONSTANTES.CICLOS_POR_MES;
  const anosAurora = c / CONSTANTES.CICLOS_POR_ANO;

  return {
    ciclos: c,
    terrestre: {
      segundos: segundosReais,
      minutos: Math.round(minutosReais * 100) / 100,
      horas: Math.round(horasReais * 100) / 100,
      dias: Math.round(diasTerrestres * 100) / 100
    },
    aurora: {
      dias: Math.round(diasAurora * 10) / 10,
      meses: Math.round(mesesAurora * 100) / 100,
      anos: Math.round(anosAurora * 1000) / 1000
    },
    resumo: `${c} ciclos = ${horasReais.toFixed(2)}h reais terrestres -> ${diasAurora.toFixed(1)} dias (${mesesAurora.toFixed(2)} meses / ${anosAurora.toFixed(2)} anos) de Aurora`
  };
}

/**
 * Auxiliar para formatar data e timestamp estritamente no fuso oficial UTC-3 (Horário de Brasília/Bahia).
 * @param {Date|string|number} dInput 
 * @returns {{ data: string, timestamp: string, msUtc3: number }}
 */
function formatarDataUtc3(dInput) {
  const d = dInput instanceof Date ? dInput : new Date(dInput || Date.now());
  const utcMs = d.getTime();
  // Offset UTC-3 = -3 * 3600 * 1000 ms
  const brMs = utcMs - (3 * 3600000);
  const brDate = new Date(brMs);
  const ano = brDate.getUTCFullYear();
  const mes = String(brDate.getUTCMonth() + 1).padStart(2, '0');
  const dia = String(brDate.getUTCDate()).padStart(2, '0');
  const hora = String(brDate.getUTCHours()).padStart(2, '0');
  const min = String(brDate.getUTCMinutes()).padStart(2, '0');
  const seg = String(brDate.getUTCSeconds()).padStart(2, '0');
  return {
    data: `${ano}-${mes}-${dia}`,
    timestamp: `${ano}-${mes}-${dia}T${hora}:${min}:${seg}-03:00`,
    msUtc3: brMs
  };
}

/**
 * Produz a marcação temporal dupla padrão para novos registros de vivências e diários.
 * @param {number} cicloAbsoluto Ciclo do mundo
 * @param {Date|string|number} [dataReal] Data/hora terrestre (padrão: agora)
 * @param {string} [origem] Origem do registro
 * @returns {object} Objeto com marcação temporal dupla
 */
function gerarMarcacaoTemporal(cicloAbsoluto, dataReal = new Date(), origem = 'ciclo_confirmado') {
  const fUtc3 = formatarDataUtc3(dataReal);
  const tempoAurora = converterCicloParaTempoAurora(cicloAbsoluto);

  return {
    dataTerrestre: fUtc3.data,
    timestampReal: fUtc3.timestamp,
    cicloAbsoluto: tempoAurora.cicloAbsoluto,
    tempoAurora: {
      cicloAbsoluto: tempoAurora.cicloAbsoluto,
      ano: tempoAurora.ano,
      mes: tempoAurora.mes,
      dia: tempoAurora.dia,
      cicloNoDia: tempoAurora.cicloNoDia,
      horaAurora: tempoAurora.horaAurora,
      periodo: tempoAurora.periodo,
      estacaoInterna: tempoAurora.estacaoInterna,
      diaDaEstacao: tempoAurora.diaDaEstacao
    },
    origemDoRegistro: origem
  };
}

/**
 * Consulta o histórico temporal de vivências para responder com honestidade matemática
 * perguntas de Rafael sobre "ontem", datas específicas ou intervalos de tempo.
 * 
 * Regra de Ouro:
 * 1. Não inventar certezas a partir da ausência de dados.
 * 2. Distinguir com clareza matemática:
 *    - Ciclos executados no intervalo (contagem única de ciclos rodados no período).
 *    - Ciclo absoluto de início e de fim (faixa do contador global da Ilha).
 *    - Tempo acumulado de Aurora vivido naquele intervalo.
 *    - Ignorar probes com ciclo 0 ou registros corrompidos.
 * 
 * @param {object} params
 * @param {Array<object>} params.registros Lista de registros históricos (JSONL parseado)
 * @param {string} [params.dataAlvo] Data terrestre no formato 'YYYY-MM-DD'
 * @param {number} [params.intervaloHoras] Janela de horas terrestres a considerar
 * @param {boolean} [params.ehOntem] Se a consulta é especificamente sobre o dia de ontem
 * @param {Date} [params.agora] Instante de referência atual
 * @param {boolean} [params.statusPausadoComprovado] Se o sistema possui comprovação de pausa
 * @returns {object} Resposta estruturada com dados e texto honesto
 */
function consultarHistoricoTemporal({
  registros = [],
  dataAlvo = null,
  intervaloHoras = null,
  ehOntem = false,
  agora = new Date(),
  statusPausadoComprovado = false
}) {
  const lista = Array.isArray(registros) ? registros : [];
  const agoraUtc3 = formatarDataUtc3(agora);

  // Determina a data alvo caso 'ehOntem' seja verdadeiro
  let dataFiltro = dataAlvo;
  if (ehOntem) {
    const ontemData = new Date(agora.getTime() - 24 * 3600 * 1000);
    dataFiltro = formatarDataUtc3(ontemData).data;
  }

  // Filtragem estrita dos registros
  let registrosFiltrados = lista;

  if (Number.isFinite(intervaloHoras) && intervaloHoras > 0) {
    const limiteMs = agora.getTime() - (intervaloHoras * 3600 * 1000);
    registrosFiltrados = lista.filter(r => {
      if (!r) return false;
      const t = r.timestampReal || r.timestamp;
      if (!t) return false;
      const ms = new Date(t).getTime();
      return Number.isFinite(ms) && ms >= limiteMs && ms <= agora.getTime();
    });
  } else if (dataFiltro) {
    registrosFiltrados = lista.filter(r => {
      if (!r) return false;
      if (r.dataTerrestre === dataFiltro) return true;
      const t = r.timestampReal || r.timestamp;
      if (t) {
        // Checagem pelo fuso UTC-3 do registro
        const f = formatarDataUtc3(t);
        if (f.data === dataFiltro) return true;
        if (String(t).startsWith(dataFiltro)) return true;
      }
      return false;
    });
  }

  // Extrai apenas ciclos válidos (> 0), eliminando duplicatas do mesmo ciclo rodado por múltiplos habitantes
  const ciclosValidos = registrosFiltrados
    .map(r => Number(r.cicloAbsoluto ?? r.ciclo ?? -1))
    .filter(c => Number.isFinite(c) && c > 0);

  const ciclosUnicosArray = Array.from(new Set(ciclosValidos)).sort((a, b) => a - b);

  // Caso 1: Temos ciclos confirmados registrados para o período
  if (ciclosUnicosArray.length > 0) {
    const totalCiclosExecutados = ciclosUnicosArray.length;
    const minCiclo = ciclosUnicosArray[0];
    const maxCiclo = ciclosUnicosArray[ciclosUnicosArray.length - 1];
    
    const equiv = calcularEquivalenciaTerrestre(totalCiclosExecutados);
    const primeiro = converterCicloParaTempoAurora(minCiclo);
    const ultimo = converterCicloParaTempoAurora(maxCiclo);

    // Amostra de acontecimentos reais
    const acontecimentosReais = registrosFiltrados
      .map(r => {
        const ser = r.nome || r.serId || r.ser || 'habitante';
        const acao = r.acao || (r.decisao && r.decisao.acao) || '';
        const local = r.local || (r.decisao && r.decisao.local) || '';
        const fala = r.fala || (r.decisao && r.decisao.fala) || '';
        return { ciclo: r.cicloAbsoluto || r.ciclo, ser, acao, local, fala };
      })
      .filter(a => a.acao || a.fala)
      .slice(0, 10);

    const descPeriodo = dataFiltro || (intervaloHoras ? `últimas ${intervaloHoras} horas` : 'período consultado');

    return {
      status: 'CICLOS_CONFIRMADOS',
      dataConsultada: descPeriodo,
      ciclosExecutados: totalCiclosExecutados,
      faixaCiclos: { inicio: minCiclo, fim: maxCiclo },
      cicloAbsolutoInicio: minCiclo,
      cicloAbsolutoFim: maxCiclo,
      equivalencia: equiv,
      tempoAuroraInicio: primeiro.formatado,
      tempoAuroraFim: ultimo.formatado,
      tempoAuroraAcumulado: {
        dias: equiv.aurora.dias,
        meses: equiv.aurora.meses,
        anos: equiv.aurora.anos
      },
      acontecimentos: acontecimentosReais,
      respostaHonesta: `Em ${descPeriodo}, foram confirmados e executados ${totalCiclosExecutados} ciclos na Ilha Aurora (do ciclo ${minCiclo} ao ${maxCiclo}, alcançando o ${ultimo.formatado}). O tempo acumulado vivido equivale a ${equiv.aurora.dias} dias de Aurora (${equiv.terrestre.horas}h de execução contínua).`
    };
  }

  // Caso 2: Comprovação explícita de que a Ilha esteve em pausa
  if (statusPausadoComprovado) {
    const descPeriodo = dataFiltro || (intervaloHoras ? `últimas ${intervaloHoras} horas` : 'período consultado');
    return {
      status: 'ILHA_PAUSADA_COMPROVADA',
      dataConsultada: descPeriodo,
      ciclosExecutados: 0,
      faixaCiclos: null,
      cicloAbsolutoInicio: null,
      cicloAbsolutoFim: null,
      equivalencia: calcularEquivalenciaTerrestre(0),
      acontecimentos: [],
      respostaHonesta: `A Ilha Aurora permaneceu oficialmente pausada/desligada em ${descPeriodo}. Nenhum ciclo de simulação foi executado e nenhum habitante viveu experiências ou esteve na Ilha naquele período.`
    };
  }

  // Caso 3: Ausência de registros sem comprovação definitiva de pausa
  const descPeriodo = dataFiltro || (intervaloHoras ? `últimas ${intervaloHoras} horas` : 'período consultado');
  return {
    status: 'DADOS_INSUFICIENTES',
    dataConsultada: descPeriodo,
    ciclosExecutados: 0,
    faixaCiclos: null,
    cicloAbsolutoInicio: null,
    cicloAbsolutoFim: null,
    equivalencia: calcularEquivalenciaTerrestre(0),
    acontecimentos: [],
    respostaHonesta: `Não foram encontrados registros para ${descPeriodo}. Não é possível confirmar se a Ilha estava ativa ou desligada; os dados históricos são insuficientes para atestar com certeza o estado daquele intervalo.`
  };
}

module.exports = {
  CONSTANTES,
  EPOCA_INICIAL_AURORA,
  ESTACOES,
  PERIODOS_DO_DIA,
  MESES_AURORA,
  converterCicloParaTempoAurora,
  converterTempoAuroraParaCiclo,
  calcularEquivalenciaTerrestre,
  gerarMarcacaoTemporal,
  consultarHistoricoTemporal,
  formatarDataUtc3
};
