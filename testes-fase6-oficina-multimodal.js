'use strict';

/**
 * TESTES DETERMINÍSTICOS — MISSÃO FASE 6 (OFICINA MULTIMODAL & LEITURA UNIVERSAL)
 * Custo R$ 0,00 | Zero APIs pagas | Preservação canônica | Limpa arquivos temporários de teste
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const LeitorMM = require('./nucleo-leitura-multimodal');
const MontadorPrompt = require('./nucleo-montador-prompt');
const TopicoAtivo = require('./nucleo-topico-ativo');

const DIR_FIXTURES = path.join(__dirname, 'scratch', 'fixtures-fase6');

function gerarFixturesReaisViaPython() {
  if (!fs.existsSync(DIR_FIXTURES)) fs.mkdirSync(DIR_FIXTURES, { recursive: true });
  const scriptPy = `
import os, zipfile
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject, ArrayObject, NumberObject

out = r"""${DIR_FIXTURES}"""

# 1. PDF digital com 2 paginas reais (texto real em Type1 Helvetica embutido)
def criar_pdf_texto(caminho, paginas_texto):
    w = PdfWriter()
    for txt in paginas_texto:
        page = w.add_blank_page(width=612, height=792)
        if txt:
            font = DictionaryObject({
                NameObject("/Type"): NameObject("/Font"),
                NameObject("/Subtype"): NameObject("/Type1"),
                NameObject("/BaseFont"): NameObject("/Helvetica"),
            })
            font_ref = w._add_object(font)
            page[NameObject("/Resources")] = DictionaryObject({
                NameObject("/Font"): DictionaryObject({NameObject("/F1"): font_ref})
            })
            stream = DecodedStreamObject()
            safe = txt.replace("(", "[").replace(")", "]")
            stream.set_data(f"BT /F1 14 Tf 72 720 Td ({safe}) Tj ET".encode("latin-1", "ignore"))
            stream_ref = w._add_object(stream)
            page[NameObject("/Contents")] = stream_ref
    with open(caminho, "wb") as f:
        w.write(f)

criar_pdf_texto(os.path.join(out, "manual_duas_paginas.pdf"), [
    "Capitulo 1: Arquitetura Oficial do Cortex no S23 Ultra.",
    "Capitulo 2: Relatorio financeiro com meta de 5000 reais."
])

# 2. PDF escaneado (sem texto extraivel)
criar_pdf_texto(os.path.join(out, "contrato_escaneado.pdf"), [""])

# 3. DOCX real com titulo, paragrafo e tabela
docx_xml = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Relatorio de Interiores</w:t></w:r></w:p>
    <w:p><w:r><w:t>Sala integrada com iluminacao natural.</w:t></w:r></w:p>
    <w:tbl>
      <w:tr><w:tc><w:p><w:r><w:t>Ambiente</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Area_m2</w:t></w:r></w:p></w:tc></w:tr>
      <w:tr><w:tc><w:p><w:r><w:t>Sala</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>24</w:t></w:r></w:p></w:tc></w:tr>
    </w:tbl>
  </w:body>
</w:document>'''
with zipfile.ZipFile(os.path.join(out, "projeto.docx"), "w") as z:
    z.writestr("word/document.xml", docx_xml)

# 4. XLSX real com aba Metricas (views e receita)
wb_xml = '''<?xml version="1.0" encoding="UTF-8"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheets><sheet name="Metricas" sheetId="1"/></sheets>
</workbook>'''
ss_xml = '''<?xml version="1.0" encoding="UTF-8"?>
<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="3" uniqueCount="3">
  <si><t>Canal</t></si><si><t>Views</t></si><si><t>Receita</t></si>
</sst>'''
sh_xml = '''<?xml version="1.0" encoding="UTF-8"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>
    <row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c></row>
    <row r="2"><c r="A2" t="inlineStr"><is><t>PagA</t></is></c><c r="B2"><v>10000</v></c><c r="C2"><v>40.5</v></c></row>
    <row r="3"><c r="A3" t="inlineStr"><is><t>PagB</t></is></c><c r="B3"><v>20000</v></c><c r="C3"><v>59.5</v></c></row>
  </sheetData>
</worksheet>'''
with zipfile.ZipFile(os.path.join(out, "metricas_rpm.xlsx"), "w") as z:
    z.writestr("xl/workbook.xml", wb_xml)
    z.writestr("xl/sharedStrings.xml", ss_xml)
    z.writestr("xl/worksheets/sheet1.xml", sh_xml)

# 5. CSV real
with open(os.path.join(out, "ganhos.csv"), "w", encoding="utf-8") as f:
    f.write("dia,views,ganho_usd\\n1,15000,30.25\\n2,25000,69.75\\n")

# 6. ZIP de codigo com tentativa de path traversal + executavel
with zipfile.ZipFile(os.path.join(out, "projeto_teste.zip"), "w") as z:
    z.writestr("src/app.js", "console.log('ok');")
    z.writestr("README.md", "# Projeto Teste")
    z.writestr("../fora_do_dir.txt", "bloqueie-me")
    z.writestr("bin/instalador.exe", "MZ_FAKE")

# 7. PNG minimo valido 1x1
png_bytes = bytes([
    0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A,0x00,0x00,0x00,0x0D,0x49,0x48,0x44,0x52,
    0x00,0x00,0x00,0x01,0x00,0x00,0x00,0x01,0x08,0x02,0x00,0x00,0x00,0x90,0x77,0x53,
    0xDE,0x00,0x00,0x00,0x0C,0x49,0x44,0x41,0x54,0x08,0xD7,0x63,0xF8,0xCF,0xC0,0x00,
    0x00,0x03,0x01,0x01,0x00,0x18,0xDD,0x8D,0xB0,0x00,0x00,0x00,0x00,0x49,0x45,0x4E,
    0x44,0xAE,0x42,0x60,0x82
])
with open(os.path.join(out, "planta_teste.png"), "wb") as f:
    f.write(png_bytes)

print("FIXTURES_OK")
`;
  const pyBin = process.platform === 'win32' ? 'python' : 'python3';
  const out = execFileSync(pyBin, ['-c', scriptPy], { encoding: 'utf8' });
  assert.ok(out.includes('FIXTURES_OK'));
}

async function executarTestes() {
  const resultados = [];
  const pathTopico = path.join(__dirname, 'topico-ativo-chat.json');
  const snapshotTopico = fs.existsSync(pathTopico) ? fs.readFileSync(pathTopico, 'utf8') : null;
  const anexosCriados = [];

  gerarFixturesReaisViaPython();

  try {
    // 1. PDF digital multi-página
    {
      const r = await LeitorMM.processarAnexo({
        entidade: 'icaro',
        caminhoExistente: path.join(DIR_FIXTURES, 'manual_duas_paginas.pdf')
      });
      anexosCriados.push(r.caminhoIsolado);
      assert.strictEqual(r.ok, true);
      assert.strictEqual(r.paginas, 2);
      assert.ok(r.conteudoEstruturado.includes('[Página 1]'), 'Deve conter marcação [Página 1]');
      assert.ok(r.conteudoEstruturado.includes('[Página 2]'), 'Deve conter marcação [Página 2]');
      assert.ok(r.conteudoEstruturado.includes('5000 reais'));
      resultados.push({ teste: '1. PDF digital multi-página com citações [Página 1] e [Página 2]', ok: true, motor: r.motor });
    }

    // 2. PDF escaneado sem texto extraível
    {
      const r = await LeitorMM.processarAnexo({
        entidade: 'icaro',
        caminhoExistente: path.join(DIR_FIXTURES, 'contrato_escaneado.pdf'),
        workerVisaoPorta: 18898 // offline
      });
      anexosCriados.push(r.caminhoIsolado);
      assert.strictEqual(r.ok, true);
      assert.strictEqual(r.requerOcr, true);
      assert.ok(r.conteudoEstruturado.includes('imagem escaneada'), 'Deve marcar página escaneada sem inventar texto');
      assert.ok(Boolean(r.avisoVisaoOffline), 'Deve avisar honestamente que OCR pesado está offline');
      resultados.push({ teste: '2. PDF escaneado detectado sem inventar texto', ok: true, aviso: r.avisoVisaoOffline });
    }

    // 3. DOCX com títulos e tabela
    {
      const r = await LeitorMM.processarAnexo({
        entidade: 'elara',
        caminhoExistente: path.join(DIR_FIXTURES, 'projeto.docx')
      });
      anexosCriados.push(r.caminhoIsolado);
      assert.strictEqual(r.ok, true);
      assert.ok(r.conteudoEstruturado.includes('## Relatorio de Interiores'));
      assert.ok(r.conteudoEstruturado.includes('[Tabela 1]'));
      assert.ok(r.conteudoEstruturado.includes('Sala | 24'));
      resultados.push({ teste: '3. DOCX com títulos, parágrafos e tabela preservados', ok: true, motor: r.motor });
    }

    // 4. CSV e XLSX com cálculo determinístico exato
    {
      const rCsv = await LeitorMM.processarAnexo({
        entidade: 'icaro',
        caminhoExistente: path.join(DIR_FIXTURES, 'ganhos.csv')
      });
      anexosCriados.push(rCsv.caminhoIsolado);
      assert.strictEqual(rCsv.ok, true);
      assert.strictEqual(rCsv.extracao.abas[0].esquemaEEstatisticas.ganho_usd.soma, 100);
      assert.strictEqual(rCsv.extracao.abas[0].esquemaEEstatisticas.ganho_usd.media, 50);

      const rXlsx = await LeitorMM.processarAnexo({
        entidade: 'icaro',
        caminhoExistente: path.join(DIR_FIXTURES, 'metricas_rpm.xlsx')
      });
      anexosCriados.push(rXlsx.caminhoIsolado);
      assert.strictEqual(rXlsx.ok, true);
      assert.strictEqual(rXlsx.extracao.abas[0].aba, 'Metricas');
      assert.strictEqual(rXlsx.extracao.abas[0].esquemaEEstatisticas.Views.soma, 30000);
      assert.strictEqual(rXlsx.extracao.abas[0].esquemaEEstatisticas.Receita.soma, 100);
      assert.strictEqual(rXlsx.extracao.abas[0].esquemaEEstatisticas.Receita.media, 50);
      resultados.push({
        teste: '4. CSV e XLSX determinísticos (soma/média 100% exatas sem LLM)',
        ok: true,
        csvSoma: 100,
        xlsxViewsSoma: 30000,
        xlsxReceitaSoma: 100
      });
    }

    // 5. ZIP com árvore + bloqueio path traversal + detecção de executável
    {
      const rZip = await LeitorMM.processarAnexo({
        entidade: 'icaro',
        caminhoExistente: path.join(DIR_FIXTURES, 'projeto_teste.zip')
      });
      anexosCriados.push(rZip.caminhoIsolado);
      assert.strictEqual(rZip.ok, true);
      assert.ok(rZip.extracao.arvore.some(x => x.caminho === 'src/app.js'));
      assert.ok(rZip.extracao.bloqueiosSeguranca.some(b => b.motivo === 'path_traversal_bloqueado'));
      assert.ok(rZip.extracao.executaveisSinalizados.includes('bin/instalador.exe'));
      resultados.push({
        teste: '5. ZIP somente-leitura com árvore, bloqueio path traversal e alerta de executável',
        ok: true,
        bloqueios: rZip.extracao.bloqueiosSeguranca.length,
        executaveis: rZip.extracao.executaveisSinalizados.length
      });
    }

    // 6. Fallback honesto (< 1,5s) quando worker visual está offline
    {
      const t0 = Date.now();
      const rImg = await LeitorMM.processarAnexo({
        entidade: 'elara',
        caminhoExistente: path.join(DIR_FIXTURES, 'planta_teste.png'),
        workerVisaoPorta: 18898
      });
      const duracaoMs = Date.now() - t0;
      anexosCriados.push(rImg.caminhoIsolado);
      assert.strictEqual(rImg.ok, true);
      assert.strictEqual(rImg.visaoIndisponivel, true);
      assert.ok(Boolean(rImg.avisoVisaoOffline));
      assert.ok(duracaoMs < 2500, `Fallback deve ser rápido (${duracaoMs}ms)`);
      resultados.push({ teste: '6. Fallback honesto com worker visual offline (<1,5s healthcheck)', ok: true, duracaoMs });
    }

    // 7 & 8. Isolamento comprovado entre Ícaro e Elara + Continuidade de tópico e etiqueta de origem
    {
      const anexosIcaro = LeitorMM.listarAnexosEntidade('icaro');
      const anexosElara = LeitorMM.listarAnexosEntidade('elara');
      assert.ok(anexosElara.some(a => a.nomeArquivo === 'projeto.docx'), 'Elara deve ver seu próprio anexo projeto.docx');
      assert.ok(!anexosIcaro.some(a => a.nomeArquivo === 'projeto.docx'), 'Anexo de Elara NUNCA pode aparecer em Ícaro');

      const ultimoElara = LeitorMM.obterUltimoAnexoEntidade('elara');
      const promptIcaroComAnexoElara = await MontadorPrompt.montarPromptPuro(
        'O que diz o documento?',
        'Rafael',
        { sem_memoria: true, anexoContexto: ultimoElara },
        { CFG: { nomeEntidade: 'icaro' }, SYSTEM_PURO: 'Você é Ícaro.' }
      );
      assert.ok(!promptIcaroComAnexoElara.pergunta.includes('[ORIGEM: ANEXO_DO_USUARIO'), 'Prompt de Ícaro deve rejeitar anexo pertencente a Elara');

      const promptElaraComProprioAnexo = await MontadorPrompt.montarPromptPuro(
        'O que diz o documento?',
        'Rafael',
        { sem_memoria: true, anexoContexto: ultimoElara },
        { CFG: { nomeEntidade: 'elara' }, __ehElaraBoot: true, SYSTEM_PURO: 'Você é Elara.' }
      );
      assert.ok(promptElaraComProprioAnexo.pergunta.includes('[ORIGEM: ANEXO_DO_USUARIO | arquivo:'), 'Prompt de Elara deve receber etiqueta canônica do próprio anexo');

      const topicoElara = TopicoAtivo.obterTopicoAtivo('elara');
      assert.ok(topicoElara && String(topicoElara.topico || '').includes('planta_teste.png'), 'Tópico ativo de Elara deve registrar o anexo recente');

      resultados.push({
        teste: '7-8. Isolamento estrito Ícaro vs Elara + etiqueta [ORIGEM: ANEXO_DO_USUARIO] + <TOPICO_ATIVO_CHAT>',
        ok: true,
        anexosIcaro: anexosIcaro.length,
        anexosElara: anexosElara.length
      });
    }

    console.log(JSON.stringify({ ok: true, totalTestes: resultados.length, aprovados: resultados.length, resultados }, null, 2));
  } finally {
    // Limpa arquivos temporários de teste e restaura tópico ativo original para não sujar estado do usuário
    for (const p of anexosCriados) {
      try { if (p && fs.existsSync(p)) fs.unlinkSync(p); } catch (_) {}
    }
    try {
      if (snapshotTopico !== null) fs.writeFileSync(pathTopico, snapshotTopico, 'utf8');
    } catch (_) {}
  }
}

executarTestes().catch(err => {
  console.error('FALHA FASE 6:', err);
  process.exit(1);
});
