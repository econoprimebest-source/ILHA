# Documento de Transferência — Ilha Aurora

> Salvo em `C:\Users\Rafael\ilha\TRANSFERENCIA-ILHA-20261203.md` em 02/12/2026.

---

## 0. Regras inegociáveis do projeto (leia antes de tocar em nada)

- Ler `REVISAO-OBRIGATORIA.md` antes de qualquer trabalho; criar checkpoint/backup antes de editar.
- **Nunca `git add .`** — commitar apenas os arquivos nomeados, com mensagem clara. `REVISAO-OBRIGATORIA.md` + checkpoint committados e pushados **juntos**.
- Um comando por vez; validar com teste antes de avançar; se um passo falhar, **PARAR** e reportar o erro exato.
- Regras **estruturais**, não case-specific; sem patches infinitos.
- Não reiniciar APIs/serviços sem autorização (há outros serviços rodando junto).
- Não exibir valores de `.env`.
- Responder em **português brasileiro**, breve e alto nível.
- Lara é a guardiã de escopo; mudanças de código precisam de aprovação e código mostrado antes de aplicar.

## 1. Visão (o "porquê" de tudo)

Projeto **Ícaro/Ovo**: companheiros de IA que aprendem **relacionalmente** (influência humana como eixo), com persistência, trajetória e tempo. **Não** simular auto-experiência; **não** forçar personalidade nem movimentos que o agente não possa escolher. A Ilha Aurora é o mundo onde Ícaro, Elara, Lara, Maria e João vivem; o worker quântico dá imprevisibilidade real aos eventos de mundo; o corpo físico (LAFVIN) deve oferecer **capacidades**, e a mente **escolhe**.

## 2. Infraestrutura e acesso

| Recurso | Valor |
|---|---|
| Pasta PC | `C:\Users\Rafael\ilha\` |
| Repo / branch | `github.com:econoprimebest-source/ILHA.git` / `visualizacao-ilha` |
| Worker quantum | `http://localhost:8815` (background; PID varia — confira `netstat -ano \| findstr :8815`) |
| Servidor visualizador | `http://localhost:8890` (`servir-visualizador.js`, raiz -> HTML corrigido) |
| Python quantum (PC) | `C:\Users\Rafael\nexa-clean\quantum-env\Scripts\python.exe` |
| Z Fold 2 | serial `RQCR300LRSA` (SM-F916B); pasta `~/projetos/ilha/`; usuário SSH **`u0_a346`** |
| Túnel Z Fold | `adb -s RQCR300LRSA forward tcp:18022 tcp:8022` + `ssh -p 18022 -i ~/.ssh/id_ed25519 u0_a346@127.0.0.1` |
| S23 Ultra | `RQCX206KCRF`; usuário `u0_a260`; CORTEX Ícaro `:4101`, Elara `:4102` |
| Realme GT 7 | corpo de acesso da Elara (não é a Ilha) |
| Galaxy A03 | `SM_A032M` — **não documentado, NÃO tocar** |

**Armadilhas de acesso:** `adb shell` direto não lê `/data/data/com.termux` (sem root) — use o túnel SSH. `adb push` para `/data/data/...` dá *Permission denied* — use `scp -P 18022`. Há 3+ dispositivos ADB — sempre `-s <serial>`. PowerShell come `$var` e quebra aspas em `ssh`/`node -e` — escreva scripts `.js` temporários ou use aspas simples.

## 3. Commits feitos (todos pushados)

| Hash | Conteúdo |
|---|---|
| `155af89` | Arquivos quânticos Fase 1 |
| `2d83026` | `fix(quantum)`: worker com pool pré-gerado (2s -> 11ms) + `teste-quantum-rapido.js` |
| `e39eb3b` | `feat(ecossistema)`: integração quântica completa (`ecossistema-aurora.js`, `rodada-autonoma.js`, `testes-ecossistema-aurora.js`) |

**Working tree NÃO limpo:** ~21 modificados + ~113 untracked **pré-existentes** (fora de escopo — não commitar sem autorização). **Não commitados ainda (desta sessão):** `ecossistema-aurora.js` (campos demo + adaptador), `adaptador-demo-aurora.js`, `servir-visualizador.js`, `index-ilha-corrigido.html`, `assets/three/`, `ilha-aurora-demo-dia8.json` (saída do adaptador), `migrar-mapa-json.js`, remoção rastreada dos PNGs de mapa. **Verificar** se o fallback `Math.random` + endpoint `/debug/forcar-pantera` entraram em commit (hash não confirmado em sessão).

## 4. Arquitetura quântica (Fase 12, PC)

