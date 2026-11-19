#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
LEITOR MULTIMODAL — CAMADA LEVE 24/7 (`leitor_multimodal.py`)
Custo R$ 0,00 | Zero APIs pagas | Somente leitura | Compatível com PC e S23 Ultra (Termux)

Suporta de forma real e determinística:
- PDF (pymupdf4llm -> fitz -> pypdf) com marcação [Página N] e detecção honesta de página escaneada.
- DOCX (python-docx -> parser nativo zipfile + XML) preservando títulos, parágrafos e tabelas.
- XLSX (openpyxl -> parser nativo zipfile + XML) com cálculos matemáticos determinísticos.
- CSV (csv nativo) com esquema, contagem, valores ausentes, soma, média, mín e máx.
- TXT, MD, HTML, JSON preservando estrutura.
- ZIP com árvore de arquivos, bloqueio de path traversal, proteção contra ZIP bomb e detecção de executáveis.
"""

import csv
import hashlib
import html
import io
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from datetime import datetime

MAX_CHUNK_CHARS = 3500
MAX_ZIP_UNCOMPRESSED_BYTES = 100 * 1024 * 1024  # 100 MB
MAX_ZIP_RATIO = 100.0
EXTENSOES_EXECUTAVEIS = {
    ".exe", ".bat", ".cmd", ".ps1", ".sh", ".msi", ".dll", ".vbs", ".js", ".com", ".scr", ".apk"
}


def sha256_arquivo(caminho: str) -> str:
    h = hashlib.sha256()
    with open(caminho, "rb") as f:
        for bloco in iter(lambda: f.read(65536), b""):
            h.update(bloco)
    return h.hexdigest()


def criar_chunks(blocos, limite_chars=MAX_CHUNK_CHARS):
    chunks = []
    atual = []
    tamanho = 0
    idx = 1
    for b in blocos:
        texto = str(b or "").strip()
        if not texto:
            continue
        if tamanho + len(texto) + 2 > limite_chars and atual:
            chunks.append({"chunk": idx, "conteudo": "\n\n".join(atual)})
            idx += 1
            atual = [texto]
            tamanho = len(texto)
        else:
            atual.append(texto)
            tamanho += len(texto) + 2
    if atual:
        chunks.append({"chunk": idx, "conteudo": "\n\n".join(atual)})
    return chunks


def ler_pdf(caminho: str):
    paginas = []
    paginas_escaneadas = []
    motor = None

    # 1. Tenta pymupdf4llm / fitz se instalados
    try:
        import fitz  # type: ignore
        motor = "PyMuPDF (fitz)"
        doc = fitz.open(caminho)
        for i, page in enumerate(doc, start=1):
            txt = (page.get_text("text") or "").strip()
            if len(txt) < 12:
                paginas_escaneadas.append(i)
                paginas.append({
                    "pagina": i,
                    "escaneada": True,
                    "texto": f"[Página {i}: imagem escaneada — requer OCR/Visão]"
                })
            else:
                paginas.append({
                    "pagina": i,
                    "escaneada": False,
                    "texto": f"[Página {i}]\n{txt}"
                })
        doc.close()
    except Exception:
        # 2. Fallback real: pypdf (já instalado no PC e leve no Android)
        try:
            from pypdf import PdfReader  # type: ignore
            motor = "pypdf"
            reader = PdfReader(caminho)
            for i, page in enumerate(reader.pages, start=1):
                txt = (page.extract_text() or "").strip()
                if len(txt) < 12:
                    paginas_escaneadas.append(i)
                    paginas.append({
                        "pagina": i,
                        "escaneada": True,
                        "texto": f"[Página {i}: imagem escaneada — requer OCR/Visão]"
                    })
                else:
                    paginas.append({
                        "pagina": i,
                        "escaneada": False,
                        "texto": f"[Página {i}]\n{txt}"
                    })
        except Exception as e:
            return {
                "ok": False,
                "erro": f"Nenhum motor PDF disponível (PyMuPDF/pypdf) ou arquivo inválido: {e}",
                "requerOcr": False
            }

    blocos = [p["texto"] for p in paginas]
    chunks = criar_chunks(blocos)
    return {
        "ok": True,
        "formato": "pdf",
        "motor": motor,
        "totalPaginas": len(paginas),
        "paginasEscaneadas": paginas_escaneadas,
        "requerOcr": len(paginas_escaneadas) > 0,
        "paginas": paginas,
        "chunks": chunks,
        "conteudoEstruturado": "\n\n".join(blocos)
    }


def ler_docx(caminho: str):
    blocos = []
    tabelas_extraidas = []
    motor = None

    try:
        import docx  # type: ignore
        motor = "python-docx"
        doc = docx.Document(caminho)
        for p in doc.paragraphs:
            t = p.text.strip()
            if not t:
                continue
            estilo = (p.style.name or "") if p.style else ""
            if estilo.lower().startswith("heading"):
                blocos.append(f"## {t}")
            else:
                blocos.append(t)
        for t_idx, tb in enumerate(doc.tables, start=1):
            linhas_tb = []
            for row in tb.rows:
                linhas_tb.append([c.text.strip() for c in row.cells])
            tabelas_extraidas.append({"tabela": t_idx, "linhas": linhas_tb})
            blocos.append(f"[Tabela {t_idx}]\n" + "\n".join(" | ".join(r) for r in linhas_tb))
    except Exception:
        # Fallback 100% nativo via zipfile + XML (preserva títulos, parágrafos e tabelas na ordem real)
        motor = "python-stdlib-ooxml"
        ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
        with zipfile.ZipFile(caminho, "r") as z:
            if "word/document.xml" not in z.namelist():
                return {"ok": False, "erro": "Arquivo DOCX inválido: word/document.xml ausente."}
            xml_bytes = z.read("word/document.xml")
        root = ET.fromstring(xml_bytes)
        body = root.find("w:body", ns)
        if body is None:
            return {"ok": False, "erro": "Corpo XML do DOCX não encontrado."}
        t_idx = 0
        for child in body:
            tag = child.tag.split("}")[-1]
            if tag == "p":
                textos = [t.text for t in child.findall(".//w:t", ns) if t.text]
                linha = "".join(textos).strip()
                if not linha:
                    continue
                pstyle = child.find("./w:pPr/w:pStyle", ns)
                val = pstyle.attrib.get(f"{{{ns['w']}}}val", "") if pstyle is not None else ""
                if val.lower().startswith(("heading", "titulo", "title")):
                    blocos.append(f"## {linha}")
                else:
                    blocos.append(linha)
            elif tag == "tbl":
                t_idx += 1
                linhas_tb = []
                for tr in child.findall("./w:tr", ns):
                    celulas = []
                    for tc in tr.findall("./w:tc", ns):
                        ctext = "".join(t.text for t in tc.findall(".//w:t", ns) if t.text).strip()
                        celulas.append(ctext)
                    linhas_tb.append(celulas)
                tabelas_extraidas.append({"tabela": t_idx, "linhas": linhas_tb})
                blocos.append(f"[Tabela {t_idx}]\n" + "\n".join(" | ".join(r) for r in linhas_tb))

    chunks = criar_chunks(blocos)
    return {
        "ok": True,
        "formato": "docx",
        "motor": motor,
        "totalPaginas": 1,
        "totalTabelas": len(tabelas_extraidas),
        "tabelas": tabelas_extraidas,
        "chunks": chunks,
        "conteudoEstruturado": "\n\n".join(blocos)
    }


def _converter_numero(v):
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        return float(v)
    s = str(v or "").strip()
    if not s:
        return None
    s = s.replace("R$", "").replace("US$", "").replace("$", "").replace("%", "").strip()
    if "," in s and "." in s:
        if s.rfind(",") > s.rfind("."):
            s = s.replace(".", "").replace(",", ".")
        else:
            s = s.replace(",", "")
    elif "," in s:
        s = s.replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return None


def calcular_estatisticas_tabela(cabecalhos, linhas, origem_arquivo, aba="padrao", formulas=None):
    esquema = {}
    erros_leitura = []
    total_linhas = len(linhas)
    for col_idx, col in enumerate(cabecalhos):
        nome_col = str(col or f"col_{col_idx + 1}").strip()
        valores_brutos = [row[col_idx] if col_idx < len(row) else "" for row in linhas]
        ausentes = sum(1 for v in valores_brutos if v is None or str(v).strip() == "")
        nums = []
        for v in valores_brutos:
            n = _converter_numero(v)
            if n is not None:
                nums.append(n)
        nao_vazios = total_linhas - ausentes
        if nao_vazios > 0 and len(nums) == nao_vazios:
            soma = round(sum(nums), 6)
            media = round(soma / len(nums), 6)
            esquema[nome_col] = {
                "tipo": "numerico",
                "ausentes": ausentes,
                "quantidadeValida": len(nums),
                "soma": soma,
                "media": media,
                "min": round(min(nums), 6),
                "max": round(max(nums), 6),
                "precisao": "6 casas decimais (float64 determinístico)",
                "origem": {"arquivo": os.path.basename(origem_arquivo), "aba": aba, "coluna": nome_col}
            }
        else:
            distintos = len({str(v).strip() for v in valores_brutos if v is not None and str(v).strip() != ""})
            esquema[nome_col] = {
                "tipo": "texto",
                "ausentes": ausentes,
                "valoresDistintos": distintos,
                "origem": {"arquivo": os.path.basename(origem_arquivo), "aba": aba, "coluna": nome_col}
            }

    return {
        "aba": aba,
        "colunas": cabecalhos,
        "totalLinhas": total_linhas,
        "esquemaEEstatisticas": esquema,
        "formulasEncontradas": formulas or [],
        "errosLeitura": erros_leitura,
        "metodoCalculo": "Motor determinístico Python (zero cálculo mental por LLM)"
    }


def ler_csv(caminho: str):
    with open(caminho, "r", encoding="utf-8-sig", errors="replace") as f:
        amostra = f.read(4096)
        f.seek(0)
        sep = ";" if amostra.count(";") > amostra.count(",") else ","
        leitor = list(csv.reader(f, delimiter=sep))

    if not leitor:
        return {"ok": False, "erro": "CSV vazio."}
    cabecalhos = [c.strip() for c in leitor[0]]
    linhas = [r for r in leitor[1:] if any(str(x).strip() for x in r)]
    stats = calcular_estatisticas_tabela(cabecalhos, linhas, caminho, aba="csv")

    resumo_linhas = [
        f"Planilha CSV: {os.path.basename(caminho)} | Separador: '{sep}' | Linhas: {stats['totalLinhas']} | Colunas: {', '.join(cabecalhos)}"
    ]
    for col, info in stats["esquemaEEstatisticas"].items():
        if info["tipo"] == "numerico":
            resumo_linhas.append(
                f"- {col} (numérico): soma={info['soma']}, média={info['media']}, mín={info['min']}, máx={info['max']}, ausentes={info['ausentes']}"
            )
        else:
            resumo_linhas.append(
                f"- {col} (texto): distintos={info['valoresDistintos']}, ausentes={info['ausentes']}"
            )

    return {
        "ok": True,
        "formato": "csv",
        "motor": "python-csv-deterministico",
        "totalPaginas": 1,
        "abas": [stats],
        "conteudoEstruturado": "\n".join(resumo_linhas),
        "chunks": criar_chunks(["\n".join(resumo_linhas)])
    }


def _col_para_indice(ref_celula: str) -> int:
    letras = "".join(ch for ch in ref_celula if ch.isalpha()).upper()
    idx = 0
    for ch in letras:
        idx = idx * 26 + (ord(ch) - ord("A") + 1)
    return max(0, idx - 1)


def ler_xlsx(caminho: str):
    abas_resultado = []
    motor = None

    try:
        import openpyxl  # type: ignore
        motor = "openpyxl"
        wb = openpyxl.load_workbook(caminho, data_only=True)
        for nome_aba in wb.sheetnames:
            ws = wb[nome_aba]
            todas = list(ws.iter_rows(values_only=True))
            if not todas:
                continue
            cabecalhos = [str(c if c is not None else f"col_{i+1}").strip() for i, c in enumerate(todas[0])]
            linhas = [list(r) for r in todas[1:] if any(x is not None and str(x).strip() != "" for x in r)]
            abas_resultado.append(calcular_estatisticas_tabela(cabecalhos, linhas, caminho, aba=nome_aba))
    except Exception:
        # Fallback 100% nativo via zipfile + XML OOXML (zero dependências externas)
        motor = "python-stdlib-xlsx-xml"
        ns_main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
        with zipfile.ZipFile(caminho, "r") as z:
            nomes_zip = set(z.namelist())
            shared_strings = []
            if "xl/sharedStrings.xml" in nomes_zip:
                ss_root = ET.fromstring(z.read("xl/sharedStrings.xml"))
                for si in ss_root.findall(f"{{{ns_main}}}si"):
                    texto_si = "".join(t.text or "" for t in si.findall(f".//{{{ns_main}}}t"))
                    shared_strings.append(texto_si)

            nomes_abas = []
            if "xl/workbook.xml" in nomes_zip:
                wb_root = ET.fromstring(z.read("xl/workbook.xml"))
                for sh in wb_root.findall(f".//{{{ns_main}}}sheet"):
                    nomes_abas.append(sh.attrib.get("name", "Sheet1"))

            sheet_files = sorted(
                [n for n in nomes_zip if re.match(r"^xl/worksheets/sheet\d+\.xml$", n)],
                key=lambda s: int(re.search(r"(\d+)", s).group(1))
            )
            for idx_sh, sh_file in enumerate(sheet_files):
                nome_aba = nomes_abas[idx_sh] if idx_sh < len(nomes_abas) else f"Sheet{idx_sh + 1}"
                sh_root = ET.fromstring(z.read(sh_file))
                linhas_matriz = []
                formulas = []
                for row in sh_root.findall(f".//{{{ns_main}}}sheetData/{{{ns_main}}}row"):
                    linha_dict = {}
                    max_col = -1
                    for c in row.findall(f"{{{ns_main}}}c"):
                        ref = c.attrib.get("r", "")
                        col_i = _col_para_indice(ref) if ref else (max_col + 1)
                        max_col = max(max_col, col_i)
                        tipo_c = c.attrib.get("t", "")
                        f_el = c.find(f"{{{ns_main}}}f")
                        if f_el is not None and f_el.text:
                            formulas.append({"celula": ref, "formula": f_el.text})
                        v_el = c.find(f"{{{ns_main}}}v")
                        is_el = c.find(f"{{{ns_main}}}is")
                        val = ""
                        if tipo_c == "s" and v_el is not None and v_el.text is not None:
                            s_idx = int(v_el.text)
                            val = shared_strings[s_idx] if s_idx < len(shared_strings) else ""
                        elif tipo_c == "inlineStr" and is_el is not None:
                            val = "".join(t.text or "" for t in is_el.findall(f".//{{{ns_main}}}t"))
                        elif v_el is not None and v_el.text is not None:
                            val = v_el.text
                        linha_dict[col_i] = val
                    if max_col >= 0:
                        linha_arr = [linha_dict.get(i, "") for i in range(max_col + 1)]
                        if any(str(x).strip() for x in linha_arr):
                            linhas_matriz.append(linha_arr)

                if linhas_matriz:
                    cabecalhos = [str(x or f"col_{i+1}").strip() for i, x in enumerate(linhas_matriz[0])]
                    linhas = linhas_matriz[1:]
                    abas_resultado.append(
                        calcular_estatisticas_tabela(cabecalhos, linhas, caminho, aba=nome_aba, formulas=formulas)
                    )

    if not abas_resultado:
        return {"ok": False, "erro": "Nenhuma aba com dados encontrada no XLSX."}

    resumo = []
    for st in abas_resultado:
        resumo.append(f"[Aba: {st['aba']}] Linhas: {st['totalLinhas']} | Colunas: {', '.join(st['colunas'])}")
        for col, info in st["esquemaEEstatisticas"].items():
            if info["tipo"] == "numerico":
                resumo.append(
                    f"- {col} (numérico): soma={info['soma']}, média={info['media']}, mín={info['min']}, máx={info['max']}, ausentes={info['ausentes']}"
                )
            else:
                resumo.append(f"- {col} (texto): distintos={info['valoresDistintos']}, ausentes={info['ausentes']}")

    return {
        "ok": True,
        "formato": "xlsx",
        "motor": motor,
        "totalPaginas": len(abas_resultado),
        "abas": abas_resultado,
        "conteudoEstruturado": "\n".join(resumo),
        "chunks": criar_chunks(["\n".join(resumo)])
    }


def ler_zip_seguro(caminho: str):
    arvore = []
    bloqueios = []
    executaveis = []
    total_descomprimido = 0

    with zipfile.ZipFile(caminho, "r") as z:
        for info in z.infolist():
            nome = info.filename
            # Proteção contra path traversal
            norm = os.path.normpath(nome).replace("\\", "/")
            if nome.startswith(("/", "\\")) or norm.startswith("..") or "/../" in f"/{norm}/" or ":" in nome:
                bloqueios.append({"arquivo": nome, "motivo": "path_traversal_bloqueado"})
                continue

            total_descomprimido += info.file_size
            ratio = (info.file_size / info.compress_size) if info.compress_size > 0 else 0.0
            if ratio > MAX_ZIP_RATIO or total_descomprimido > MAX_ZIP_UNCOMPRESSED_BYTES:
                bloqueios.append({
                    "arquivo": nome,
                    "motivo": f"zip_bomb_suspeito (ratio={ratio:.1f}x, total={total_descomprimido} bytes)"
                })
                continue

            ext = os.path.splitext(nome)[1].lower()
            eh_exec = ext in EXTENSOES_EXECUTAVEIS
            if eh_exec:
                executaveis.append(nome)

            arvore.append({
                "caminho": nome,
                "tamanhoBytes": info.file_size,
                "comprimidoBytes": info.compress_size,
                "diretorio": info.is_dir(),
                "executavel": eh_exec
            })

    resumo = [
        f"Arquivo ZIP (somente leitura, sem extração automática): {os.path.basename(caminho)}",
        f"Total de entradas válidas: {len(arvore)} | Bloqueios de segurança: {len(bloqueios)} | Executáveis sinalizados: {len(executaveis)}"
    ]
    for item in arvore[:120]:
        flag = " [EXECUTÁVEL - NÃO EXECUTADO]" if item["executavel"] else ""
        resumo.append(f"- {item['caminho']} ({item['tamanhoBytes']} bytes){flag}")
    if bloqueios:
        resumo.append("ALERTAS DE SEGURANÇA BLOQUEADOS:")
        for b in bloqueios:
            resumo.append(f"- BLOQUEADO: {b['arquivo']} ({b['motivo']})")

    return {
        "ok": True,
        "formato": "zip",
        "motor": "python-zipfile-somente-leitura",
        "totalPaginas": 1,
        "arvore": arvore,
        "bloqueiosSeguranca": bloqueios,
        "executaveisSinalizados": executaveis,
        "conteudoEstruturado": "\n".join(resumo),
        "chunks": criar_chunks(["\n".join(resumo)])
    }


def ler_texto_estruturado(caminho: str, ext: str):
    with open(caminho, "r", encoding="utf-8-sig", errors="replace") as f:
        bruto = f.read()

    if ext in (".html", ".htm"):
        limpo = re.sub(r"<script[\s\S]*?</script>", " ", bruto, flags=re.IGNORECASE)
        limpo = re.sub(r"<style[\s\S]*?</style>", " ", limpo, flags=re.IGNORECASE)
        limpo = re.sub(r"<[^>]+>", " ", limpo)
        limpo = html.unescape(re.sub(r"\s+", " ", limpo)).strip()
        conteudo = limpo
    else:
        conteudo = bruto.strip()

    chunks = criar_chunks([conteudo])
    return {
        "ok": True,
        "formato": ext.lstrip("."),
        "motor": "python-texto-nativo",
        "totalPaginas": 1,
        "totalCaracteres": len(conteudo),
        "chunks": chunks,
        "conteudoEstruturado": conteudo
    }


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"ok": False, "erro": "Uso: python leitor_multimodal.py <caminho_arquivo>"}, ensure_ascii=False))
        sys.exit(1)

    caminho = sys.argv[1]
    if not os.path.isfile(caminho):
        print(json.dumps({"ok": False, "erro": f"Arquivo não encontrado: {caminho}"}, ensure_ascii=False))
        sys.exit(1)

    ext = os.path.splitext(caminho)[1].lower()
    tamanho = os.path.getsize(caminho)
    digest = sha256_arquivo(caminho)

    try:
        if ext == ".pdf":
            res = ler_pdf(caminho)
        elif ext == ".docx":
            res = ler_docx(caminho)
        elif ext == ".xlsx":
            res = ler_xlsx(caminho)
        elif ext == ".csv":
            res = ler_csv(caminho)
        elif ext == ".zip":
            res = ler_zip_seguro(caminho)
        elif ext in (".txt", ".md", ".html", ".htm", ".json", ".js", ".py"):
            res = ler_texto_estruturado(caminho, ext)
        elif ext in (".jpg", ".jpeg", ".png", ".webp"):
            res = {
                "ok": True,
                "formato": ext.lstrip("."),
                "motor": "camada-leve-metadados-imagem",
                "totalPaginas": 1,
                "requerVisao": True,
                "conteudoEstruturado": f"[Imagem recebida: {os.path.basename(caminho)} ({tamanho} bytes) — encaminhar ao worker visual sob demanda]"
            }
        else:
            res = {"ok": False, "erro": f"Formato não suportado pela camada leve: {ext}"}
    except Exception as e:
        res = {"ok": False, "erro": f"Falha real ao processar arquivo {ext}: {e}"}

    res["arquivo"] = os.path.basename(caminho)
    res["extensao"] = ext
    res["tamanhoBytes"] = tamanho
    res["sha256"] = digest
    res["processadoEm"] = datetime.utcnow().isoformat() + "Z"

    sys.stdout.reconfigure(encoding="utf-8")
    print(json.dumps(res, ensure_ascii=False))


if __name__ == "__main__":
    main()
