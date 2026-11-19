# PLANO DE EVOLUÇÃO — CÓRTEX MÓVEL DISTRIBUÍDO (S23 ULTRA + Z FOLD 2)
**Data:** 19/11/2026  
**Escopo:** Infraestrutura operacional 100% móvel (zero dependência operacional do PC em produção) | Custo: R$ 0,00.

## 1. Arquitetura Oficial
- **Galaxy S23 Ultra (SM-S918B — Snapdragon 8 Gen 2, 11 GB RAM):** Núcleo Principal — OVO, identidades canônicas de Ícaro (8793) e Elara (8794), memórias canônicas, Mapa Vivo de Capacidades, coordenação de ferramentas e decisão de distribuição.
- **Galaxy Z Fold 2 (SM-F916B — Snapdragon 865+, 10,6 GB RAM):** Nó Complementar — Ilha Aurora, worker delegado (`worker-zfold-delegado.js`), visão multimodal (`Qwen2.5-VL-3B-Instruct`), processamento auxiliar autorizado. **Nunca** armazena cópias de Ícaro, Elara ou memórias canônicas.
- **PC (RTX 2060 6 GB / 32 GB RAM):** Exclusivamente desenvolvimento, manutenção, backups e worker pesado **opcional** sob demanda (jamais dependência diária).

## 2. Fases de Evolução e Status Real
| Fase | Objetivo | Status Verificado |
|---|---|---|
| **Fase A** | Inventário real de S23 Ultra e Z Fold 2 (SSH read-only) | **Concluída** |
| **Fase B** | Mapa Vivo de Capacidades (9 estados, 17 campos) + Consciência Operacional em `nucleo-montador-prompt.js` | **Implementada, Integrada e Validada localmente** |
| **Fase C** | Rede Distribuída S23 ↔ Z Fold 2 (HMAC-SHA256, idempotência, trava térmica/RAM, failover local) | **Implementada e Validada localmente (loopback)** |
| **Fase D** | Documentos, OCR, Visão e Áudio (TXT/MD/CSV/HTML/JSON prontos; PDF/DOCX/XLSX/ZIP na Fase 6) | **Parcial (Camada leve pronta; multimodal em execução na Fase 6)** |
| **Fase E** | Pesquisa, Dados, Desenvolvimento e Automação | **Integrada na Oficina (`nucleo-oficina-utilidades.js`)** |
| **Fase F** | Geração de imagens, vídeo e modelagem 3D | **Pesquisada / Indisponível sem motor real (honestidade garantida)** |
| **Fase G** | Oficina de Ferramentas + Atualização Cognitiva Contínua | **Implementada e Validada (`dados/mapa-vivo-capacidades.json` + `eventos-capacidades.jsonl`)** |

## 3. Próxima Etapa (Dependente de Autorização)
- Após homologação local da Fase 6 (Leitura Multimodal), apresentar pacote final a Rafael para autorização expressa de deploy controlado no S23 Ultra e Z Fold 2.
