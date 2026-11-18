'use strict';
const assert = require('assert');
const calc = require('./calculadora-temporal-aurora');

console.log('🧪 INICIANDO TESTES DETERMINÍSTICOS DA CALCULADORA TEMPORAL DUPLA...');

// 1. Testes de Escala Básica
{
  console.log('1. Testando equivalências de escala...');
  // 6 ciclos = 1 dia
  const t6 = calc.converterCicloParaTempoAurora(6);
  assert.strictEqual(t6.dia, 2, 'Ciclo 6 deve ser Dia 2');
  assert.strictEqual(t6.cicloNoDia, 0, 'Ciclo 6 deve ser o ciclo 0 do Dia 2');

  // 180 ciclos = 1 mês (Mês 2, Dia 1, Ciclo 0)
  const t180 = calc.converterCicloParaTempoAurora(180);
  assert.strictEqual(t180.ano, 1, 'Ciclo 180 é Ano 1');
  assert.strictEqual(t180.mes, 2, 'Ciclo 180 deve iniciar Mês 2');
  assert.strictEqual(t180.dia, 1, 'Ciclo 180 deve ser Dia 1 do Mês 2');
  assert.strictEqual(t180.cicloNoDia, 0);

  // 2.160 ciclos = 1 ano completo (Ano 2, Mês 1, Dia 1, Ciclo 0)
  const t2160 = calc.converterCicloParaTempoAurora(2160);
  assert.strictEqual(t2160.ano, 2, 'Ciclo 2160 deve iniciar Ano 2');
  assert.strictEqual(t2160.mes, 1, 'Ciclo 2160 deve ser Mês 1 do Ano 2');
  assert.strictEqual(t2160.dia, 1, 'Ciclo 2160 deve ser Dia 1');
  assert.strictEqual(t2160.cicloNoDia, 0);

  // 4.320 ciclos = 2 anos completos (Ano 3, Mês 1, Dia 1, Ciclo 0)
  const t4320 = calc.converterCicloParaTempoAurora(4320);
  assert.strictEqual(t4320.ano, 3, 'Ciclo 4320 deve iniciar Ano 3');
  assert.strictEqual(t4320.mes, 1);
  assert.strictEqual(t4320.dia, 1);

  // Equivalência terrestre de 24 horas contínuas (4.320 ciclos)
  const eq24h = calc.calcularEquivalenciaTerrestre(4320);
  assert.strictEqual(eq24h.terrestre.segundos, 86400, '4.320 ciclos devem ser exatamente 86.400 segundos');
  assert.strictEqual(eq24h.terrestre.horas, 24, '4.320 ciclos devem ser exatamente 24 horas terrestres');
  assert.strictEqual(eq24h.aurora.dias, 720, '4.320 ciclos devem ser exatamente 720 dias de Aurora');
  assert.strictEqual(eq24h.aurora.meses, 24, '4.320 ciclos devem ser exatamente 24 meses de Aurora');
  assert.strictEqual(eq24h.aurora.anos, 2, '4.320 ciclos devem ser exatamente 2 anos de Aurora');
  console.log('  -> Escala comprovada: 24h terrestres = 4.320 ciclos = 2 anos de Aurora (720 dias).');
}

