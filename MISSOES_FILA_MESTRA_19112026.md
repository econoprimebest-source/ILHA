# FILA MESTRA DE MISSÕES — CÓRTEX / ÍCARO / ELARA
**Data de registro:** 19/11/2026  
**Local:** `C:\Users\Rafael\ilha\MISSOES_FILA_MESTRA_19112026.md`  
**Objetivo:** Preservar integralmente as missões solicitadas por Rafael contra reinicializações do PC, harmonizar a arquitetura e registrar o progresso verificável etapa por etapa.

---

## REGRAS CONSTITUCIONAIS COMUNS A TODAS AS MISSÕES
- **Custo financeiro:** R$ 0,00 (proibido DeepSeek, Groq, OpenAI ou qualquer API paga).
- **Produção intocada:** Nenhum deploy no S23 Ultra, Z Fold 2 ou Google Cloud, nenhum reinício de serviços, nenhum commit/push sem autorização expressa.
- **Preservação canônica:** Nunca alterar `memoria-v2.json`, `memoria-elara.json`, `self-model.json`, `self-model-elara.json`, históricos de pesquisa/pensamento, `<TOPICO_ATIVO_CHAT>` ou a blindagem da Fase 5.
- **Arquitetura oficial:** S23 Ultra é o núcleo principal; Z Fold 2 é nó complementar (nunca armazena cópias de Ícaro/Elara ou memórias canônicas); PC é ambiente de desenvolvimento/testes e worker estritamente **opcional** (nunca dependência operacional diária).
- **Honestidade técnica:** Nunca simular leitura, OCR, visão ou geração de imagem. Diferenciar sempre: Descoberta / Implementada / Executável / Integrada / Validada / Operacional / Indisponível.

---

## ORDEM UNIFICADA DE EXECUÇÃO

### BLOCO 1 (Prioridade 1 — Retomar e Concluir): MISSÃO DE EVOLUÇÃO — CÓRTEX MÓVEL DISTRIBUÍDO (S23 ULTRA + Z FOLD 2)
**Status ao registrar:** Em andamento (~50% — 4 módulos base criados, faltando backups, integração cognitiva, testes essenciais e 7 relatórios).

**Escopo preservado:**
1. Arquitetura obrigatória: S23 Ultra (núcleo principal) + Z Fold 2 (nó complementar) + zero dependência do PC em produção.
2. **Mapa Vivo de Capacidades** (`nucleo-mapa-capacidades.js`): 9 estados obrigatórios, 17 campos por capacidade, persistência em `dados/mapa-vivo-capacidades.json` e `dados/eventos-capacidades.jsonl`.
3. **Consciência Operacional dos Dois Cérebros**: Ícaro (8793) e Elara (8794) consultam o Mapa Vivo antes de dizer que não conseguem algo, mantendo individualidade e autonomia.
4. **Rede Computacional Distribuída** (`nucleo-rede-distribuida.js` + `worker-zfold-delegado.js`): autenticação HMAC-SHA256, whitelist de tarefas, idempotência, trava térmica/RAM, failover local automático.
5. **Ferramentas Prioritárias** (Documentos, Visão, Áudio, Pesquisa, Dados, Desenvolvimento, Criação) e **Oficina de Ferramentas**.
6. **Validação Essencial (Seção 11)** (`testes-cortex-movel-distribuido.js`).
7. **Entregáveis (Seção 12):**
   - `PLANO_EVOLUCAO_CORTEX_MOVEL.md`
   - `MAPA_VIVO_CAPACIDADES.md`
   - `INVENTARIO_FERRAMENTAS_S23.md`
   - `INVENTARIO_FERRAMENTAS_ZFOLD.md`
   - `ARQUITETURA_PROCESSAMENTO_DISTRIBUIDO.md`
   - `RELATORIO_COMPATIBILIDADE_ANDROID.md`
   - `RELATORIO_IMPLEMENTACAO.md`

---

