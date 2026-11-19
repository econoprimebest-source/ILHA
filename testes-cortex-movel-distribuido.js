'use strict';

/**
 * VALIDAÇÃO ESSENCIAL — MISSÃO CÓRTEX MÓVEL DISTRIBUÍDO (S23 ULTRA + Z FOLD 2)
 * Seção 11 — Custo R$ 0,00 | Zero APIs pagas | 100% local | Preservação canônica
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const Mapa = require('./nucleo-mapa-capacidades');
const Doc = require('./nucleo-ferramentas-documentos');
const Rede = require('./nucleo-rede-distribuida');
const WorkerZFold = require('./worker-zfold-delegado');
const Oficina = require('./nucleo-oficina-utilidades');
const MontadorPrompt = require('./nucleo-montador-prompt');

async function executarValidacao() {
  const resultados = [];

  // 1 & 2. Ícaro e Elara consultam suas capacidades no Mapa Vivo e no montador de prompt
  {
    const capIcaro = Mapa.consultarCapacidadesParaEntidade('icaro', 'quais ferramentas e capacidades voce tem para planilha csv e pdf?');
    const capElara = Mapa.consultarCapacidadesParaEntidade('elara', 'quais ferramentas e capacidades voce tem para taro, interiores e csv?');

    assert.strictEqual(capIcaro.entidade, 'icaro');
    assert.strictEqual(capElara.entidade, 'elara');
    assert.ok(capIcaro.resumo.operacionais > 0, 'Ícaro deve ver capacidades operacionais');
    assert.ok(capElara.resumo.operacionais > 0, 'Elara deve ver capacidades operacionais');
    assert.ok(capIcaro.resumo.compartilhadas > 0, 'Ícaro deve reconhecer ferramentas compartilhadas');
    assert.ok(capElara.resumo.compartilhadas > 0, 'Elara deve reconhecer ferramentas compartilhadas');
    assert.ok(fs.existsSync(Mapa.PATH_MAPA), 'dados/mapa-vivo-capacidades.json deve ser persistido');

    const promptIcaro = await MontadorPrompt.montarPromptPuro(
      'Ícaro, quais ferramentas você tem para analisar planilha csv ou pdf?',
      'Rafael',
      { sem_memoria: true },
      { CFG: { nomeEntidade: 'icaro' }, SYSTEM_PURO: 'Você é Ícaro.' }
    );
    assert.ok(promptIcaro.system.includes('<MAPA_VIVO_CAPACIDADES entidade="ICARO"'), 'Prompt de Ícaro deve incluir <MAPA_VIVO_CAPACIDADES>');
    assert.strictEqual(promptIcaro.fontes.mapaCapacidades, true);

    const promptElara = await MontadorPrompt.montarPromptPuro(
      'Elara, quais ferramentas você tem para interiores e csv?',
      'Rafael',
      { sem_memoria: true },
      { CFG: { nomeEntidade: 'elara' }, __ehElaraBoot: true, SYSTEM_PURO: 'Você é Elara.' }
    );
    assert.ok(promptElara.system.includes('<MAPA_VIVO_CAPACIDADES entidade="ELARA"'), 'Prompt de Elara deve incluir <MAPA_VIVO_CAPACIDADES>');

    resultados.push({
      teste: '1-2-4. Consulta de capacidades (Ícaro, Elara e compartilhadas) + injeção no prompt',
      ok: true,
      evidencia: {
        icaroOperacionais: capIcaro.resumo.operacionais,
        elaraOperacionais: capElara.resumo.operacionais,
        compartilhadas: capIcaro.resumo.compartilhadas,
        mapaPersistido: path.basename(Mapa.PATH_MAPA)
      }
    });
  }

  // 3. Preservação individual de conhecimentos e pesquisas (Ícaro vs Elara)
  {
    const acervoIcaro = Oficina.inspecionarAcervoConhecimento('icaro');
    const acervoElara = Oficina.inspecionarAcervoConhecimento('elara');
    assert.ok(acervoIcaro.totalRegistrosBrutosL3 > 0, 'Ícaro deve preservar pesquisas próprias');
    assert.ok(acervoElara.totalRegistrosBrutosL3 > 0, 'Elara deve preservar pesquisas próprias');
    assert.ok(acervoElara.preservacaoCanudosComprovada > 0, 'Elara deve preservar histórico de Canudos');
    assert.strictEqual(acervoIcaro.preservacaoCanudosComprovada, 0, 'Pesquisa individual de Elara não deve vazar para Ícaro');

    resultados.push({
      teste: '3. Preservação individual de conhecimentos e pesquisas (Ícaro vs Elara)',
      ok: true,
      evidencia: {
        icaroL3: acervoIcaro.totalRegistrosBrutosL3,
        elaraL3: acervoElara.totalRegistrosBrutosL3,
        elaraCanudos: acervoElara.preservacaoCanudosComprovada
      }
    });
  }

  // 5. Atualização cognitiva persistente e rastreável
  {
    const mapaAntes = Mapa.carregarMapaVivo();
    const primeira = mapaAntes.capacidades[0];
    const upd = Mapa.atualizarEstadoCapacidade(primeira.id, {
      estadoExecucao: primeira.estadoExecucao,
      motivo: 'validacao_essencial_teste_local'
    });
    assert.strictEqual(upd.ok, true);
    assert.ok(fs.existsSync(Mapa.PATH_EVENTOS), 'dados/eventos-capacidades.jsonl deve existir');

    resultados.push({
      teste: '5. Atualização cognitiva persistente no Mapa Vivo e log de eventos',
      ok: true,
      evidencia: { capacidadeId: primeira.id, eventoId: upd.evento.idEvento }
    });
  }

  // 6. Ferramenta real chamada pela conversa e retorno utilizável no prompt
  {
    const csvTeste = 'pagina,views,receita_usd\nAurora,10000,25.50\nCortex,20000,64.50\n';
    const analise = Doc.analisarPlanilhaCsv({ csv: csvTeste });
    assert.strictEqual(analise.ok, true);
    assert.strictEqual(analise.resultadoCalculado.totalLinhas, 2);
    assert.strictEqual(analise.resultadoCalculado.estatisticasColunas.receita_usd.soma, 90);
    assert.strictEqual(analise.resultadoCalculado.estatisticasColunas.receita_usd.media, 45);

    const execOficina = await Oficina.executarFerramentaOficina({
      ferramentaId: 'analisador_metricas_campanha',
      entrada: {
        campanha: 'Teste Local',
        moeda: 'USD',
        registros: [
          { periodo: 'Semana 1', views: 10000, receita: 25.5 },
          { periodo: 'Semana 2', views: 20000, receita: 64.5 }
        ]
      },
      solicitante: 'Rafael',
      entidade: 'icaro'
    });
    assert.strictEqual(execOficina.ok, true);

    const promptComFerramenta = await MontadorPrompt.montarPromptPuro(
      'Analise os resultados da campanha',
      'Rafael',
      { sem_memoria: true, oficinaResultado: execOficina },
      { CFG: { nomeEntidade: 'icaro' }, SYSTEM_PURO: 'Você é Ícaro.' }
    );
    assert.ok(promptComFerramenta.pergunta.includes('[RESULTADO COMPROVADO DA OFICINA DE UTILIDADES REAIS'), 'Retorno real da ferramenta deve entrar no prompt');

    resultados.push({
      teste: '6. Ferramenta real executada e retorno injetado na conversa',
      ok: true,
      evidencia: { csvSomaReceita: analise.resultadoCalculado.estatisticasColunas.receita_usd.soma, oficinaOk: execOficina.ok }
    });
  }

  // 7 & 8. Delegação real S23 -> Z Fold 2 via HTTP + HMAC-SHA256 + idempotência + bloqueio de memória canônica
  {
    const portaTeste = 18815;
    const srv = WorkerZFold.criarServidorWorkerZFold({ porta: portaTeste, host: '127.0.0.1' });
    await srv.iniciar();

    try {
      const csvDelegado = 'item,valor\nA,10\nB,30\nC,50\n';
      const chaveIdemp = 'teste_idemp_' + Date.now();
      const resp1 = await Rede.despacharTarefaDistribuida({
        tipoTarefa: 'analisar_planilha_csv',
        payload: { csv: csvDelegado },
        chaveIdempotencia: chaveIdemp,
        forcarDelegacao: true,
        hostZFold: '127.0.0.1',
        portaZFold: portaTeste
      });
      assert.strictEqual(resp1.ok, true, 'Delegação autorizada ao Z Fold 2 deve ter sucesso');
      assert.strictEqual(resp1.executadoEmNo, Rede.ID_NO_REMOTO, 'Deve executar no nó complementar Z Fold 2');
      assert.strictEqual(resp1.confirmacaoRecebimento.assinaturaRemotaVerificada, true);
      assert.strictEqual(resp1.resultado.resultadoCalculado.estatisticasColunas.valor.soma, 90);

      // Idempotência: segunda chamada com mesma chave não executa duplicado
      const resp2 = await Rede.despacharTarefaDistribuida({
        tipoTarefa: 'analisar_planilha_csv',
        payload: { csv: csvDelegado },
        chaveIdempotencia: chaveIdemp,
        forcarDelegacao: true,
        hostZFold: '127.0.0.1',
        portaZFold: portaTeste
      });
      assert.strictEqual(resp2.ok, true);
      assert.strictEqual(resp2.deduplicadaPorIdempotencia, true);

      // Bloqueio de vazamento de memória canônica
      const bloqueioMem = await Rede.despacharTarefaDistribuida({
        tipoTarefa: 'analisar_planilha_csv',
        payload: { csv: 'arquivo,dados\nmemoria-v2.json,fatos_l1\n' },
        forcarDelegacao: true,
        hostZFold: '127.0.0.1',
        portaZFold: portaTeste
      });
      assert.strictEqual(bloqueioMem.ok, false, 'Envio contendo memória canônica deve ser bloqueado');

      resultados.push({
        teste: '7-8. Delegação S23 -> Z Fold 2 (HMAC-SHA256, retorno real, idempotência e bloqueio canônico)',
        ok: true,
        evidencia: {
          executadoEmNo: resp1.executadoEmNo,
          somaRetornada: resp1.resultado.resultadoCalculado.estatisticasColunas.valor.soma,
          idempotenciaOk: resp2.deduplicadaPorIdempotencia,
          bloqueioMemoriaCanonica: !bloqueioMem.ok
        }
      });
    } finally {
      await srv.fechar();
    }
  }

  // 9. Failover automático: Z Fold 2 indisponível não derruba o S23 Ultra
  {
    const respOffline = await Rede.despacharTarefaDistribuida({
      tipoTarefa: 'analisar_planilha_csv',
      payload: { csv: 'x,y\n1,100\n2,200\n' },
      chaveIdempotencia: 'failover_' + Date.now(),
      forcarDelegacao: true,
      hostZFold: '127.0.0.1',
      portaZFold: 18899, // porta fechada simulando Z Fold 2 offline
      timeoutMs: 800
    });
    assert.strictEqual(respOffline.ok, true, 'S23 deve continuar operando via failover local quando Z Fold 2 estiver offline');
    assert.strictEqual(respOffline.executadoEmNo, Rede.ID_NO_LOCAL);
    assert.strictEqual(respOffline.fallbackLocalAtivado, true);
    assert.strictEqual(respOffline.resultado.resultadoCalculado.estatisticasColunas.y.soma, 300);

    resultados.push({
      teste: '9. Failover local automático quando Z Fold 2 está indisponível',
      ok: true,
      evidencia: {
        executadoEmNo: respOffline.executadoEmNo,
        fallbackLocalAtivado: respOffline.fallbackLocalAtivado,
        somaLocal: respOffline.resultado.resultadoCalculado.estatisticasColunas.y.soma
      }
    });
  }

  // 10. Catálogo reflete hardware real dos aparelhos e zero dependência operacional do PC
  {
    const mapa = Mapa.carregarMapaVivo();
    assert.ok(mapa.hardwareVerificado && mapa.hardwareVerificado.s23_ultra, 'Hardware do S23 Ultra deve constar no catálogo');
    assert.ok(mapa.hardwareVerificado && mapa.hardwareVerificado.zfold_2, 'Hardware do Z Fold 2 deve constar no catálogo');
    assert.ok(Array.isArray(mapa.capacidades) && mapa.capacidades.length >= 6);

    resultados.push({
      teste: '10. Catálogo reflete realidade dos aparelhos S23 Ultra e Z Fold 2',
      ok: true,
      evidencia: {
        totalCapacidades: mapa.capacidades.length,
        s23SoC: mapa.hardwareVerificado.s23_ultra.soc,
        zFoldSoC: mapa.hardwareVerificado.zfold_2.soc
      }
    });
  }

  console.log(JSON.stringify({ ok: true, totalTestes: resultados.length, aprovados: resultados.length, resultados }, null, 2));
}

executarValidacao().catch(err => {
  console.error('FALHA NA VALIDAÇÃO:', err);
  process.exit(1);
});