// 2. Testes de Virada de Mês e Ano
{
  console.log('2. Testando viradas de mês e ano...');
  // Fim do Mês 1: Ciclo 179 (Dia 30, Ciclo 5 no dia)
  const fimMes1 = calc.converterCicloParaTempoAurora(179);
  assert.strictEqual(fimMes1.mes, 1, 'Ciclo 179 ainda é Mês 1');
  assert.strictEqual(fimMes1.dia, 30, 'Ciclo 179 é o último dia do mês (30)');
  assert.strictEqual(fimMes1.cicloNoDia, 5, 'Ciclo 179 é o último ciclo do dia (5)');

  // Início do Mês 2: Ciclo 180
  const inicioMes2 = calc.converterCicloParaTempoAurora(180);
  assert.strictEqual(inicioMes2.mes, 2, 'Ciclo 180 é Mês 2');
  assert.strictEqual(inicioMes2.dia, 1, 'Ciclo 180 é Dia 1');
  assert.strictEqual(inicioMes2.cicloNoDia, 0);

  // Fim do Ano 1: Ciclo 2159 (Mês 12, Dia 30, Ciclo 5)
  const fimAno1 = calc.converterCicloParaTempoAurora(2159);
  assert.strictEqual(fimAno1.ano, 1, 'Ciclo 2159 ainda é Ano 1');
  assert.strictEqual(fimAno1.mes, 12, 'Ciclo 2159 é Mês 12');
  assert.strictEqual(fimAno1.dia, 30, 'Ciclo 2159 é Dia 30');
  assert.strictEqual(fimAno1.cicloNoDia, 5);

  // Início do Ano 2: Ciclo 2160
  const inicioAno2 = calc.converterCicloParaTempoAurora(2160);
  assert.strictEqual(inicioAno2.ano, 2, 'Ciclo 2160 é Ano 2');
  assert.strictEqual(inicioAno2.mes, 1);
  assert.strictEqual(inicioAno2.dia, 1);
  console.log('  -> Viradas de mês e ano validadas sem descontinuidade.');
}

// 3. Teste Bidirecional (Ida e Volta)
{
  console.log('3. Testando conversão bidirecional (ida e volta)...');
  const ciclosTeste = [0, 1, 5, 6, 179, 180, 539, 540, 2159, 2160, 2700, 4319, 4320, 10000];
  for (const c of ciclosTeste) {
    const tempo = calc.converterCicloParaTempoAurora(c);
    const cicloVolta = calc.converterTempoAuroraParaCiclo(tempo.ano, tempo.mes, tempo.dia, tempo.cicloNoDia);
    assert.strictEqual(cicloVolta, c, `Falha na reversão para ciclo ${c}`);
  }
  console.log('  -> 14 pontos temporais testados com reversibilidade 100% exata.');
}

// 4. Teste de Marcação Dupla
{
  console.log('4. Testando geração de marcação temporal dupla...');
  const marcacao = calc.gerarMarcacaoTemporal(2700, '2026-11-18T15:30:00-03:00', 'teste_unitario');
  assert.strictEqual(marcacao.cicloAbsoluto, 2700);
  assert.strictEqual(marcacao.dataTerrestre, '2026-11-18');
  assert.strictEqual(marcacao.origemDoRegistro, 'teste_unitario');
  assert.strictEqual(marcacao.tempoAurora.ano, 2);
  assert.strictEqual(marcacao.tempoAurora.mes, 4);
  assert.strictEqual(marcacao.tempoAurora.dia, 1);
  assert.strictEqual(marcacao.tempoAurora.horaAurora, '05:00');
  console.log('  -> Marcação dupla gerada com paridade e formato canônico.');
}