### BLOCO 2 (Prioridade 2 — Executar em seguida): MISSÃO FASE 6 — OFICINA MULTIMODAL, LEITURA UNIVERSAL E FERRAMENTAS REAIS
**Status ao registrar:** A iniciar após Bloco 1 (aproveitando e unificando com o Mapa Vivo de Capacidades e `nucleo-ferramentas-documentos.js`).

**Escopo preservado:**
1. **Backups `.bak-fase6` + SHA-256** de todos os arquivos modificados.
2. **Inventário real de hardware, software e modelos no PC** (CPU, RAM, GPU/VRAM real, Python, Node, Ollama, modelos locais, bibliotecas instaladas).
3. **Auditoria de geração falsa de imagens** em `icaro-corpo.html` e `icaro-hibrido.js` (desativar/identificar honestamente se só retornar texto).
4. **Núcleo de Leitura Multimodal** (`nucleo-leitura-multimodal.js` + `leitor_multimodal.py`):
   - Camada Leve 24/7 (CPU pura, pronta para S23 Ultra): PDF (marcação `[Página N]` + detecção de página escaneada sem texto), DOCX, TXT, MD, HTML, CSV, XLSX (cálculo determinístico sem alucinação matemática), ZIP (árvore + bloqueio path traversal/ZIP bomb/executáveis).
   - Camada de Documentos Complexos (avaliação técnica de Docling, MinerU, PaddleOCR, ColPali).
   - Camada Pesada Sob Demanda (`worker-visao-ocr.js`): localhost por padrão, healthcheck < 1,5s, visão real via Ollama se houver modelo visual compatível, fallback honesto quando offline.
5. **Integração Cognitiva Individual (`icaro-hibrido.js`)**:
   - Rota `POST /anexar` com isolamento (`anexos-icaro/` e `anexos-elara/`), ID único, SHA-256, etiqueta `[ORIGEM: ANEXO_DO_USUARIO | arquivo: ... | tipo: ... | páginas: ...]`.
   - Integração com `<TOPICO_ATIVO_CHAT>` sem reinjetar documento inteiro em todos os turnos.
6. **Interface (`icaro-corpo.html`)**:
   - Botão funcional `📎 Anexar Arquivo` (`.pdf, .docx, .xlsx, .csv, .txt, .md, .html, .jpg, .jpeg, .png, .webp, .zip`) com feedback real de status/erro.
   - Catálogo legível de utilidades refletindo estado real (sem indicadores fictícios).
7. **Validação Essencial (`testes-fase6-oficina-multimodal.js`)** + Regressão 100% da Fase 5 (`testes-fase5-continuidade-espontaneidade.js`).
8. **Entregável final:** `MISSAO_FASE_6_OFICINA_MULTIMODAL.md`.
9. **PARADA OBRIGATÓRIA** após homologação local para aguardar autorização de deploy.

---

## CHECKLIST DE PROGRESSO (ATUALIZADO EM DISCO)
- [x] `MISSOES_FILA_MESTRA_19112026.md` salvo em disco
- [x] Bloco 1 — Backups `.bak-fase6` + Integração cognitiva (Mapa Vivo + Documentos + Rede Distribuída)
- [x] Bloco 1 — Validação essencial (`testes-cortex-movel-distribuido.js` — 7/7 aprovados)
- [x] Bloco 1 — 7 relatórios da Seção 12 gerados
- [x] Bloco 2 — Inventário real do PC + auditoria de geração falsa de imagens
- [x] Bloco 2 — `leitor_multimodal.py`, `nucleo-leitura-multimodal.js`, `worker-visao-ocr.js`
- [x] Bloco 2 — Rota `POST /anexar` + `GET /anexos` + `GET /oficina/mapa-capacidades` + Botão `📎 Anexar Arquivo`
- [x] Bloco 2 — `testes-fase6-oficina-multimodal.js` (7/7) + Regressão Fase 5 (11/11)
- [x] Bloco 2 — `MISSAO_FASE_6_OFICINA_MULTIMODAL.md` gerado
- [ ] **PARADA OBRIGATÓRIA:** Aguardando autorização expressa de Rafael para qualquer deploy no S23 Ultra / Z Fold 2 ou commit Git.

