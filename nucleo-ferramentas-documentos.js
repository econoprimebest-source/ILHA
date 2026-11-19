'use strict';

/**
 * ============================================================================
 * NÚCLEO DE DOCUMENTOS, PLANILHAS E DADOS (`nucleo-ferramentas-documentos.js`)
 * ============================================================================
 * 100% Node.js nativo (zero dependências externas, custo R$ 0,00, pronto para
 * Termux Android no Galaxy S23 Ultra e Galaxy Z Fold 2).
 *
 * Suporta leitura e análise determinística real de:
 * - TXT, MD, CSV, HTML, JSON (extração de texto, tabelas HTML/CSV, estatísticas)
 * Reporta de forma honesta ausência de binários externos (pdftotext, tesseract,
 * python-docx/openpyxl) para PDF binário, DOCX, XLSX ou OCR óptico.
 * ============================================================================
 */

const fs = require('fs');
const path = require('path');

const RAIZ = __dirname;

function resolverArquivoLocalSeguro(caminhoRelativo) {
  const bruto = String(caminhoRelativo || '').trim();
  if (!bruto || bruto.includes('\0') || bruto.includes('..')) {
    throw new Error('Caminho inválido ou tentativa de path traversal bloqueada.');
  }
  const resolvido = path.resolve(RAIZ, bruto);
  const raizSep = RAIZ.endsWith(path.sep) ? RAIZ : RAIZ + path.sep;
  if (resolvido !== RAIZ && !resolvido.startsWith(raizSep)) {
    throw new Error('Acesso fora do diretório autorizado bloqueado.');
  }
  return resolvido;
}

/**
 * Parser CSV determinístico (suporta vírgula ou ponto-e-vírgula e aspas).
 */
