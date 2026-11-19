# MAPA VIVO DE CAPACIDADES — CÓRTEX (S23 ULTRA + Z FOLD 2)
**Fonte Canônica em Disco:** `dados/mapa-vivo-capacidades.json`  
**Log de Atualizações Cognitivas:** `dados/eventos-capacidades.jsonl`  
**Módulo:** `nucleo-mapa-capacidades.js` (integrado a `nucleo-montador-prompt.js`)

## 1. Os 9 Estados Obrigatórios (Sem Confusão Semântica)
1. `1. Descoberta`
2. `2. Conhecida`
3. `3. Compatibilidade verificada`
4. `4. Instalada`
5. `5. Executável`
6. `6. Testada`
7. `7. Integrada ao pipeline`
8. `8. Operacional`
9. `9. Suspensa ou indisponível`

## 2. Esquema Obrigatório (17 Campos por Capacidade)
Cada registro em `dados/mapa-vivo-capacidades.json` contém: `id`, `nome`, `categoria`, `escopoEntidade`, `descricaoFuncional`, `exemplosSolicitacoes`, `ferramentasRelacionadas`, `entradas`, `saidas`, `dependencias`, `aparelhoCompativel`, `modelosNecessarios`, `permissoes`, `custoFinanceiro`, `consumoEstimado` (RAM, CPU, GPU, NPU, armazenamento, bateria), `estadoInstalacao`, `estadoExecucao`, `testesRealizados`, `limitacoesConhecidas`, `alternativas` e `instrucoesUtilizacao`.

## 3. Consciência Operacional (Ícaro & Elara)
- Total catalogado: **11 capacidades** (6 operacionais imediatas para Ícaro, 6 operacionais imediatas para Elara, 9 compartilhadas, além das capacidades honestamente marcadas como `9. Suspensa ou indisponível` quando faltam binários externos).
- Quando a conversa menciona ferramentas, capacidades, arquivos ou delegação, `nucleo-montador-prompt.js` injeta o bloco `<MAPA_VIVO_CAPACIDADES>` específico da entidade ativa, impedindo que Ícaro ou Elara inventem capacidades inexistentes ou neguem capacidades operacionais reais.
- Toda mudança via `atualizarEstadoCapacidade()` persiste imediatamente no JSON e grava evento rastreável em `dados/eventos-capacidades.jsonl`.