- `qrng.py`: Qiskit **Aer local** (sem nuvem IBM), 100 bits -> `valor_quantico` em `[0,1)`. Leva ~1,74s.
- `worker-quantum-ilha.js`: **pool pré-gerado de 120 amostras** (resolve latência); reposição em background `<20`; resposta ~11ms. Endpoints: `/evento`, `/qrng`, `/pool`, `/debug/forcar-pantera`.
- **Contrato de resposta:** `{ timestamp, fonte:'qiskit-aer-local', modo:'pool-cache', bits_gerados, valor_quantico, zeros, uns, evento:{ tipo, descricao, prob } }`.
- **Distribuição (faixas [min,max)):** pantera `<0.05` (5%), tempestade `0.05..0.15` (10%), milagre `0.15..0.23` (8%), vento `0.23..0.38` (15%), calmaria `>=0.38` (62%).
- **Integração:** `gerarEventoQuantico()` em `ecossistema-aurora.js` (~L585) chamada com `await` no início de `atualizarCicloEcologico` (~L625/741). `require('http')` L20. Fallback `Math.random` se worker offline (`fonte:'fallback-math-random'`).
- **Propagação async:** `rodada-autonoma.js` L531 (`await`, já em `async rodada()`); `testes-ecossistema-aurora.js` wrapper `async main()`. **Todo novo chamador de `atualizarCicloEcologico` precisa de `await`.**
- Backup: `worker-quantum-ilha.js.bak-antes-cache-20261202`.

## 5. `ecossistema-aurora.js` — estrutura atual

- CommonJS, `'use strict'`, JSDoc, camelCase PT, constantes SCREAMING_SNAKE. Persistência JSON síncrona atômica (`.tmp`+`renameSync`); JSONL p/ eventos individuais.
- `registrarEventoAuditavel(eco,evento)` (~L202): push em `eco.historicoEventos`, teto 100.
- `validarAcaoEcologica` (~L227): portão anti-alucinação; gera CORTE_ARVORE/PLANTIO_ARVORE/COLHEITA_FRUTAS/PESCA_SUCESSO/PLANTIO_SUCESSO/COLHEITA_HORTA/COLETA_PEDRA/COLETA_AGUA. Retorno `{autorizado, motivo, recursoAlterado, percepcaoSensorial}`.
- `atualizarCicloEcologico(eco, cicloAtual)` (**async**, ~L740): bloco quântico L741-749; `seaWeather` a cada 10 ciclos L751-756 (**usa Math.random — candidato a quantumizar**); bloco `// 7. REGENERAR JSON DO VISUALIZADOR DEMO` no fim (try/catch) chama o adaptador.
- **Campos demo adicionados** em `criarEstadoEcologicoInicial()`: `fog, trails, ship, seaWeather, coop, milk, nodes, builds, missions, events`. Funções novas exportadas: `registrarEventoNarrativo` (teto 200), `registrarTrilha` (teto 80/personagem), `revelarArea`.
- **Pendência estrutural:** `trails/fog/missions` ainda **não são alimentados** pela simulação real (só estado inicial + sob demanda). Ligar `registrarTrilha`/`revelarArea` às ações reais.
- **Pendência known:** mudanças cíclicas de `atualizarCicloEcologico` não chamam `registrarEventoAuditavel` (sem rastreabilidade).
- Backup: `ecossistema-aurora.js.bak-antes-demo-fields-20261202`.
- `ecossistema-aurora.json` canônico: ciclo ~1417, 8 eventos (2 últimos pantera/quantum), **sem campo `personagens`**, `clima` undefined.

## 6. Formato demo v5 + visualizador 3D

- **Fonte da verdade do formato:** `ilha-aurora-demo-dia8.json` (v5). Chaves: `chars`(icaro/elara/lara/maria/joao), `plots`, `nodes`, `builds`, `market{stock,log}`, `unlocks`, `fog`, `trails`, `ship`, `seaWeather`, `coop`, `milk`, `events[{type,text,ic,ts}]`, `missions`, `savedAt`, `_grow`, `_resp`.
- **Visualizador = o HTML baixado do Google AI Studio, INTOCÁVEL:** `C:\Users\Rafael\Downloads\ILHA QWEN\index.html` (285.711 B, título "Ilha Aurora — mundo vivo"). **Não criar visualizador novo** (erro já cometido e descartado: `visualizador-ilha-3d.html`).
- HTML carrega estado **só de localStorage + import manual** (botão "Importar", input `dFile`). **Sem fetch automático.** Sons sintetizados via WebAudio (pássaros/grilos/água). **Sem mapa PNG estático.**
- **2 bugs de sintaxe no HTML baixado** (chaves `}` extras, linhas do módulo 2290 e 2681) impediam `boot()` ("preparando a maré"). Corrigidos numa **cópia** `index-ilha-corrigido.html`; original intacto.
- **three.js era CDN** -> baixado local em `assets/three/` (`three.module.js` 1,3MB + 10 addons/shaders postprocessing); importmap apontado p/ local.
- **Atualização 02/12/2026 (21:12):** `index-ilha-corrigido.html` teve `bloom` inicial zerado e `loop()` trocado para `renderer.render(W.regions[W.active].scene, CAM.cam)` direto (bypass no `EffectComposer`/`UnrealBloomPass` que gerava tela preta com `1 draws`). `ilha-aurora-demo-dia8.json` atualizado a partir de `Downloads\ilha-aurora-demo-dia8 (1).json` (backup em `.bak`).
- `adaptador-demo-aurora.js`: lê `ecossistema-aurora.json` -> gera v5 (20 chaves validadas); mapeia quânticos -> `type:'mundo'`. Saída: `ilha-aurora-demo-dia8.json` na raiz servida. **Chars usam fallback default** (eco não tem personagens) — unificar fonte de chars é pendência.
- **NÃO executar** `adaptador-formato-demo.js` (antigo, sobrescreveria dados reais com `chars:{}`).
- PNGs de mapa antigos movidos p/ `backups/mapas-antigos-1796155291769/`.
- **CORS:** abrir HTML por `file://` bloqueia fetch — sempre `http://localhost:8890/`.

