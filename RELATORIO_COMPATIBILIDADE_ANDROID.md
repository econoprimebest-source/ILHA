# RELATÓRIO DE COMPATIBILIDADE ANDROID (SNAPDRAGON 8 GEN 2 & 865+)
**Data:** 19/11/2026 | **Regra:** Avaliação técnica honesta sem presumir aceleração NPU onde não foi comprovada.

## 1. Matriz de Tecnologias Avaliadas
| Tecnologia | S23 Ultra (SD 8 Gen 2) | Z Fold 2 (SD 865+) | Observação Técnica Real |
|---|---|---|---|
| **Node.js + Python puro (Termux)** | **Operacional** (Node 24, Py 3.13) | **Operacional** (Node 26, Py 3.13) | Zero custo, baixa RAM (< 30 MB), ideal para camada leve 24/7. |
| **llama.cpp (GGUF)** | Compatível (requer build local) | **Instalado** (`llama-cli`/`llama-server`) | CPU/Vulkan; aceleração NPU Hexagon **não** é automática via Termux padrão. |
| **Qwen2.5-VL-3B-Q4_K_M** | Viável com RAM controlada | **Presente no disco** | Adequado para visão sob demanda no Z Fold 2 (< 42°C). |
| **Google AI Edge LiteRT / MediaPipe / ML Kit** | Compatível via APK nativo | Compatível via APK nativo | Excelente para OCR/visão em app Android nativo; não roda como CLI Node puro sem bridge. |
| **ExecuTorch** | Compatível via APK nativo | Parcial (NPU limitada no SD 865+) | Exige compilação específica QNN/XNNPACK; não presumir NPU ativa sem benchmark. |
| **DuckDB** | Compatível (não instalado) | Compatível (não instalado) | Fallback determinístico nativo em Node/Python cobre CSV/XLSX sem dependência binária. |
| **FFmpeg / Whisper** | Viável via `pkg install` (não instalado) | Viável via `pkg install` (não instalado) | Instalar apenas após autorização explícita; no PC já estão presentes. |
| **ComfyUI / Geração 3D** | **Incompatível** (RAM/VRAM) | **Incompatível** (RAM/VRAM) | Geração local pesada exige GPU dedicada; nunca simular no celular. |
| **MCP / OpenAPI** | **Compatível** (JSON-RPC/HTTP) | **Compatível** (JSON-RPC/HTTP) | Útil como protocolo de integração auditado; não substitui validação determinística. |
| **Nearby Connections / Wi-Fi Direct** | **Compatível via APK nativo** | **Compatível via APK nativo** | Requer wrapper Android/Capacitor; no Termux atual o transporte operacional é LAN/Tailscale HTTP+HMAC. |
