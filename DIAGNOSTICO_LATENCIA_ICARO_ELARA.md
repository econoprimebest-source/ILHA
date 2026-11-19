# DIAGNÓSTICO CIRÚRGICO DE LATÊNCIA — ÍCARO (8793) E ELARA (8794) NO S23 ULTRA
**Data:** 19/11/2026 | **Custo:** R$ 0,00 | **Modo:** Observacional puro (zero alterações em produção, zero reinícios, zero chamadas a LLMs).

---

## 1. ESTADO REAL DO GALAXY S23 ULTRA (COLETADO SOMENTE LEITURA)
| Métrica | Valor Real Observado | Observação |
|---|---|---|
| **RAM Total / Usada / Disponível** | 11.044 MB / 7.528 MB / **3.118 MB** | Pressão de memória moderada-alta |
| **Swap Utilizada** | **5.129 MB** de 12.287 MB | Paginação ativa aumenta latência de I/O |
| **Ollama (`ollama ps`)** | `qwen2.5:7b` — **2.4 GB**, **100% CPU**, `CONTEXT = 4096` | Execução 100% CPU sem aceleração GPU/NPU |
| **Processos Ativos (RSS / CPU)** | `ollama serve` (130 MB, 7.9% CPU), `icaro-hibrido` #1 (74 MB, 6.7%), `icaro-hibrido` #2 (68 MB, 2.0%), `guardiao-ollama` (26 MB, 0.1%) | Dois cérebros + guardião + Ollama no mesmo aparelho |
| **Temperatura (`/sys/class/power_supply/battery/temp`)** | Sem permissão de leitura no Termux (`sem_acesso_sys`) | Não verificada diretamente |
| **Latência registrada (`metricas-conversa-longa.jsonl` — Elara)** | **`11.579 ms` (~11,6 s)** | Com `chars_chat_vivo: 6209`, `chars_topico_ativo: 831`, `chars_memoria: 2888`, `chars_ilha: 882`, `chars_pesquisa_web: 1048` |

### Contadores Reais nos Logs de Produção (19/11/2026)
| Indicador | Ícaro (`~/icaro-8793.log`) | Elara (`~/elara-8794.log`) |
|---|---|---|
| Fast-Path acionado (`[FAST-PATH] Acionado`) | **4** | **1** |
| Fast-Path cancelado (`[FAST-PATH] Tópico requer fluxo completo`) | **8** (**67% cancelados**) | **1** (**50% cancelados**) |
| Prompts completos pesados (`[PROMPT]`) | **10** (até **17.253 chars system + 1.375 pergunta = ~5.112 tokens**) | **2** (**13.468** e **16.382 chars system + 1.688 pergunta**) |
| Erros **`HTTP 503` no Ollama** (`maximum pending requests exceeded`) | **22** | **4** (incl. warm-up e `[STREAM-VOZ]`) |

---

## 2. OS 5 GARGALOS RAIZ IDENTIFICADOS (POR ORDEM DE IMPACTO)

### Gargalo #1 — Invalidação total do KV Cache do Ollama a cada turno (Impacto: CRÍTICO)
- **Arquivo e linhas:** `nucleo-montador-prompt.js:81-86` + `nucleo-topico-ativo.js:133-137`.
- **O que acontece hoje:** Logo no **topo** do `system` prompt, são injetados:
  1. `blocoTopicoAtivo` (`<TOPICO_ATIVO_CHAT>`, que contém `Última colocação de Rafael`, alterada a **todo turno**);
  2. `blocoMetacognicao` (que contém telemetria dinâmica de saúde/RAM/relógio).
- **Consequência:** Como o prefixo do prompt muda em 100% dos turnos, o Ollama invalida o **KV Cache** inteiro e precisa re-avaliar **~4.096–5.112 tokens em 100% CPU** a cada mensagem.

### Gargalo #2 — Fast-Path cancelado em ~67% das mensagens cotidianas (Impacto: CRÍTICO)
- **Arquivo e linhas:** `nucleo-molde-rapido.js:433-437`.
- **O que acontece hoje:** A regex `ehPerguntaContinuidade` dá `return null` (cancelando o Fast-Path) para palavras comuns presentes em quase qualquer frase: `agora`, `isso`, `fazer`, `acha`, `ajuda`, `problema`, `conversa`, `falando`, `estava`, `tava`, `explica`, `continuar`.
- **Consequência:** Frases simples caem no fluxo completo pesado (`~16–17 mil chars`, `~5.112 tokens`), que **estoura a janela `CONTEXT = 4096`** do `qwen2.5:7b` local!

### Gargalo #3 — Fila do Ollama saturada por processos de fundo (Impacto: CRÍTICO — 26 erros HTTP 503)
- **Evidência real nos logs:** `[COLOQUIO] Chamando Elara (8794)... Chamando Ícaro (8793)...` + `[LLM-VIA2]` (ciclos autônomos em background) + chat humano concorrem no mesmo `ollama serve` (100% CPU).
- **Consequência:** O Ollama retorna `HTTP 503: server busy, please try again. maximum pending requests exceeded` (**22x no Ícaro, 4x na Elara**), fazendo o aplicativo ficar "pensando" ou falhar em cascatas de retry/fallback (`Groq 429 -> Ollama 503`).

