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

// 5. Teste de Consulta Histórica (3 Cenários)
{
  console.log('5. Testando consulta histórica honesta...');
  
  // Cenário A: Ciclos confirmados no dia
  const registrosSimulados = [
    { dataTerrestre: '2026-11-18', cicloAbsoluto: 100, ser: 'joao', acao: 'pescar', local: 'rio' },
    { dataTerrestre: '2026-11-18', cicloAbsoluto: 105, ser: 'maria', acao: 'plantar_milho', local: 'fazenda' },
    { dataTerrestre: '2026-11-18', cicloAbsoluto: 110, ser: 'icaro', acao: 'coletar_madeira', local: 'floresta' }
  ];
  const respA = calc.consultarHistoricoTemporal({
    registros: registrosSimulados,
    dataAlvo: '2026-11-18'
  });
  assert.strictEqual(respA.status, 'CICLOS_CONFIRMADOS');
  assert.strictEqual(respA.ciclosExecutados, 11); // 110 - 100 + 1 = 11 ciclos
  assert(respA.acontecimentos.length >= 3);
  console.log('  -> Cenário A (confirmados):', respA.respostaHonesta);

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
}

console.log('✅ TODOS OS TESTES DA CALCULADORA TEMPORAL APROVADOS COM SUCESSO!');
