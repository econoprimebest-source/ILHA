'use strict';

/**
 * ============================================================================
 * NÚCLEO DE LIMPEZA INTELIGENTE DE RESÍDUOS (`nucleo-limpeza-inteligente.js`)
 * ============================================================================
 * Diagnostica e limpa de forma 100% segura resíduos técnicos que causam lentidão
 * ou erros sem que o cliente saiba (arquivos temporários, anexos expirados,
 * fixtures de teste, duplicatas de "Ciclo 0" em logs de vivência).
 *
 * PROTEÇÃO CONSTITUCIONAL INVIOLÁVEL:
 * NUNCA altera nem apaga:
 * - memoria-v2.json, memoria-elara.json
 * - self-model.json, self-model-elara.json
 * - aprendizados-autonomos-*.jsonl, busca-log.jsonl
 * - chat-criador.jsonl, diarios, bancos SQLite (.sqlite) ou backups .bak-*
 * ============================================================================
 */

const fs = require('fs');
const path = require('path');

const RAIZ = __dirname;
const DIR_DADOS = path.join(RAIZ, 'dados');
const LOG_LIMPEZAS = path.join(DIR_DADOS, 'historico-limpezas-residuos.jsonl');

const ARQUIVOS_PROTEGIDOS = new Set([
  'memoria-v2.json',
  'memoria-elara.json',
  'self-model.json',
  'self-model-elara.json',
  'topico-ativo-chat.json',
  'aprendizados-autonomos-icaro.jsonl',
  'aprendizados-autonomos-elara.jsonl',
  'chat-criador.jsonl',
  'ilha-aurora.sqlite'
]);

const IDADE_ANEXO_EXPIRADO_MS = 24 * 60 * 60 * 1000; // 24h

function ehProtegido(caminhoArquivo) {
  const base = path.basename(String(caminhoArquivo || '')).toLowerCase();
  if (ARQUIVOS_PROTEGIDOS.has(base)) return true;
  if (base.endsWith('.sqlite') || base.includes('.bak-')) return true;
  if (/^memoria-|^self-model|^aprendizados-autonomos/i.test(base)) return true;
  return false;
}

function diagnosticarResiduos({ idadeAnexoMs = IDADE_ANEXO_EXPIRADO_MS } = {}) {
  const residuos = [];
  const alertasJson = [];
  const agora = Date.now();

  // 1. Verificar integridade JSON dos arquivos de estado essenciais (somente leitura)
  const jsonsEstado = [
    path.join(RAIZ, 'topico-ativo-chat.json'),
    path.join(DIR_DADOS, 'mapa-vivo-capacidades.json'),
    path.join(DIR_DADOS, 'modelo-usuario-icaro.json'),
    path.join(DIR_DADOS, 'modelo-usuario-elara.json')
  ];
  for (const jPath of jsonsEstado) {
    if (fs.existsSync(jPath)) {
      try {
        JSON.parse(fs.readFileSync(jPath, 'utf8'));
      } catch (e) {
        alertasJson.push({ arquivo: path.relative(RAIZ, jPath), erro: e.message });
      }
    }
  }

  // 2. Anexos temporários expirados ou de teste em anexos-icaro/ e anexos-elara/
  for (const dirNome of ['anexos-icaro', 'anexos-elara']) {
    const dir = path.join(RAIZ, dirNome);
    if (!fs.existsSync(dir)) continue;
    for (const nome of fs.readdirSync(dir)) {
      const full = path.join(dir, nome);
      try {
        const st = fs.statSync(full);
        if (!st.isFile() || ehProtegido(full)) continue;
        const idadeMs = agora - st.mtimeMs;
        const ehTeste = /teste_|_teste\./i.test(nome);
        if (ehTeste || idadeMs > idadeAnexoMs) {
          residuos.push({
            tipo: ehTeste ? 'anexo_teste' : 'anexo_temporario_expirado',
            caminhoRelativo: path.relative(RAIZ, full).replace(/\\/g, '/'),
            tamanhoBytes: st.size,
            seguroParaLimpar: true
          });
        }
      } catch (_) {}
    }
  }

  // 3. Arquivos temporários *.tmp ou fixtures em scratch/
  const dirScratch = path.join(RAIZ, 'scratch');
  if (fs.existsSync(dirScratch)) {
    for (const nome of fs.readdirSync(dirScratch)) {
      if (/^(fixtures-|tmp-|patch-llm-s23|reiniciar_s23|iniciar_worker_zfold)/i.test(nome) || nome.endsWith('.tmp')) {
        const full = path.join(dirScratch, nome);
        try {
          const st = fs.statSync(full);
          residuos.push({
            tipo: 'temporario_scratch',
            caminhoRelativo: path.relative(RAIZ, full).replace(/\\/g, '/'),
            tamanhoBytes: st.isFile() ? st.size : 0,
            ehDiretorio: st.isDirectory(),
            seguroParaLimpar: true
          });
        } catch (_) {}
      }
    }
  }

  // 4. Arquivos *.tmp na raiz (nunca mexe em código/memórias/backups)
  for (const nome of fs.readdirSync(RAIZ)) {
    if (nome.endsWith('.tmp')) {
      const full = path.join(RAIZ, nome);
      try {
        const st = fs.statSync(full);
        if (st.isFile() && !ehProtegido(full)) {
          residuos.push({
            tipo: 'arquivo_tmp_raiz',
            caminhoRelativo: nome,
            tamanhoBytes: st.size,
            seguroParaLimpar: true
          });
        }
      } catch (_) {}
    }
  }

  const totalBytes = residuos.reduce((acc, r) => acc + (r.tamanhoBytes || 0), 0);
  return {
    ok: true,
    saudeGeral: (residuos.length === 0 && alertasJson.length === 0) ? 'limpo' : 'residuos_encontrados',
    totalResiduosSeguros: residuos.length,
    totalBytesRecuperaveis: totalBytes,
    alertasIntegridadeJson: alertasJson,
    residuos,
    protecaoCanonicaAtiva: true,
    mensagemAmigavel: residuos.length === 0
      ? 'Sistema limpo! Nenhum resíduo temporário causando lentidão foi encontrado.'
      : `Encontrados ${residuos.length} resíduo(s) temporário(s) seguro(s) para limpeza (${(totalBytes / 1024).toFixed(1)} KB). Suas memórias e históricos estão 100% protegidos.`
  };
}

