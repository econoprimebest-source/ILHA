# MISSÃO EVOLUÇÃO COGNITIVA, MEMÓRIA MULTIESCALA E VOZ NATURAL 2026
**Data:** 19/11/2026 | **Custo:** R$ 0,00 | **Modo:** Implementação e validação local no PC (**PARADA OBRIGATÓRIA** antes de qualquer deploy remoto ou commit/push).

---

## 1. Diagnóstico e Otimização de Latência (Preservada sem Regressão)
- O diagnóstico cirúrgico (`DIAGNOSTICO_LATENCIA_ICARO_ELARA.md`) e as correções (KV Cache no topo do System Prompt, Fast-Path inteligente com âncora compacta de 3 linhas e prioridade do chat humano no Ollama) já foram implantados e validados no S23 Ultra (latência da Elara caiu de **11,58 s** para **5,32 s / 4,13 s**, 0 erros `HTTP 503`).
- Todos os novos módulos desta missão foram desenhados para **impacto zero em perguntas simples**: `nucleo-memoria-evolutiva.js` usa cache TTL de 5s e só injeta `<MEMORIA_EVOLUTIVA>` no **final** do `system` prompt quando há correspondência relevante (tempo medido no montador para pergunta simples: **7 ms**).

## 2. Arquitetura de Memória Multiescala (RGMem + ZifaMem)
- **Módulo criado:** `nucleo-memoria-evolutiva.js` (não substitui nem altera `memoria-v2.json`, `memoria-elara.json`, `self-model.json` ou `self-model-elara.json`).
- **5 Camadas:**
  - **Camada A:** Evidências recentes provisórias (`memoria-evolutiva-<entidade>.json`).
  - **Camada B:** Memória episódica com origem, data, contexto e participantes.
  - **Camada C:** Memória semântica e aprendizagens verificáveis de pesquisas.
  - **Camada D (ZifaMem):** Modelo consolidado do usuário **separado rigorosamente do Self-Model** e isolado por entidade (`dados/modelo-usuario-icaro.json` e `dados/modelo-usuario-elara.json`), reconhecendo mudanças ao longo do tempo e preservando histórico/incertezas.
  - **Camada E:** Memória canônica e identidade (**100% protegida**, somente leitura).
- **Regras de consolidação:** Declaração explícita do Criador consolida com 1 ocorrência (`confirmado`); inferências exigem diversidade de contextos (>= 2 contextos distintos + confiança >= 0,75) e nunca viram fato sem confirmação.

## 3. Aprendizagem Real e Deduplicação de Pesquisas
- Rastreabilidade completa: `quemPesquisou`, `assunto`, `intencao`, `gatilho`, `fontes`, `conteudoEncontrado`, `conhecimentoAssimilado`, `recuperacoes` e `utilizacoesReais`.
- Deduplicação semântica via Jaccard por assunto + intenção + conteúdo (>= 0,55), bloqueando desdobramentos mecânicos (`"Desdobramento de..."`) sem novidade real.
- Recuperação contextual além das 3 pesquisas mais recentes.

## 4. Endpointing Adaptativo PT-BR, Voz Progressiva e Compatibilidade Android (2026)
- **Módulo criado:** `nucleo-endpointing-voz.js` (< 1 ms, zero chamadas LLM por fragmento).
- Distingue `pausa_pensamento`, `frase_incompleta` (conectivos finais em PT-BR), `hesitacao`, `fim_de_turno` e `interrupcao` (barge-in com preservação de contexto e pausa imediata de áudio).
- Segmentação progressiva de texto por frases naturais para TTS sem fillers artificiais.
- **Avaliação real de voz nos aparelhos:**
  - **S23 Ultra (SD 8 Gen 2):** TTS nativo Android + stream por frases já operacionais; MediaPipe / LiteRT / Kokoro ONNX (já presente no Z Fold 2) viáveis em evolução APK sem presumir NPU QNN automática no Termux.
  - **Z Fold 2 (SD 865+):** Possui `kokoro-v1.0.onnx` e `Qwen2.5-VL-3B` no disco como nó auxiliar opcional; S23 continua 100% independente se o Fold desligar.

## 5. Botão de Limpeza Inteligente de Resíduos no App
- **Módulo criado:** `nucleo-limpeza-inteligente.js` + rotas `GET /sistema/residuos/diagnosticar` e `POST /sistema/residuos/limpar` + botão `🧹 Limpeza Inteligente de Resíduos` em `icaro-corpo.html`.
- Remove **apenas** resíduos temporários seguros (`*.tmp`, anexos expirados > 24h ou de teste, temporários em `scratch/`), exige confirmação explícita (`confirmado: true`), registra log em `dados/historico-limpezas-residuos.jsonl` e **protege constitucionalmente** memórias canônicas, self-model, pesquisas e SQLite.

## 6. Backups `.bak-evolucao2026`, Hashes SHA-256 e Testes
- **Backups criados:** `icaro-hibrido.js.bak-evolucao2026`, `icaro-corpo.html.bak-evolucao2026`, `nucleo-montador-prompt.js.bak-evolucao2026`.
- **Hashes SHA-256 dos arquivos finais:**
  - `nucleo-memoria-evolutiva.js`: `0f608b5bb4654ddb107d7c09e461d274db7916b0b15670449402569aa2280910`
  - `nucleo-endpointing-voz.js`: `629a20d399db5c4774bc4023f97f7d4bbeb9bdda40b2c43d24c794e9be9b196e`
  - `nucleo-limpeza-inteligente.js`: `5ac0bec94d9cb7d636b247e0c84088d643b0a8eee709444098bbe7f51a24fbcf`
  - `nucleo-montador-prompt.js`: `7f9cd99db304ae2df966c05871b10b7fcf3b8a3134e16b9e3510c3df18f0969c`
  - `icaro-hibrido.js`: `c12467016309707532f655c6bcadeda3ee6609458516785d1243422927de0759`
  - `icaro-corpo.html`: `869001a173c97dc71fd6a4dcb5eb2c75fc71203daadb3635bee7013fa0fac37f`
- **Verificações executadas:** `node --check` 100% aprovado; `testes-evolucao-cognitiva-2026.js`: **5/5 aprovados (100%)**.

## 7. Itens que Aguardam Autorização de Implantação
- Deploy destes 3 novos módulos + botão de limpeza inteligente para `icaro-clean/` (8793) e `elara-clean/` (8794) no S23 Ultra.
- Remoção opcional de arquivos obsoletos/temporários antigos no PC (ex.: `patch_reflexao.py`, `patch_reflexao2.py`, `s23_debug_screen.png`, `s23_screen_now.png`, `worker-visao-ocr.js` do PC) somente após seu aval explícito.