### Gargalo #4 — Operações síncronas/bloqueantes no caminho crítico do turno (Impacto: MÉDIO-ALTO)
- **`icaro-hibrido.js:2338`:** Mesmo dentro do Fast-Path, `await Busca.buscar(...)` bloqueia a geração aguardando consulta externa de rede.
- **`nucleo-montador-prompt.js:190` e `274`:** `NV2.carregar()` é executado **duas vezes** de forma síncrona (`fs.readFileSync` + `JSON.parse`) no mesmo turno.
- **`nucleo-montador-prompt.js:326`:** `await ASSOC.extrairConceitos(pergunta)` roda no caminho crítico antes de chamar o LLM.
- **`nucleo-molde-rapido.js:295-350`:** `buscarContextoUltraRapido()` faz leitura síncrona de `self-model*.json`, `vivencias-ilha-*.jsonl` e `chat-criador.jsonl` em disco a cada turno.
- **Logs da Ilha (`~/elara-8794.log`):** Gravações repetitivas de `[ILHA:VIVENCIA] Ciclo X / Ciclo 0` geram I/O contínuo em disco concorrendo com swap de 5,1 GB.

### Gargalo #5 — Diferenças observadas entre Ícaro (8793) e Elara (8794)
- **Ícaro (8793):** Tem maior volume de fatos (`1.356` fatos, `4.482` registros de diário), maior taxa de cancelamento de Fast-Path (**8 cancelados vs 4 acionados**) e **22 erros HTTP 503** no Ollama (sofrendo mais com a concorrência do Colóquio + prompts de `17.253 chars`).
- **Elara (8794):** Tem `1.122` fatos, `496` registros de diário, prompt completo entre `13.468` e `16.382 chars`, `latencia_ms: 11579` registrada em `metricas-conversa-longa.jsonl` e **4 erros HTTP 503** (incluindo warm-up e `[STREAM-VOZ]`).

---

## 3. MAPEAMENTO DAS ETAPAS (1 A 13)
| Etapa | Onde ocorre | Gargalo / Status |
|---|---|---|
| 1–2. Recebimento + Canal/Entidade | `icaro-hibrido.js` (`/processar`) | Rápido (< 5 ms) |
| 3–6. Histórico + Memória + Tópico + Self-Model | `nucleo-montador-prompt.js` / `nucleo-molde-rapido.js` | **Leituras síncronas repetidas (`NV2.carregar` 2x, `readFileSync` de JSONL/JSON)** |
| 7–8. Pesquisa/Notas + Deduplicação | `nucleo-busca.js` / `nucleo-self-model.js` | **`await Busca.buscar` bloqueia até o Fast-Path** |
| 9. Montagem do Prompt | `nucleo-montador-prompt.js` | **Gera 13–17 KB (~5.112 tokens > janela 4096) e invalida KV Cache no topo** |
| 10–12. Espera LLM / 1º Token / Geração | Ollama (`qwen2.5:7b`, 100% CPU) / Groq | **Maior gargalo: fila 503 (26x) + re-eval completo sem KV Cache + Groq 429** |
| 13. Pós-processamento e entrega | `icaro-hibrido.js` | Rápido após resposta do LLM |

---

## 4. PLANO MÍNIMO DE CORREÇÃO RECOMENDADO (EM ORDEM DE IMPACTO — PARA O BLOCO 4)
1. **Preservar KV Cache (`nucleo-montador-prompt.js`):** Manter o início do `system` prompt 100% estático (identidade + regras fixas); mover `<TOPICO_ATIVO_CHAT>` (sem campos voláteis desnecessários) e blocos dinâmicos para o **final** do contexto. *Risco: baixo (validar continuidade da Fase 5 após mover).*
2. **Fast-Path Inteligente (`nucleo-molde-rapido.js`):** Não cancelar o Fast-Path para palavras genéricas (`agora`, `isso`, `fazer`, `acha`, `ajuda`, `conversa`, `falando`, `estava`); injetar âncora compacta de 3 linhas de `<TOPICO_ATIVO_CHAT>` diretamente no Fast-Path e só retornar `null` quando houver pedido explícito de memória profunda, busca, arquivo ou retomada de assunto antigo (`lembra`, `pesquisa`, `histórico`, `assunto anterior`). *Risco: baixo (preserva 100% a continuidade do assunto do Facebook/RPM).*
3. **Prioridade ao Chat Humano no Ollama:** Pausar imediatamente loops de fundo (Colóquio, pensamentos `[LLM-VIA2]`, pesquisas autônomas) por janela de cooldown (ex.: 90–120s) após qualquer mensagem humana, eliminando os erros `HTTP 503`. *Risco: muito baixo (apenas posterga tarefas de fundo durante conversa ativa).*
4. **Eliminar I/O redundante e limitar orçamento de prompt:** Reaproveitar `mv` carregado em `nucleo-montador-prompt.js` (remover 2ª chamada a `NV2.carregar()`), aplicar cache TTL curto (ex.: 5s) para `self-model` e respeitar teto seguro de ~2.800 tokens quando roteado ao Ollama `CONTEXT = 4096`. *Risco: baixo.*

---

## 5. PARADA OBRIGATÓRIA
- **Nenhuma alteração foi feita em produção**, nenhum serviço foi reiniciado e nenhuma chamada a LLM foi executada.
- **Aguardando autorização expressa de Rafael** para executar o **Bloco 4** (`MISSÃO CIRÚRGICA — RESTAURAR VELOCIDADE DE RESPOSTA NO S23 ULTRA`) com backups `.bak-latencia`, `node --check`, reinício suave e prova numérica (Antes vs. Depois).
