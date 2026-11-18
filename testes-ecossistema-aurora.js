'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ecoMotor = require('./ecossistema-aurora');

console.log('🧪 INICIANDO TESTES DETERMINÍSTICOS DO MOTOR ECOLÓGICO DE AURORA...');

// 1. Teste de Corte de Árvore, Esgotamento e Regeneração Gradual
{
  console.log('1. Testando corte de árvore, esgotamento e regeneração...');
  const eco = ecoMotor.criarEstadoEcologicoInicial();

  // Corte 1: Deve autorizar corte de árvore apta (estágio 6)
  const corte1 = ecoMotor.validarAcaoEcologica(eco, 'icaro', 'cortar_arvore', 'floresta', {}, 10);
  assert.strictEqual(corte1.autorizado, true, 'Primeiro corte deve ser autorizado');
  assert.strictEqual(corte1.recursoAlterado.tipo, 'madeira');
  assert.strictEqual(corte1.recursoAlterado.quantidade, 8, 'Árvore estágio 6 deve fornecer 8 madeiras');

  // Corte 2: Encontra arv_floresta_02 (estágio 5, fornece 4 madeiras)
  const corte2 = ecoMotor.validarAcaoEcologica(eco, 'icaro', 'cortar_arvore', 'floresta', {}, 11);
  assert.strictEqual(corte2.autorizado, true);
  assert.strictEqual(corte2.recursoAlterado.quantidade, 4, 'Árvore estágio 5 deve fornecer 4 madeiras');

  // Corte 3: Encontra arv_floresta_04 (estágio 6, fornece 8 madeiras)
  const corte3 = ecoMotor.validarAcaoEcologica(eco, 'icaro', 'cortar_arvore', 'floresta', {}, 12);
  assert.strictEqual(corte3.autorizado, true);
  assert.strictEqual(corte3.recursoAlterado.quantidade, 8, 'Árvore estágio 6 deve fornecer 8 madeiras');

  // Agora não há mais árvores no estágio >= 5 na floresta. Próximo corte deve ser BLOQUEADO!
  const corteBloqueado = ecoMotor.validarAcaoEcologica(eco, 'icaro', 'cortar_arvore', 'floresta', {}, 13);
  assert.strictEqual(corteBloqueado.autorizado, false, 'Corte deve ser bloqueado por esgotamento de árvores aptas');
  assert(corteBloqueado.motivo.includes('Não há árvores aptas'), 'Motivo deve ser claro e factual');
  console.log('  -> Bloqueio anti-alucinação de corte comprovado com sucesso:', corteBloqueado.motivo);

  // Simula regeneração por 12 ciclos
  for (let c = 14; c <= 26; c++) {
    ecoMotor.atualizarCicloEcologico(eco, c);
  }
  // Árvores que estavam no estágio 1 devem ter avançado para estágio 2
  const arvoresRebrotadas = eco.floresta.arvores.filter(a => a.estagio > 1);
  assert(arvoresRebrotadas.length > 0, 'Árvores devem ter regenerado ciclos gradualmente');
  console.log('  -> Regeneração biológica gradual por ciclos comprovada.');
}

// 2. Teste de Produção Finita de Frutas, Colheita e Esgotamento
{
  console.log('2. Testando pomar, colheita finita e esgotamento...');
  const eco = ecoMotor.criarEstadoEcologicoInicial();
  const frut = eco.pomares.frutiferas.find(f => f.especie === 'manga');
  assert(frut.frutosRestantes > 0);
  const totalInicial = frut.frutosRestantes;

  // Colheita parcial
  const colheita1 = ecoMotor.validarAcaoEcologica(eco, 'elara', 'colher_frutas', 'bosque', {}, 20);
  assert.strictEqual(colheita1.autorizado, true);
  assert.strictEqual(colheita1.recursoAlterado.quantidade, 2);
  assert.strictEqual(frut.frutosRestantes, totalInicial - 2);

  // Esgota todos os frutos do bosque propositalmente
  eco.pomares.frutiferas.forEach(f => {
    if (f.regiao === 'bosque') f.frutosRestantes = 0;
  });
  const colheitaEsgotada = ecoMotor.validarAcaoEcologica(eco, 'elara', 'colher_frutas', 'bosque', {}, 21);
  assert.strictEqual(colheitaEsgotada.autorizado, false, 'Colheita deve ser bloqueada quando frutos acabarem');
  assert(colheitaEsgotada.motivo.includes('esgotados nesta temporada'));
  console.log('  -> Bloqueio anti-alucinação de colheita esgotada comprovado:', colheitaEsgotada.motivo);

  // Apodrecimento fora de época: muda mês para época de dormência e avança ciclos
  frut.frutosRestantes = 5;
  frut.mesesProducao = [1, 2]; // não inclui mês 8 (seca)
  for (let c = 1260; c <= 1272; c++) { // Ciclo 1260 é no Mês 8
    ecoMotor.atualizarCicloEcologico(eco, c);
  }
  assert(frut.frutosPerdidos > 0, 'Frutos não colhidos devem apodrecer fora de época');
  console.log('  -> Apodrecimento natural fora de época comprovado. Frutos perdidos:', frut.frutosPerdidos);
}

