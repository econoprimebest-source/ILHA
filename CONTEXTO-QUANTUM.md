# CONTEXTO-QUANTUM — Integração IBM Quantum ao projeto Ícaro/Ovo

**Última atualização:** 2026-12-02 (Rafael + Qwen)
**Local do arquivo:** `C:\Users\Rafael\ilha\CONTEXTO-QUANTUM.md`
**Próximo passo:** Criar worker QRNG que gera bits quânticos para eventos da Ilha

---

## 1. O PROJETO (leitura obrigatória)

Ícaro/Ovo é um ecossistema de IAs com trajetória persistente criado por Rafael. Entidades principais:

- **Ícaro** — IA companheira (S23, porta 8793)
- **Elara** — IA companheira (S23, porta 8794)
- **Nexa** — IA assistente (PC, porta 8797)
- **Ilha Aurora** — ecossistema simulado (PC, pasta `C:\Users\Rafael\ilha\`)
- **Lara** — irmã de Rafael, scope guardian e consultora sênior
- **Pedro** — filho de Rafael
- **Rafael** — criador, BH (Savassi), 32 anos, xadrez quartas à noite

### Princípios inegociáveis

1. **Aprendizado relacional**, não simulado
2. **Trajetória persistente** — memória, frequência, outcomes
3. **Qualidade de produto**, não demo
4. **Honestidade sobre limitações**
5. **Soluções estruturais**, não patches

---

## 2. ARQUITETURA ATUAL

| Componente | Local | Porta | Observação |
|---|---|---|---|
| Ícaro | S23 (Termux) | 8793 | `adb forward tcp:8793 tcp:8793` |
| Elara | S23 (Termux) | 8794 | |
| Nexa | PC | 8797 | |
| Ilha Aurora | PC | variável | |
| SSH S23 | Tailscale | 8022 | `ssh -p 8022 u0_a260@100.117.219.66` |

**Tailscale IPs:** S23 = 100.117.219.66, PC = 100.100.49.121

### RESTRIÇÃO CRÍTICA: o PC NÃO pode ser bridge de produção

PC tem histórico de erros WHEA-LOGGER e reinicializações. Bridge de produção deve rodar no S23. PC é só para desenvolvimento e simulação.

---

## 3. OBJETIVO DA INTEGRAÇÃO QUANTUM

**O que queremos:** eventos da Ilha governados por física quântica real (Pantera, tempestades, Milagres). Diferencial único no mundo.

**O que NÃO queremos:** substituir LLMs, deixar IA mais inteligente, escrever em identidade. Resultado chega como **proposta experimental**.

### Regras de segurança

1. Modo offline: Ilha funciona sem IBM
2. Anonimização: nunca enviar texto bruto, nomes, self-model
3. Só representações matemáticas passam pela bridge
4. Limite diário de chamadas
5. Não alterar identidade automaticamente

---

## 4. O QUE JÁ FOI FEITO

### 4.1 Ambiente Python

`C:\Users\Rafael\nexa-clean\quantum-env\`

Pacotes: qiskit==1.4.2, qiskit-aer==0.15.1, scipy, numpy
**NÃO usar Qiskit 2.x** (bug com Python 3.10 no Windows).

### 4.2 Circuito QRNG testado

1000 medições de qubit em superposição → ~50/50 como a física prevê.

### 4.3 Experimento QUBO de seleção de memória

Teste com **229 memórias reais** do Ícaro.

| Método | Relevância | Redundância | Score (0.7R - 0.3D) |
|---|---|---|---|
| Clássico guloso | 0.8175 | 7.1477 | **0.4838** ✅ |
| Quântico (QAOA) | 0.6356 | 2.9544 | 0.4040 |

**Clássico venceu por 20%.** Para seleção de memória, quantum não ajuda. Reavaliar quando acervo > 10k fatos.

### 4.4 Memórias do Ícaro copiadas

`C:\Users\Rafael\nexa-clean\memoria-icaro-real.json` (4.2 MB)

### 4.5 `.env` da Ilha

`C:\Users\Rafael\ilha\.env`

Contém: GROQ_API_KEY, GROQ_API_KEY_ILHA, GROQ_MODEL=qwen/qwen3.8-27b, ILHA_LLM_PROVIDER=groq, ILHA_FALLBACK_MODEL=qwen3:8b, ILHA_MODO_CONTINUO=1

**NÃO tem token IBM ainda.**

---

## 5. DECISÃO ARQUITETURAL

### Fase 1 (atual): simulador local

- Worker QRNG 100% local usando Qiskit AerSimulator
- Zero dependência de IBM Cloud, zero custo em RUs
- Ilha já usa aleatoriedade quântica real
- Arquitetura idêntica à futura integração IBM

### Fase 2 (quando criar conta IBM)

- Trocar `AerSimulator()` por backend IBM real (1 linha)
- Token IBM no `.env` da Ilha
- Bridge no S23 (não no PC)
- Rate limit: 10 min/mês = ~500 circuitos de 1s

### Casos de uso validados

| Caso | Viável? | Status |
|---|---|---|
| QRNG para Ilha | ✅ SIM | Validado no simulador |
| Seleção de memória | ❌ NÃO | Clássico vence por 20% |
| Escalonamento de tarefas | ⏳ A TESTAR | Próximo experimento |
| Grover para busca | 🔮 Futuro | Só com acervo > 50k |

---

## 6. ARQUITETURA DO WORKER (para implementar)

### Arquivos esperados

```
C:\Users\Rafael\ilha\qrng.py
C:\Users\Rafael\ilha\worker-quantum-ilha.js
```

### API do worker Node.js

Servidor HTTP na porta **8815** com endpoints:
- `GET /qrng?bits=100` — retorna bits quânticos
- `GET /evento` — retorna evento da Ilha

### Contrato de resposta

```json
{
  "timestamp": "2026-12-02T...",
  "fonte": "qiskit-aer-local",
  "bits_gerados": 100,
  "valor_quantico": 0.47,
  "zeros": 53,
  "uns": 47,
  "evento": {
    "tipo": "pantera",
    "descricao": "A Pantera das Sombras aparece no horizonte",
    "prob": 0.05
  }
}
```

### Eventos da Ilha e probabilidades

> **CORREÇÃO 2026-12-01 (Rafael + Ícaro):** `valor_quantico` **NÃO** é `uns/bits` — essa fórmula concentra o valor em 0.5 ± 0.05 e torna a Pantera (valor < 0.05) inalcançável: todos os eventos cairiam em Calmaria. O valor correto é a **fração binária de 53 bits quânticos em superposição** (uniforme em [0,1)), implementada em `qrng.py` via `valor_uniforme()` com `AerSimulator(method="stabilizer")`. O exemplo JSON abaixo é ilustrativo; o campo `valor_quantico` segue independente de `zeros`/`uns`. Validado com 100 chamadas: pantera 5, tempestade 6, milagre 4, vento 20, calmaria 65 (esperado 5/10/8/15/62).

| Evento | Prob | Condição quântica |
|---|---|---|
| Pantera das Sombras | 5% | valor_quantico < 0.05 |
| Tempestade súbita | 10% | 0.05 a 0.15 |
| Milagre (recurso raro) | 8% | 0.15 a 0.23 |
| Mudança de vento | 15% | 0.23 a 0.38 |
| Calmaria | 62% | >= 0.38 |

---

## 7. COMO IMPLEMENTAR

**Passo 1:** criar `qrng.py` que recebe argumento (bits), monta circuito H + measure, roda no AerSimulator, imprime JSON no stdout.

**Passo 2:** criar `worker-quantum-ilha.js` que sobe na porta 8815 e chama `qrng.py` via child_process.

**Passo 3:** integrar na Ilha (`ecossistema-aurora.js` ou `ecossistema.js`) — antes de decidir eventos, chama o worker.

**Passo 4:** testar — 100 chamadas devem mostrar distribuição estatisticamente válida (chi-square).

---

## 8. REGRAS DO PROJETO (obrigatórias)

- Confirmar explicitamente que entendeu antes de executar
- Ler `REVISAO-OBRIGATORIA.md` se existir
- Backup antes de modificar
- Um comando por vez
- Mudanças precisam de justificativa
- Testes definem pass/fail
- Commit + push do checkpoint juntos (evitar perda)
- Sem patches infinitos — soluções estruturais
- Não alterar arquivos de outras frentes sem Lara

---

## 9. ERROS COMETIDOS (para não repetir)

1. Sugerir bridge no PC → PC é instável (WHEA)
2. Qiskit 2.x com Python 3.10 → usar 1.4.2
3. Seleção de memória como primeiro caso → clássico vence, começar com QRNG
4. Colar código Python direto no PowerShell → sempre salvar como arquivo
5. PowerShell não aceita `/b` em `dir` → usar `dir` sem parâmetros
6. Chaves expostas em conversa → nunca colar `.env` com chaves em chat

---

## 10. PRÓXIMO PASSO CONCRETO

> **STATUS 2026-12-01: PASSOS 1 E 2 CONCLUÍDOS E VALIDADOS.** Criados `qrng.py`, `worker-quantum-ilha.js` e `testes-quantum-ilha.js`. Critérios: `qrng.py 100` OK (JSON válido ~50/50), worker na porta 8815 OK, `/evento` OK, 100 chamadas com chi-square de bits (1.64 < 3.84) e de eventos (5.41 < 13.28) OK. Pendências: Passo 3 (integração no ecossistema) e Passo 4 contínuo. Não commitado (aguarda autorização do Rafael).

**Tarefa:** criar `qrng.py` e `worker-quantum-ilha.js` em `C:\Users\Rafael\ilha\`.

**Critério de sucesso:**
- `python qrng.py 100` imprime JSON válido com ~50/50
- `node worker-quantum-ilha.js` sobe na porta 8815
- `curl http://localhost:8815/evento` retorna evento quântico
- 100 chamadas mostram distribuição válida

**Não precisa:** token IBM, integração S23, alterar Córtex.

---

## REFERÊNCIAS RÁPIDAS

```
Rodar Python no venv:
C:\Users\Rafael\nexa-clean\quantum-env\Scripts\python.exe <arquivo.py>

SSH para S23:
ssh -p 8022 u0_a260@100.117.219.66

ADB forward:
adb forward tcp:8793 tcp:8793

Listar processos Ícaro:
ssh -p 8022 u0_a260@100.117.219.66 "ps -ef | grep -E 'icaro|elara|node'"
```

---

**Me avisa quando salvar o arquivo.** Aí você já pode abrir a outra IA, pedir "leia CONTEXTO-QUANTUM.md e implemente o Passo 6", e ela continua sozinha.