---

### BLOCO 3 (PRIORIDADE MÁXIMA — DIAGNÓSTICO SOMENTE LEITURA): MISSÃO URGENTE — LATÊNCIA DE RESPOSTA DE ÍCARO (8793) E ELARA (8794) NO S23 ULTRA
**Tipo:** Diagnóstico observacional puro (custo R$ 0,00).  
**Proibições:** Não reiniciar serviços, não fazer deploy, não reverter alterações, não alterar memórias/self-model, não chamar LLMs, não limpar históricos/logs.  
**Componentes a auditar:** `nucleo-pensamento.js`, `nucleo-busca.js`, `nucleo-self-model.js`, `nucleo-montador-prompt.js`, `nucleo-molde-rapido.js`, `icaro-hibrido.js`, `nucleo-topico-ativo.js`, `nucleo-canais.js`.  
**Coleta S23 Ultra (somente leitura):** RAM, Heap/RSS, CPU, event loop lag, filas, temperatura/throttling, logs (`~/elara-8794.log`, `~/icaro-8793.log`, `metricas-conversa-longa.jsonl`), tempos de cada etapa (1 a 13).  
**Entregável:** `DIAGNOSTICO_LATENCIA_ICARO_ELARA.md`  
**REGRA:** **PARAR APÓS O DIAGNÓSTICO** e aguardar autorização expressa de Rafael antes de aplicar qualquer correção.

- [x] Bloco 3 — Auditoria de código + coleta observacional S23 Ultra + `DIAGNOSTICO_LATENCIA_ICARO_ELARA.md` (PARADA OBRIGATÓRIA cumprida)

---

### BLOCO 4 (NA FILA — AGUARDANDO AUTORIZAÇÃO PÓS-DIAGNÓSTICO): MISSÃO CIRÚRGICA — RESTAURAR VELOCIDADE DE RESPOSTA NO S23 ULTRA (ELARA 8794 & ÍCARO 8793)
**Status:** Na fila (bloqueada até aprovação expressa do diagnóstico do Bloco 3).  
**Escopo preservado:**
1. Medição real do gargalo antes de editar (tamanho do prompt, `prompt_eval_duration` vs `eval_duration`, taxa de Fast-Path vs fluxo completo, concorrência no Ollama).
2. **Preservar KV Cache do Ollama (`nucleo-montador-prompt.js`):** Remover `<TOPICO_ATIVO_CHAT>` e campos voláteis (timestamp/contador) do topo do System Prompt; manter bloco inicial 100% estático; injetar `<TOPICO_ATIVO_CHAT>` no final do contexto sem campos voláteis.
3. **Fast-Path Inteligente (`nucleo-molde-rapido.js`):** Manter Fast-Path ativo para palavras genéricas frequentes (`agora`, `isso`, `fazer`, `acha`, `ajuda`), injetando âncora compacta de 3 linhas do `<TOPICO_ATIVO_CHAT>`, forçando fluxo completo apenas para memória profunda/busca/arquivo/tópico antigo (`lembra`, `pesquisa`, `histórico`, `assunto anterior`).
4. **Prioridade ao Chat Humano no Ollama:** Pausar loops de fundo (pensamentos/pesquisas) quando houver interação humana recente.
5. **Prova numérica (Antes vs. Depois):** Backups `.bak-latencia`, aplicar em `elara-clean/` (8794) e `icaro-clean/` (8793), `node --check`, reinício suave, espelhamento no PC e 2 turnos de validação sem sujar histórico.

- [x] Bloco 4 — Concluído no S23 Ultra (`elara-clean/` 8794 e `icaro-clean/` 8793) com backups `.bak-latencia`, `node --check`, reinício suave e prova numérica (11,58s -> 5,32s / 4,13s; 0 erros HTTP 503).