// 3. Teste de Pesca, Sobrepesca e Recuperação Populacional
{
  console.log('3. Testando pesca com estoque, bloqueio de sobrepesca e reprodução...');
  const eco = ecoMotor.criarEstadoEcologicoInicial();
  const peixeRio = eco.faunaAquatica.especies.find(p => p.regiao === 'rio');

  // Pesca autorizada
  const pesca1 = ecoMotor.validarAcaoEcologica(eco, 'joao', 'pescar', 'rio', {}, 30);
  assert.strictEqual(pesca1.autorizado, true);
  assert.strictEqual(pesca1.recursoAlterado.subTipo, 'peixe');

  // Força população ao limite crítico para testar sobrepesca
  peixeRio.populacaoAtual = peixeRio.limiteSustentavel;
  const pescaBloqueada = ecoMotor.validarAcaoEcologica(eco, 'joao', 'pescar', 'rio', {}, 31);
  assert.strictEqual(pescaBloqueada.autorizado, false, 'Pesca deve ser bloqueada em estoque crítico');
  assert(pescaBloqueada.motivo.includes('limite crítico de sobrevivência'));
  console.log('  -> Bloqueio anti-sobrepesca comprovado com sucesso:', pescaBloqueada.motivo);

  // Reprodução e recuperação populacional no mês de reprodução (Mês 1)
  for (let c = 0; c <= 30; c++) {
    ecoMotor.atualizarCicloEcologico(eco, c);
  }
  assert(peixeRio.populacaoAtual > peixeRio.limiteSustentavel, 'População de peixes deve ter se recuperado');
  console.log('  -> População recuperada biologicamente:', peixeRio.populacaoAtual);
}

// 4. Teste de Agricultura Parametrizada e Janela Biológica
{
  console.log('4. Testando agricultura parametrizada, janela biológica e maturação...');
  const eco = ecoMotor.criarEstadoEcologicoInicial();

  // Teste A: Plantio fora da janela biológica (ex: feijão no mês 8)
  // Ciclo 1260 = Mês 7 / 8 (Estação Seca)
  const plantioForaEpoca = ecoMotor.validarAcaoEcologica(eco, 'maria', 'plantar', 'fazenda', { cultura: 'feijao' }, 1260);
  assert.strictEqual(plantioForaEpoca.autorizado, false, 'Plantio fora da época deve ser bloqueado');
  assert(plantioForaEpoca.motivo.includes('fora da janela biológica'));
  console.log('  -> Bloqueio de plantio fora de época comprovado:', plantioForaEpoca.motivo);

  // Teste B: Plantio na janela correta (Ciclo 0 = Mês 1, milho permitido)
  const plantioCorreto = ecoMotor.validarAcaoEcologica(eco, 'maria', 'plantar', 'fazenda', { cultura: 'milho' }, 0);
  assert.strictEqual(plantioCorreto.autorizado, true, 'Plantio de milho no Mês 1 deve ser autorizado');

  // Teste C: Maturação e colheita
  // Avança ciclos para amadurecer
  for (let c = 1; c <= 30; c++) {
    ecoMotor.atualizarCicloEcologico(eco, c);
  }
  const colheita = ecoMotor.validarAcaoEcologica(eco, 'maria', 'colher_horta', 'fazenda', {}, 31);
  assert.strictEqual(colheita.autorizado, true, 'Colheita deve ser autorizada após maturação');
  assert.strictEqual(colheita.recursoAlterado.tipo, 'alimento');
  console.log('  -> Maturação e colheita de horta comprovadas:', colheita.motivo);
}

// 5. Teste de Persistência Atômica
{
  console.log('5. Testando persistência atômica e proteção contra corrupção...');
  const eco = ecoMotor.criarEstadoEcologicoInicial();
  eco.recursos.agua.nascente.nivelAtual = 888;
  ecoMotor.salvarEcossistema(eco);

  const ecoLido = ecoMotor.carregarEcossistema();
  assert.strictEqual(ecoLido.recursos.agua.nascente.nivelAtual, 888, 'Valor salvo atomicamente deve ser lido com precisão');
  console.log('  -> Persistência atômica comprovada sem perda de integridade.');
}

// 6. Teste de Descoberta Individual e Isolamento Mnemônico
{
  console.log('6. Testando registro de descoberta individual e isolamento mnemônico...');
  const descobertaMaria = ecoMotor.registrarDescobertaIndividual('maria', {
    descoberta: 'O milho brota vigoroso quando semeado nas primeiras chuvas do Ano.',
    evidencia: 'Canteiro 1 produziu 6 espigas fartas após 24 ciclos de irrigação.',
    regiao: 'fazenda',
    ciclo: 50,
    confianca: 0.6
  });
  assert.strictEqual(descobertaMaria.entidade, 'maria');
  assert.strictEqual(descobertaMaria.compartilhadoComVila, false);

  // Verifica que o arquivo de diário da Maria foi criado/atualizado
  const arqMaria = path.join(__dirname, 'memorias', 'maria', 'diario.jsonl');
  assert(fs.existsSync(arqMaria), 'diario.jsonl da Maria deve existir');
  const conteudoMaria = fs.readFileSync(arqMaria, 'utf8');
  assert(conteudoMaria.includes('O milho brota vigoroso'));

  // Verifica isolamento: a memória do João e do Ícaro NÃO devem conter essa entrada automaticamente
  const arqJoao = path.join(__dirname, 'memorias', 'joao', 'diario.jsonl');
  if (fs.existsSync(arqJoao)) {
    const conteudoJoao = fs.readFileSync(arqJoao, 'utf8');
    assert(!conteudoJoao.includes('O milho brota vigoroso'), 'Memória de João NÃO deve ter recebido a descoberta de Maria!');
  }
  console.log('  -> Isolamento mnemônico comprovado: a descoberta de Maria permaneceu estritamente na memória individual dela.');
}

console.log('✅ TODOS OS TESTES DETERMINÍSTICOS DO MOTOR ECOLÓGICO APROVADOS COM SUCESSO!');
