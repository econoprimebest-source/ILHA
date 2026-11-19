# INVENTÁRIO REAL DE FERRAMENTAS — GALAXY Z FOLD 2 (NÓ COMPLEMENTAR)
**Verificado em:** 19/11/2026 (SSH somente leitura)  
**Identificador na Rede:** `zfold2-no-complementar`

## 1. Hardware Verificado
- **Modelo:** SM-F916B (Galaxy Z Fold 2)
- **SoC:** Snapdragon 865+ (SM8250 / kona, 8 cores)
- **Android:** 13
- **RAM Total:** 10.595 MB | **Disponível observada:** ~2.517 MB
- **Armazenamento Livre:** ~143 GB

## 2. Runtimes, Ferramentas e Modelos Presentes
- **Runtimes:** `node v26.3.1` (`node:sqlite` nativo), `npm`, `python 3.13.13`, `pip`, `ollama`, `llama-cli`, `llama-server`, `git`, `curl`, `termux-battery-status`, `termux-camera-photo`.
- **Modelos GGUF/ONNX verificados no disco:**
  - `Qwen2.5-VL-3B-Instruct-Q4_K_M.gguf` + `mmproj-Qwen2.5-VL-3B-Instruct-Q8_0.gguf` (Visão multimodal)
  - `Qwen2.5-7B-Instruct-Q4_K_M.gguf`, `Qwen2.5-3B-Instruct-Q4_K_M.gguf`
  - `Spark-X2.5-4B-Q4_K_M.gguf`, `SmolLM3-3B-Q4_K_M.gguf`
  - `kokoro-v1.0.onnx` (TTS)

## 3. Binários Ausentes
- `ffmpeg`, `tesseract`, `pdftotext`, `pdftoppm`, `duckdb`, `sqlite3-cli`.

## 4. Restrições Constitucionais
- Executa Ilha Aurora e tarefas delegadas autorizadas via `worker-zfold-delegado.js`.
- **Nunca** armazena cópias de Ícaro, Elara ou memórias canônicas.
- Aplica trava de temperatura (< 42°C) e RAM livre antes de aceitar cargas pesadas.