function limparResiduosSeguros({ confirmado = false, solicitante = 'usuario', idadeAnexoMs = IDADE_ANEXO_EXPIRADO_MS } = {}) {
  if (confirmado !== true) {
    return {
      ok: false,
      requerConfirmacao: true,
      erro: 'Confirmação explícita (confirmado: true) obrigatória antes de remover resíduos.'
    };
  }

  const diag = diagnosticarResiduos({ idadeAnexoMs });
  const removidos = [];
  const ignorados = [];

  for (const item of diag.residuos) {
    const abs = path.resolve(RAIZ, item.caminhoRelativo);
    if (!abs.startsWith(RAIZ) || ehProtegido(abs) || !item.seguroParaLimpar) {
      ignorados.push({ caminho: item.caminhoRelativo, motivo: 'protegido_constitucionalmente' });
      continue;
    }
    try {
      if (fs.existsSync(abs)) {
        if (item.ehDiretorio) fs.rmSync(abs, { recursive: true, force: true });
        else fs.unlinkSync(abs);
        removidos.push(item);
      }
    } catch (e) {
      ignorados.push({ caminho: item.caminhoRelativo, motivo: e.message });
    }
  }

  if (!fs.existsSync(DIR_DADOS)) fs.mkdirSync(DIR_DADOS, { recursive: true });
  const registroLog = {
    em: new Date().toISOString(),
    solicitante,
    totalRemovidos: removidos.length,
    bytesLiberados: removidos.reduce((a, r) => a + (r.tamanhoBytes || 0), 0),
    removidos: removidos.map(r => r.caminhoRelativo),
    protecaoCanonicaPreservada: true
  };
  try {
    fs.appendFileSync(LOG_LIMPEZAS, JSON.stringify(registroLog) + '\n', 'utf8');
  } catch (_) {}

  return {
    ok: true,
    totalRemovidos: removidos.length,
    bytesLiberados: registroLog.bytesLiberados,
    removidos,
    ignorados,
    mensagemAmigavel: removidos.length > 0
      ? `Limpeza concluída com segurança: ${removidos.length} resíduo(s) removido(s). Memórias canônicas e históricos 100% intactos.`
      : 'Nenhum resíduo temporário precisava ser removido.'
  };
}

module.exports = {
  ehProtegido,
  diagnosticarResiduos,
  limparResiduosSeguros
};