// 5. Teste de Consulta Histórica (Cenários Corrigidos Fase 2.1)
{
  console.log('5. Testando consulta histórica honesta (Fase 2.1)...');
  
  // Cenário A: Ciclos confirmados no dia com deduplicação e imunidade a probe com ciclo 0
  const registrosSimulados = [
    { dataTerrestre: '2026-11-18', cicloAbsoluto: 0, ser: 'icaro', acao: '', local: 'ilha' }, // probe ignorado
    { dataTerrestre: '2026-11-18', cicloAbsoluto: 100, ser: 'joao', acao: 'pescar', local: 'rio' },
    { dataTerrestre: '2026-11-18', cicloAbsoluto: 100, ser: 'maria', acao: 'colher_horta', local: 'fazenda' }, // mesmo ciclo, outro ser
    { dataTerrestre: '2026-11-18', cicloAbsoluto: 105, ser: 'maria', acao: 'plantar_milho', local: 'fazenda' },
    { dataTerrestre: '2026-11-18', cicloAbsoluto: 110, ser: 'icaro', acao: 'coletar_madeira', local: 'floresta' }
  ];
  const respA = calc.consultarHistoricoTemporal({
    registros: registrosSimulados,
    dataAlvo: '2026-11-18'
  });
  assert.strictEqual(respA.status, 'CICLOS_CONFIRMADOS');
  // 3 ciclos únicos: 100, 105, 110 (probe 0 ignorado e ciclo 100 deduplicado entre joão e maria)
  assert.strictEqual(respA.ciclosExecutados, 3);
  assert.strictEqual(respA.cicloAbsolutoInicio, 100);
  assert.strictEqual(respA.cicloAbsolutoFim, 110);
  assert(respA.acontecimentos.length >= 3);
  console.log('  -> Cenário A (confirmados com imunidade a probe zero):', respA.respostaHonesta);

  // Cenário B: Ilha comprovadamente pausada
  const respB = calc.consultarHistoricoTemporal({
    registros: [],
    dataAlvo: '2026-11-17',
    statusPausadoComprovado: true
  });
  assert.strictEqual(respB.status, 'ILHA_PAUSADA_COMPROVADA');
  assert.strictEqual(respB.ciclosExecutados, 0);
  assert(respB.respostaHonesta.includes('pausada/desligada'));
  console.log('  -> Cenário B (pausado):', respB.respostaHonesta);

  // Cenário C: Dados insuficientes (sem registros e sem prova de pausa)
  const respC = calc.consultarHistoricoTemporal({
    registros: [],
    dataAlvo: '2026-10-15',
    statusPausadoComprovado: false
  });
  assert.strictEqual(respC.status, 'DADOS_INSUFICIENTES');
  assert(respC.respostaHonesta.includes('insuficientes'));
  console.log('  -> Cenário C (dados insuficientes):', respC.respostaHonesta);

  // Cenário D: Consulta por intervalo de horas
  const agoraSimulado = new Date('2026-11-18T16:00:00-03:00');
  const registrosHoras = [
    { timestampReal: '2026-11-18T15:30:00-03:00', cicloAbsoluto: 500, ser: 'elara', acao: 'conviver' },
    { timestampReal: '2026-11-18T12:00:00-03:00', cicloAbsoluto: 450, ser: 'icaro', acao: 'observar' },
    { timestampReal: '2026-11-18T08:00:00-03:00', cicloAbsoluto: 400, ser: 'joao', acao: 'andar' }
  ];
  const respD = calc.consultarHistoricoTemporal({
    registros: registrosHoras,
    intervaloHoras: 5,
    agora: agoraSimulado
  });
  assert.strictEqual(respD.status, 'CICLOS_CONFIRMADOS');
  // Últimas 5 horas a partir das 16:00 cobrem de 11:00 às 16:00 (portanto 15:30 e 12:00, 2 ciclos únicos)
  assert.strictEqual(respD.ciclosExecutados, 2);
  assert.strictEqual(respD.cicloAbsolutoInicio, 450);
  assert.strictEqual(respD.cicloAbsolutoFim, 500);
  console.log('  -> Cenário D (intervalo de horas):', respD.respostaHonesta);
}

// 6. Teste de Conformidade de Fuso Horário UTC-3
{
  console.log('6. Testando conformidade de fuso horário UTC-3...');
  // Data UTC em 2026-11-18T01:30:00Z corresponde a 2026-11-17T22:30:00-03:00 (dia 17 no Brasil!)
  const dUtc = new Date('2026-11-18T01:30:00.000Z');
  const f = calc.formatarDataUtc3(dUtc);
  assert.strictEqual(f.data, '2026-11-17', 'Falha no fuso UTC-3: noite de 17/11 não pode virar 18/11');
  assert(f.timestamp.includes('22:30:00-03:00'), 'Falha na hora em UTC-3');
  console.log('  -> Fuso horário UTC-3 validado rigorosamente (virada correta às 00:00 locais).');
}

console.log('✅ TODOS OS TESTES DA CALCULADORA TEMPORAL APROVADOS COM SUCESSO!');
