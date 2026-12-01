'use strict';
// Teste rápido: roda 1 ciclo ecológico e verifica se evento quântico aparece
const eco = require('./ecossistema-aurora.js');

async function main() {
  // 1. Carrega o estado ecológico persistido (correção: antes era chamada sem eco)
  const estado = eco.carregarEcossistema();
  const cicloAtual = (estado.ultimaAtualizacaoCiclo || 0) + 1;

  console.log(`[TESTE] Iniciando 1 ciclo ecológico (ciclo ${cicloAtual})...`);
  // 2. Passa o eco como argumento
  await eco.atualizarCicloEcologico(estado, cicloAtual);
  console.log('[TESTE] Ciclo concluído.');

  // 3. Persiste antes de reler o JSON (correção: evento só existia em memória)
  eco.salvarEcossistema(estado);

  const fs = require('fs');
  const lido = JSON.parse(fs.readFileSync('./ecossistema-aurora.json', 'utf-8'));
  const ultimos = (lido.historicoEventos || []).slice(-5);

  console.log('\n[TESTE] Últimos 5 eventos:');
  ultimos.forEach(e => {
    console.log(`  - ${e.tipo || e.tipoEvento || 'desconhecido'} | fonte: ${e.fonte || 'local'} | ${e.motivo || e.descricao || ''}`);
  });

  const quantum = ultimos.filter(e => e.fonte === 'quantum');
  console.log(`\n[TESTE] Eventos quânticos: ${quantum.length} de ${ultimos.length}`);
  console.log('[TESTE] Pronto.');
}

main().catch(e => { console.error('[ERRO]', e.message); process.exit(1); });
