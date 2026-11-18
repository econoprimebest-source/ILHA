'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const il = require('./ilha');
const { rodada } = require('./rodada-autonoma');
const calc = require('./calculadora-temporal-aurora');
const ecoAurora = require('./ecossistema-aurora');

console.log('🧪 INICIANDO TESTE DE INTEGRAÇÃO DETERMINÍSTICO DA FASE 2 (CUSTO R$ 0,00)...');

// Carrega o estado existente do mundo
const estado = il.carregarEstado();
assert(estado && estado.mundo, 'Estado da Ilha deve existir');
assert(estado.seres && estado.seres.joao, 'João deve existir');
assert(estado.seres && estado.seres.maria, 'Maria deve existir');
assert(estado.seres && estado.seres.icaro, 'Ícaro deve existir');
assert(estado.seres && estado.seres.lara, 'Lara (Elara) deve existir');

const cicloInicial = estado.mundo.tempo.ciclo || 0;
console.log(`Estado carregado com sucesso. Ciclo inicial do mundo: ${cicloInicial}`);

// Decisor determinístico de teste (Custo R$ 0,00 - zero chamadas a APIs externas)
const decisorDeterministico = async (contexto, possiveis, ser) => {
  // Escolhe ações ecológicas quando disponíveis para testar o ecossistema
  if (ser.id === 'icaro') {
    const ac = possiveis.find(p => p.id === 'coletar_madeira' || p.id === 'cortar_arvore') || possiveis.find(p => p.id === 'observar') || possiveis[0];
    return { acao: ac.id, motivo: 'Construindo defesas e observando a floresta' };
  }
  if (ser.id === 'elara' || ser.id === 'lara') {
    const ac = possiveis.find(p => p.id === 'colher_frutas' || p.id === 'colher_bosque') || possiveis.find(p => p.id === 'descansar') || possiveis[0];
    return { acao: ac.id, motivo: 'Colhendo frutos para a vila' };
  }
  if (ser.id === 'joao') {
    const ac = possiveis.find(p => p.id === 'pescar' || p.id === 'pesca_rio') || possiveis.find(p => p.id === 'observar') || possiveis[0];
    return { acao: ac.id, motivo: 'Verificando as águas do rio' };
  }
  if (ser.id === 'maria') {
    const ac = possiveis.find(p => p.id === 'plantar' || p.id === 'colher_horta') || possiveis.find(p => p.id === 'descansar') || possiveis[0];
    return { acao: ac.id, motivo: 'Cuidando das sementes da fazenda' };
  }
  return { acao: 'observar', motivo: 'Observando a tranquilidade da Ilha' };
};

(async () => {
  // Executa uma rodada do mundo com o motor ecológico integrado e decisor determinístico
  console.log('Executando rodada autônoma com motor ecológico e tempo duplo (R$ 0,00)...');
  const res = await rodada(estado, {
    acontecimentos: false,
    decisor: decisorDeterministico
  });

  assert(res && res.ciclo, 'Rodada deve retornar ciclo atualizado');
  console.log(`Ciclo após a rodada: ${res.ciclo}`);

  // 1. Verifica que o tempo duplo foi gerado no mundo
  assert(estado.mundo.tempoAurora, 'tempoAurora deve ter sido gerado no estado do mundo');
  assert(estado.mundo.dataTerrestre, 'dataTerrestre deve ter sido gerada no estado do mundo');
  assert.strictEqual(estado.mundo.tempoAurora.cicloAbsoluto, res.ciclo);
  console.log('  -> Tempo de Aurora gerado no mundo:', JSON.stringify(estado.mundo.tempoAurora));

  // 2. Verifica que o ecossistema-aurora.json foi persistido e atualizado
  const ecoSalvo = ecoAurora.carregarEcossistema();
  assert(ecoSalvo && ecoSalvo.recursos, 'ecossistema-aurora.json deve existir e conter recursos');
  assert.strictEqual(ecoSalvo.ultimaAtualizacaoCiclo, res.ciclo, 'Última atualização do ecossistema deve coincidir com o ciclo');
  console.log(`  -> Ecossistema salvo atomicamente no ciclo ${ecoSalvo.ultimaAtualizacaoCiclo}`);

  // 3. Verifica que os eventos da rodada continham as ações dos 4 seres
  assert(res.eventos.length >= 4, 'Eventos da rodada devem conter ações dos 4 habitantes');
  for (const ev of res.eventos) {
    console.log(`  * ${ev.nome} (${ev.serId}): ${ev.decisao.acao} -> ${ev.decisao.motivo}`);
  }

  // 4. Teste de consulta histórica para Ícaro/Elara com o histórico real
  const consulta = calc.consultarHistoricoTemporal({
    registros: [{
      dataTerrestre: estado.mundo.dataTerrestre,
      cicloAbsoluto: res.ciclo,
      ser: 'icaro',
      acao: 'observar',
      local: 'acampamento'
    }],
    dataAlvo: estado.mundo.dataTerrestre
  });
  assert.strictEqual(consulta.status, 'CICLOS_CONFIRMADOS');
  assert(consulta.ciclosExecutados >= 1);
  console.log('  -> Consulta histórica temporal validada:', consulta.respostaHonesta);

  console.log('✅ TESTE DE INTEGRAÇÃO DE PONTA A PONTA DA FASE 2 APROVADO COM 100% DE SUCESSO (CUSTO R$ 0,00)!');
})().catch(err => {
  console.error('❌ ERRO NO TESTE DE INTEGRAÇÃO:', err.stack || err);
  process.exit(1);
});
