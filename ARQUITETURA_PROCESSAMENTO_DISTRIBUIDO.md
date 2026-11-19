# ARQUITETURA DE PROCESSAMENTO DISTRIBUÍDO (S23 ULTRA ↔ Z FOLD 2)
**Módulos:** `nucleo-rede-distribuida.js` (Coordenador S23) + `worker-zfold-delegado.js` (Nó Complementar Z Fold 2)

## 1. Princípios Invioláveis
1. **Decisão centralizada no S23 Ultra:** O Z Fold 2 nunca decide por conta própria nem inicia alterações de estado canônico.
2. **Isolamento canônico:** Payloads contendo referências a `memoria-v2.json`, `memoria-elara.json`, `self-model.json`, `self-model-elara.json`, `fatos_l1` ou `deletar_memoria` são bloqueados antes do envio.
3. **Não somar RAM/CPU:** A delegação só ocorre quando é tecnicamente vantajosa (ou quando o modelo visual está no Z Fold 2), respeitando custo de transferência, temperatura e RAM livre.
4. **Failover automático:** Se o Z Fold 2 ficar indisponível ou expirar timeout, o S23 Ultra executa a tarefa localmente sem queda de serviço.

## 2. Protocolos e Segurança
- **Implementado e testado (LAN/Tailscale HTTP + HMAC-SHA256):**
  - Autenticação mútua HMAC-SHA256 com `crypto.timingSafeEqual`.
  - Identificação inequívoca de nós (`s23-ultra-matriz` ↔ `zfold2-no-complementar`).
  - Whitelist estrita de tarefas delegáveis (`analisar_planilha_csv`, `ler_documento_estruturado`, `analisador_metricas_campanha`, `calculadora_ambientes_interiores`, `spatial_path_optimizer`, `visao_multimodal_qwen25vl`).
  - Idempotência via `chaveIdempotencia` (evita execução duplicada).
  - Confirmação criptográfica de recebimento e retorno.
- **Arquitetura documentada para evolução nativa (APK):**
  - **Google Nearby Connections (`P2P_POINT_TO_POINT`):** Descoberta e troca direta offline sem roteador (requer plugin nativo Android/Capacitor).
  - **Wi-Fi Direct:** Transporte P2P de maior banda para frames/arquivos quando fora da LAN doméstica (requer plugin nativo Android).

## 3. Evidência de Validação Local (19/11/2026)
- `testes-cortex-movel-distribuido.js`: Delegação HTTP+HMAC S23 → Z Fold 2 aprovada, idempotência confirmada, bloqueio de memória canônica confirmado e failover local com Z Fold offline confirmado.