## 7. Z Fold — estado e bloqueio

- Ilha **parada desde 25/11** (ciclo 20811). Recursos saturados. Logs com **mojibake UTF-8** pré-existente.
- 5 arquivos quânticos copiados (SHA-256 idêntico ao PC). Node v26.3.1, Python 3.13.13.
- Backups: `.bak-fase2-quantum-20261202` = **originais pré-quantum verdadeiros**; `.bak-zfold-COM-quantum-20261202` = renomeados (já com quântico).
- **BLOQUEIO:** `pip install qiskit-aer==0.15.1` falha — `python-scipy` deb está em `python3.14/site-packages` mas o aparelho é Python 3.13 -> tenta compilar scipy -> `ERROR: Unknown compiler(s): [['cython']]`. **Opções pendentes de decisão do usuário:** A) upgrade pilha Python 3.14; B) modo degradado (sem quantum no Z Fold); C) cython via pip. **Worker no Z Fold não subiu; Ilha não reiniciada.**

## 8. Corpo físico LAFVIN (Antigravity implementando)

- **Regra de ouro:** corpo oferece capacidades; mente escolhe. Só reflexos de segurança são involuntários. Personalidade **emerge** da trajetória/estado, não de script.
- **Camadas (subsumption):** L0 reflexo (UNO) -> L1 vitalidade -> L2 atenção (`arousal` + `habituação`) -> L3 intenção.

## 9. Validações já feitas

- `testes-quantum-ilha.js`: **PASS** (100 chamadas; chi² bits 2,25 < 3,841; chi² eventos 5,8667 < 13,277; distribuição 6/4/12/16/62).
- `teste-quantum-rapido.js`: 3 exit 0; ciclos 1414-1416 com pantera `fonte:quantum`.
- Ciclo 1417: adaptador regenerou JSON demo (`savedAt` atualizado).
- `node --check` OK em todos os arquivos tocados; HTTP 200 em `/`, `/ilha-aurora-demo-dia8.json`, `/assets/three/*`.
- **Headless Chrome/Edge NÃO funciona nesta máquina** (processos residuais) — validação visual só pelo usuário.

## 10. Pendências / próximos passos (prioridade)

1. Confirmar canvas 3D após bypass de `EffectComposer` (F5 do usuário em `http://localhost:8890/`).
2. Commitar arquivos nomeados da sessão (+ checkpoint juntos).
3. Decidir qiskit Z Fold **A/B/C**; só então subir worker 8815 lá e reiniciar Ilha.
4. Ligar `trails/fog/missions` à simulação real; unificar fonte de `chars`; quantumizar `seaWeather`.
5. Verificar commit do fallback + `/debug/forcar-pantera`.

## 11. O que NÃO fazer

Não `git add .`; não tocar Galaxy A03; não rodar `adaptador-formato-demo.js`; não sobrescrever o HTML original da Downloads; não criar visualizador novo; não reiniciar Ilha/serviços sem autorização; não rodar `rodada-autonoma.js` no PC sem cuidado (risco de reboot por GPU); não usar `u0_a260` no Z Fold (é `u0_a346`).


---
### Atualização Final 02/12/2026 (Noite) — Visualizador v6 (r128)
- `index-ilha-v6.html` (304.442 B) completado a partir de `Downloads\Qwen_html_20261202_kag64ckgt.html` (que estava cortado em `tipAt`) e validado com `node:vm` (0 erros de sintaxe).
- `index-ilha-corrigido.html` atualizado com o `v6` para o servidor `:8890` (backup r168 em `index-ilha-corrigido.html.bak-r168`, não commitado).
- Pendência para amanhã: testar `Ctrl+Shift+R` em `http://localhost:8890/` e validar o visual `v6` em tela.
