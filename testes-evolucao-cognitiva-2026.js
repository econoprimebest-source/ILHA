'use strict';

/**
 * VERIFICAÇÕES ESSENCIAIS — EVOLUÇÃO COGNITIVA 2026 (RGMEM, ZIFAMEM, VOZ & LIMPEZA INTELIGENTE)
 * Custo R$ 0,00 | Zero APIs pagas | Preservação canônica | Limpa temporários criados no teste
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const MemEvol = require('./nucleo-memoria-evolutiva');
const EndpointVoz = require('./nucleo-endpointing-voz');
const Limpeza = require('./nucleo-limpeza-inteligente');
const MontadorPrompt = require('./nucleo-montador-prompt');

async function executar() {
  const resultados = [];
  const arqTmpTeste = path.join(__dirname, 'residuo_teste_evolucao2026.tmp');
  const pathsDadosTeste = [
    path.join(__dirname, 'dados', 'modelo-usuario-icaro.json'),
    path.join(__dirname, 'dados', 'modelo-usuario-elara.json'),
    path.join(__dirname, 'dados', 'memoria-evolutiva-icaro.json'),
    path.join(__dirname, 'dados', 'memoria-evolutiva-elara.json')
  ];
  const snapshots = new Map();
  for (const p of pathsDadosTeste) {
    snapshots.set(p, fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null);
  }

  try {
    // 1. RGMem + ZifaMem: separação estrita Ícaro vs Elara e consolidação inteligente
    {
      const rExp = MemEvol.registrarObservacaoUsuario({
        entidade: 'icaro',
        chave: 'preferencia_comunicacao',
        valor: 'Respostas diretas sem rodeios',
        tipoEvidencia: 'declaracao_explicita',
        contexto: 'chat_direto'
      });
      assert.strictEqual(rExp.ok, true);
      assert.strictEqual(rExp.item.estado, 'confirmado', 'Declaração explícita consolida com 1 ocorrência');

      const rInf1 = MemEvol.registrarObservacaoUsuario({
        entidade: 'elara',
        chave: 'horario_foco',
        valor: 'tarde',
        tipoEvidencia: 'inferencia',
        contexto: 'sessao_1',
        confianca: 0.6
      });
      assert.strictEqual(rInf1.item.estado, 'provisorio', 'Inferência única permanece provisória');

      const rInf2 = MemEvol.registrarObservacaoUsuario({
        entidade: 'elara',
        chave: 'horario_foco',
        valor: 'tarde',
        tipoEvidencia: 'inferencia',
        contexto: 'sessao_2',
        confianca: 0.6
      });
      assert.strictEqual(rInf2.item.estado, 'confirmado', 'Inferência promove com diversidade de contextos');

      // Isolamento: o que Ícaro aprendeu sobre Rafael não aparece no modelo de Elara
      const modIcaro = MemEvol.carregarModeloUsuario('icaro');
      const modElara = MemEvol.carregarModeloUsuario('elara');
      assert.ok(modIcaro.itens.some(i => i.chave === 'preferencia_comunicacao'));
      assert.ok(!modElara.itens.some(i => i.chave === 'preferencia_comunicacao'));

      resultados.push({ teste: '1. Memória evolutiva RGMem + ZifaMem (consolidação e isolamento Ícaro/Elara)', ok: true });
    }

    // 2. Aprendizagem real + deduplicação semântica de pesquisas (além das 3 mais recentes)
    {
      const a1 = MemEvol.registrarAprendizagemPesquisa({
        entidade: 'icaro',
        assunto: 'Agrofloresta sintrópica para recuperação de solo',
        intencao: 'entender cobertura vegetal e retenção de água',
        gatilho: 'curiosidade_propria',
        fontes: ['Embrapa'],
        conhecimentoAssimilado: 'Consórcios de estratos vegetais aceleram matéria orgânica e retenção hídrica.'
      });
      assert.strictEqual(a1.ok, true);
      assert.strictEqual(a1.deduplicado, false);

      const aDup = MemEvol.registrarAprendizagemPesquisa({
        entidade: 'icaro',
        assunto: 'Desdobramento de Agrofloresta sintrópica para recuperação de solo',
        intencao: 'entender cobertura vegetal e retenção de água',
        gatilho: 'mecanismo_automatico',
        fontes: ['Embrapa'],
        conhecimentoAssimilado: 'Consórcios de estratos vegetais aceleram matéria orgânica e retenção hídrica.'
      });
      assert.strictEqual(aDup.deduplicado, true, 'Pesquisa repetitiva sem novidade deve ser deduplicada');

      const rec = MemEvol.recuperarContextoEvolutivo('icaro', 'como funciona agrofloresta e recuperação de solo?');
      assert.ok(rec.aprendizagensRelevantes.length >= 1, 'Aprendizagem deve ser recuperada contextualmente');

      resultados.push({ teste: '2. Aprendizagem verificável + deduplicação semântica + recuperação contextual', ok: true, similaridadeDup: aDup.similaridade });
    }

    // 3. Caminho de resposta rápido (zero poluição em pergunta simples)
    {
      const t0 = Date.now();
      const promptSimples = await MontadorPrompt.montarPromptPuro(
        'Oi, tudo bem por aí?',
        'Rafael',
        { sem_memoria: true },
        { CFG: { nomeEntidade: 'icaro' }, SYSTEM_PURO: 'Você é Ícaro.' }
      );
      const ms = Date.now() - t0;
      assert.ok(!promptSimples.system.includes('<MEMORIA_EVOLUTIVA'), 'Pergunta simples não deve carregar bloco evolutivo desnecessário');

      const promptRelevante = await MontadorPrompt.montarPromptPuro(
        'Me explique o que você aprendeu sobre agrofloresta sintrópica',
        'Rafael',
        { sem_memoria: true },
        { CFG: { nomeEntidade: 'icaro' }, SYSTEM_PURO: 'Você é Ícaro.' }
      );
      assert.ok(promptRelevante.system.includes('<MEMORIA_EVOLUTIVA entidade="ICARO">'), 'Pergunta pertinente deve recuperar aprendizagem no final do prompt');

      resultados.push({ teste: '3. Caminho de resposta proporcional (sem bloqueio em pergunta simples)', ok: true, tempoPromptSimplesMs: ms });
    }

    // 4. Endpointing adaptativo PT-BR + interrupção (barge-in) + voz progressiva
    {
      const inc = EndpointVoz.avaliarEndpointing({ transcricaoParcial: 'eu queria te perguntar sobre o projeto porque', silencioMs: 700 });
      assert.strictEqual(inc.estado, 'frase_incompleta');
      assert.strictEqual(inc.deveChamarLlmAgora, false);

      const hes = EndpointVoz.avaliarEndpointing({ transcricaoParcial: 'espera, deixa eu ver', silencioMs: 900 });
      assert.strictEqual(hes.estado, 'hesitacao');
      assert.strictEqual(hes.deveChamarLlmAgora, false);

      const fim = EndpointVoz.avaliarEndpointing({ transcricaoParcial: 'Qual o resumo de hoje?', silencioMs: 1100 });
      assert.strictEqual(fim.estado, 'fim_de_turno');
      assert.strictEqual(fim.deveChamarLlmAgora, true);

      EndpointVoz.registrarEstadoFalaAssistente('elara', { falando: true, texto: 'Estava explicando os detalhes do plano.' });
      const intr = EndpointVoz.avaliarEndpointing({ entidade: 'elara', transcricaoParcial: 'Calma, muda para o outro ponto', usuarioFalandoAgora: true });
      assert.strictEqual(intr.estado, 'interrupcao');
      assert.strictEqual(intr.deveInterromperAudio, true);
      assert.strictEqual(intr.preservarContexto, true);

      const segs = EndpointVoz.segmentarTextoParaVozProgressiva('Primeira frase clara. Segunda frase objetiva! Terceira frase final.', 40);
      assert.ok(segs.length >= 2);

      resultados.push({ teste: '4. Endpointing adaptativo PT-BR, interrupção (barge-in) e segmentação progressiva de voz', ok: true, segmentos: segs.length });
    }

    // 5. Limpeza inteligente de resíduos + proteção constitucional absoluta
    {
      assert.strictEqual(Limpeza.ehProtegido('memoria-v2.json'), true);
      assert.strictEqual(Limpeza.ehProtegido('self-model-elara.json'), true);
      assert.strictEqual(Limpeza.ehProtegido('topico-ativo-chat.json'), true);

      fs.writeFileSync(arqTmpTeste, 'residuo_temporario', 'utf8');
      const diag = Limpeza.diagnosticarResiduos();
      assert.ok(diag.residuos.some(r => r.caminhoRelativo === 'residuo_teste_evolucao2026.tmp'));

      const semConf = Limpeza.limparResiduosSeguros({ confirmado: false });
      assert.strictEqual(semConf.ok, false);
      assert.strictEqual(fs.existsSync(arqTmpTeste), true, 'Não pode remover sem confirmação');

      const comConf = Limpeza.limparResiduosSeguros({ confirmado: true, solicitante: 'teste_validacao' });
      assert.strictEqual(comConf.ok, true);
      assert.strictEqual(fs.existsSync(arqTmpTeste), false, 'Resíduo temporário deve ser removido após confirmação');

      resultados.push({ teste: '5. Limpeza inteligente de resíduos + proteção constitucional de memórias', ok: true, removidos: comConf.totalRemovidos });
    }

    console.log(JSON.stringify({ ok: true, totalTestes: resultados.length, aprovados: resultados.length, resultados }, null, 2));
  } finally {
    if (fs.existsSync(arqTmpTeste)) fs.unlinkSync(arqTmpTeste);
    for (const [p, conteudo] of snapshots.entries()) {
      try {
        if (conteudo === null && fs.existsSync(p)) fs.unlinkSync(p);
        else if (conteudo !== null) fs.writeFileSync(p, conteudo, 'utf8');
      } catch (_) {}
    }
  }
}

executar().catch(err => {
  console.error('FALHA EVOLUÇÃO 2026:', err);
  process.exit(1);
});