function parsearCsvTexto(conteudoCsv, separadorExplicito = null) {
  const linhasBrutas = String(conteudoCsv || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter(l => l.trim().length > 0);

  if (linhasBrutas.length === 0) {
    return { separador: ',', cabecalhos: [], linhas: [] };
  }

  const primeira = linhasBrutas[0];
  const sep = separadorExplicito || ((primeira.split(';').length > primeira.split(',').length) ? ';' : ',');

  function dividirLinha(linha) {
    const campos = [];
    let atual = '';
    let emAspas = false;
    for (let i = 0; i < linha.length; i++) {
      const ch = linha[i];
      if (ch === '"') {
        if (emAspas && linha[i + 1] === '"') {
          atual += '"';
          i++;
        } else {
          emAspas = !emAspas;
        }
      } else if (ch === sep && !emAspas) {
        campos.push(atual.trim());
        atual = '';
      } else {
        atual += ch;
      }
    }
    campos.push(atual.trim());
    return campos;
  }

  const cabecalhos = dividirLinha(primeira);
  const linhas = [];
  for (let i = 1; i < linhasBrutas.length; i++) {
    const vals = dividirLinha(linhasBrutas[i]);
    const obj = {};
    for (let c = 0; c < cabecalhos.length; c++) {
      obj[cabecalhos[c] || `col_${c + 1}`] = vals[c] !== undefined ? vals[c] : '';
    }
    linhas.push(obj);
  }

  return { separador: sep, cabecalhos, linhas };
}

/**
 * Extrai tabelas e texto limpo de HTML sem dependências externas.
 */
function extrairTextoETabelasHtml(html) {
  const bruto = String(html || '');
  const semScripts = bruto
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');

  const tabelas = [];
  const matchesTabela = semScripts.match(/<table[\s\S]*?<\/table>/gi) || [];
  for (const tab of matchesTabela) {
    const linhasTab = [];
    const trs = tab.match(/<tr[\s\S]*?<\/tr>/gi) || [];
    for (const tr of trs) {
      const celulas = (tr.match(/<t[hd][^>]*>[\s\S]*?<\/t[hd]>/gi) || [])
        .map(c => c.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      if (celulas.length > 0) linhasTab.push(celulas);
    }
    if (linhasTab.length > 0) tabelas.push(linhasTab);
  }

  const textoLimpo = semScripts
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();

  return { textoLimpo, tabelas };
}

/**
 * Lê e analisa documentos locais (TXT, MD, CSV, HTML, JSON) com envelope anti-alucinação.
 * Para PDF, DOCX, XLSX ou imagem (OCR), informa honestamente a dependência ausente.
 */
function lerDocumentoEstruturado(entrada = {}) {
  let conteudo = typeof entrada.conteudo === 'string' ? entrada.conteudo : null;
  let formato = String(entrada.formato || '').toLowerCase().replace(/^\./, '').trim();
  let fonteArquivo = null;

  if (!conteudo && entrada.arquivo) {
    const caminhoAbs = resolverArquivoLocalSeguro(entrada.arquivo);
    if (!fs.existsSync(caminhoAbs)) {
      return {
        ok: false,
        erro: `Arquivo "${entrada.arquivo}" não encontrado.`,
        dadoRecebido: entrada,
        dadoEncontradoEmFonte: null,
        resultadoCalculado: null,
        inferencia: null,
        hipotese: [],
        informacaoNaoVerificada: [],
        operacaoNaoExecutada: `Leitura abortada: arquivo "${entrada.arquivo}" inexistente.`
      };
    }
    formato = formato || path.extname(caminhoAbs).toLowerCase().replace(/^\./, '');
    const stats = fs.statSync(caminhoAbs);
    fonteArquivo = {
      arquivo: path.relative(RAIZ, caminhoAbs).replace(/\\/g, '/'),
      bytes: stats.size,
      extensao: formato || 'desconhecida'
    };

    if (['pdf', 'docx', 'xlsx', 'png', 'jpg', 'jpeg', 'webp'].includes(formato)) {
      const depNecessaria = formato === 'pdf'
        ? 'pdftotext / poppler-utils (ausente no Termux S23/Z Fold hoje)'
        : (formato === 'docx' || formato === 'xlsx'
          ? 'biblioteca Python openpyxl/python-docx ou parser ZIP/XML dedicado'
          : 'tesseract OCR ou motor multimodal Qwen2.5-VL no Z Fold 2');
      return {
        ok: false,
        erro: `Formato binário/visual ".${formato}" requer dependência externa não instalada no runtime Node puro.`,
        dadoRecebido: entrada,
        dadoEncontradoEmFonte: fonteArquivo,
        resultadoCalculado: null,
        inferencia: null,
        hipotese: [],
        informacaoNaoVerificada: [`Conteúdo interno de "${fonteArquivo.arquivo}" não foi lido.`],
        operacaoNaoExecutada: `Extração de ".${formato}" não executada. Dependência ausente: ${depNecessaria}.`
      };
    }

    conteudo = fs.readFileSync(caminhoAbs, 'utf8');
  }

  if (conteudo === null) {
    return {
      ok: false,
      erro: 'Informe "arquivo" ou "conteudo" para leitura estruturada.',
      dadoRecebido: entrada,
      dadoEncontradoEmFonte: null,
      resultadoCalculado: null,
      inferencia: null,
      hipotese: [],
      informacaoNaoVerificada: [],
      operacaoNaoExecutada: 'Nenhuma entrada fornecida.'
    };
  }

  formato = formato || 'txt';
  const totalBytes = Buffer.byteLength(conteudo, 'utf8');
  const linhas = conteudo.split(/\r?\n/);
  const palavras = conteudo.trim() ? conteudo.trim().split(/\s+/).length : 0;

  let detalhesFormato = {};
  if (formato === 'csv') {
    const csv = parsearCsvTexto(conteudo, entrada.separador || null);
    detalhesFormato = {
      tipo: 'csv',
      separador: csv.separador,
      colunas: csv.cabecalhos,
      totalLinhasDados: csv.linhas.length,
      amostraPrimeirasLinhas: csv.linhas.slice(0, 5)
    };
  } else if (formato === 'html' || formato === 'htm') {
    const h = extrairTextoETabelasHtml(conteudo);
    detalhesFormato = {
      tipo: 'html',
      totalTabelasExtraidas: h.tabelas.length,
      tabelas: h.tabelas.slice(0, 3),
      trechoTextoLimpo: h.textoLimpo.slice(0, 600)
    };
  } else if (formato === 'md' || formato === 'markdown') {
    const titulos = linhas.filter(l => /^#{1,6}\s+/.test(l)).map(l => l.trim());
    detalhesFormato = {
      tipo: 'markdown',
      totalTitulos: titulos.length,
      titulos: titulos.slice(0, 20),
      trechoInicial: conteudo.slice(0, 600)
    };
  } else if (formato === 'json') {
    let chavesRaiz = [];
    let validoJson = false;
    try {
      const parsed = JSON.parse(conteudo);
      validoJson = true;
      chavesRaiz = Array.isArray(parsed) ? [`Array(${parsed.length})`] : Object.keys(parsed || {}).slice(0, 25);
    } catch (_) {}
    detalhesFormato = { tipo: 'json', validoJson, chavesRaiz };
  } else {
    detalhesFormato = { tipo: formato, trechoInicial: conteudo.slice(0, 600) };
  }

  return {
    ok: true,
    dadoRecebido: { formato, origem: fonteArquivo ? 'arquivo_local' : 'conteudo_inline' },
    dadoEncontradoEmFonte: fonteArquivo,
    resultadoCalculado: {
      metodo: 'Leitura e parsing determinístico Node.js nativo',
      formato,
      totalBytes,
      totalLinhas: linhas.length,
      totalPalavras: palavras,
      detalhesFormato
    },
    inferencia: `Documento "${fonteArquivo ? fonteArquivo.arquivo : 'inline'}" (${formato.toUpperCase()}) lido com ${linhas.length} linhas e ${palavras} palavras.`,
    hipotese: [],
    informacaoNaoVerificada: [],
    operacaoNaoExecutada: null
  };
}

/**
 * Análise estatística determinística de planilhas CSV (inline ou arquivo local).
 */
function analisarPlanilhaCsv(entrada = {}) {
  let conteudoCsv = typeof entrada.csv === 'string' ? entrada.csv : null;
  let fonteArquivo = null;

  if (!conteudoCsv && entrada.arquivo) {
    const caminhoAbs = resolverArquivoLocalSeguro(entrada.arquivo);
    if (!fs.existsSync(caminhoAbs)) {
      return {
        ok: false,
        erro: `Arquivo CSV "${entrada.arquivo}" não encontrado.`,
        dadoRecebido: entrada,
        dadoEncontradoEmFonte: null,
        resultadoCalculado: null,
        inferencia: null,
        hipotese: [],
        informacaoNaoVerificada: [],
        operacaoNaoExecutada: 'Arquivo CSV inexistente.'
      };
    }
    conteudoCsv = fs.readFileSync(caminhoAbs, 'utf8');
    fonteArquivo = {
      arquivo: path.relative(RAIZ, caminhoAbs).replace(/\\/g, '/'),
      bytes: Buffer.byteLength(conteudoCsv, 'utf8')
    };
  }

  if (!conteudoCsv) {
    return {
      ok: false,
      erro: 'Informe "csv" (string) ou "arquivo" (.csv) para análise estatística.',
      dadoRecebido: entrada,
      dadoEncontradoEmFonte: null,
      resultadoCalculado: null,
      inferencia: null,
      hipotese: [],
      informacaoNaoVerificada: [],
      operacaoNaoExecutada: 'Sem dados CSV fornecidos.'
    };
  }

  const parsed = parsearCsvTexto(conteudoCsv, entrada.separador || null);
  const estatisticasColunas = {};

  for (const col of parsed.cabecalhos) {
    const numeros = [];
    for (const row of parsed.linhas) {
      const bruto = String(row[col] || '').trim().replace(/\s+/g, '');
      if (!bruto) continue;
      // Normaliza vírgula decimal brasileira quando não há ponto de milhar conflitante
      const norm = /^-?\d+,\d+$/.test(bruto) ? bruto.replace(',', '.') : bruto;
      const n = Number(norm);
      if (Number.isFinite(n)) numeros.push(n);
    }
    if (numeros.length > 0) {
      const ordenados = numeros.slice().sort((a, b) => a - b);
      const soma = Number(numeros.reduce((a, b) => a + b, 0).toFixed(4));
      const media = Number((soma / numeros.length).toFixed(4));
      const meio = Math.floor(ordenados.length / 2);
      const mediana = ordenados.length % 2 === 0
        ? Number(((ordenados[meio - 1] + ordenados[meio]) / 2).toFixed(4))
        : ordenados[meio];
      estatisticasColunas[col] = {
        tipo: 'numerica',
        quantidadeValida: numeros.length,
        min: ordenados[0],
        max: ordenados[ordenados.length - 1],
        soma,
        media,
        mediana
      };
    } else {
      const unicos = new Set(parsed.linhas.map(r => String(r[col] || '').trim()).filter(Boolean));
      estatisticasColunas[col] = {
        tipo: 'textual',
        valoresDistintos: unicos.size
      };
    }
  }

  return {
    ok: true,
    dadoRecebido: { origem: fonteArquivo ? 'arquivo_csv' : 'csv_inline', separadorDetectado: parsed.separador },
    dadoEncontradoEmFonte: fonteArquivo,
    resultadoCalculado: {
      metodo: 'Parsing CSV determinístico + estatística descritiva (min, max, soma, média, mediana)',
      colunas: parsed.cabecalhos,
      totalLinhas: parsed.linhas.length,
      estatisticasColunas
    },
    inferencia: `Planilha analisada com ${parsed.linhas.length} linha(s) e ${parsed.cabecalhos.length} coluna(s).`,
    hipotese: [],
    informacaoNaoVerificada: [],
    operacaoNaoExecutada: null
  };
}

module.exports = {
  parsearCsvTexto,
  extrairTextoETabelasHtml,
  lerDocumentoEstruturado,
  analisarPlanilhaCsv
};
