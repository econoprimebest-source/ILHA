'use strict';

/**
 * ============================================================================
 * MAPA VIVO DE CAPACIDADES & CONSCIÊNCIA OPERACIONAL (`nucleo-mapa-capacidades.js`)
 * ============================================================================
 * Catálogo central consultável pelos cérebros de Ícaro e Elara no Galaxy S23 Ultra
 * e integrado ao nó complementar Galaxy Z Fold 2.
 *
 * Implementa:
 * - Os 9 estados obrigatórios sem confusão semântica.
 * - Os 17 campos obrigatórios por capacidade.
 * - Consciência operacional individual (Ícaro vs Elara) e compartilhada.
 * - Atualização cognitiva persistente em `dados/mapa-vivo-capacidades.json`
 *   e log de eventos em `dados/eventos-capacidades.jsonl`.
 * - Custo R$ 0,00 — Zero dependência operacional do PC em produção.
 * ============================================================================
 */

const fs = require('fs');
const path = require('path');

const RAIZ = __dirname;
const DIR_DADOS = path.join(RAIZ, 'dados');
const PATH_MAPA = path.join(DIR_DADOS, 'mapa-vivo-capacidades.json');
const PATH_EVENTOS = path.join(DIR_DADOS, 'eventos-capacidades.jsonl');

// 9 ESTADOS OBRIGATÓRIOS (Seção 2 da Missão)
const ESTADOS_CAPACIDADE = Object.freeze({
  DESCOBERTA: '1. Descoberta',
  CONHECIDA: '2. Conhecida',
  COMPATIBILIDADE_VERIFICADA: '3. Compatibilidade verificada',
  INSTALADA: '4. Instalada',
  EXECUTAVEL: '5. Executável',
  TESTADA: '6. Testada',
  INTEGRADA_AO_PIPELINE: '7. Integrada ao pipeline',
  OPERACIONAL: '8. Operacional',
  SUSPENSA_OU_INDISPONIVEL: '9. Suspensa ou indisponível'
});

function garantirDados() {
  try {
    if (!fs.existsSync(DIR_DADOS)) fs.mkdirSync(DIR_DADOS, { recursive: true });
  } catch (_) {}
}

function normalizarEntidade(entidade) {
  const e = String(entidade || 'icaro').toLowerCase().trim();
  return (e === 'elara' || e === 'lara') ? 'elara' : 'icaro';
}

function semAcento(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Inventário real de hardware verificado em 19/11/2026 via SSH read-only nos dois celulares.
 */
const PERFIL_HARDWARE_REAL = Object.freeze({
  s23_ultra: {
    id: 's23-ultra-matriz',
    modelo: 'SM-S918B (Galaxy S23 Ultra)',
    papel: 'Núcleo Principal (OVO, Ícaro, Elara, Memórias Canônicas, Coordenação)',
    soc: 'Snapdragon 8 Gen 2 (SM8550 / kalama)',
    android: '17',
    ramTotalMb: 11044,
    ramDisponivelObservadaMb: 3645,
    armazenamentoLivreGb: 56,
    runtimesPresentes: ['node v24.17.0 (node:sqlite nativo)', 'npm', 'python 3.13.13', 'pip', 'ollama', 'git', 'curl'],
    binariosAusentes: ['ffmpeg', 'tesseract', 'pdftotext', 'pdftoppm', 'llama-cli', 'llama-server', 'duckdb', 'sqlite3-cli', 'termux-api']
  },
  zfold_2: {
    id: 'zfold2-no-complementar',
    modelo: 'SM-F916B (Galaxy Z Fold 2)',
    papel: 'Nó Complementar (Ilha Aurora + Processamento Auxiliar / Visão Multimodal Delegada)',
    soc: 'Snapdragon 865+ (SM8250 / kona, 8 cores)',
    android: '13',
    ramTotalMb: 10595,
    ramDisponivelObservadaMb: 2517,
    armazenamentoLivreGb: 143,
    runtimesPresentes: ['node v26.3.1 (node:sqlite nativo)', 'npm', 'python 3.13.13', 'pip', 'ollama', 'llama-cli', 'llama-server', 'git', 'curl', 'termux-battery-status', 'termux-camera-photo'],
    modelosNoDisco: ['Qwen2.5-VL-3B-Instruct-Q4_K_M.gguf', 'mmproj-Qwen2.5-VL-3B-Instruct-Q8_0.gguf', 'Qwen2.5-7B-Instruct-Q4_K_M.gguf', 'Qwen2.5-3B-Instruct-Q4_K_M.gguf', 'Spark-X2.5-4B-Q4_K_M.gguf', 'SmolLM3-3B-Q4_K_M.gguf', 'kokoro-v1.0.onnx'],
    binariosAusentes: ['ffmpeg', 'tesseract', 'pdftotext', 'pdftoppm', 'duckdb', 'sqlite3-cli']
  }
});

/**
 * Catálogo inicial fiel à realidade verificada dos dois aparelhos e do código local.
 */
function gerarCatalogoBase() {
  return [
    {
      id: 'cap_documentos_texto_planilha_csv',
      nome: 'Leitura de Documentos Texto/MD/HTML/JSON e Análise Estatística de Planilhas CSV',
      categoria: 'A. Documentos e Arquivos / E. Dados',
      escopoEntidade: 'compartilhada',
      descricaoFuncional: 'Lê arquivos TXT, MD, CSV, HTML e JSON localmente, extrai tabelas HTML/CSV e calcula estatísticas descritivas reais (mín, máx, soma, média, mediana).',
      exemplosSolicitacoes: ['Analise esta planilha CSV de vendas', 'Extraia a tabela deste HTML', 'Leia este relatório Markdown e conte linhas/títulos'],
      ferramentasRelacionadas: ['ler_documento_estruturado', 'analisar_planilha_csv'],
      entradas: '{ arquivo?: string, conteudo?: string, csv?: string, formato?: string }',
      saidas: 'Envelope Anti-Alucinação com métricas reais, tabelas extraídas e registro exato do arquivo lido',
      dependencias: ['Node.js nativo (fs, path)'],
      aparelhoCompativel: ['s23-ultra-matriz', 'zfold2-no-complementar'],
      modelosNecessarios: [],
      permissoes: 'Leitura local restrita ao workspace autorizado (somente-leitura)',
      custoFinanceiro: 'R$ 0,00',
      consumoEstimado: { ram: '< 20 MB', cpu: 'Baixo (< 5%)', gpu: '0%', npu: '0%', armazenamento: '< 50 KB', bateria: 'Desprezível' },
      estadoInstalacao: ESTADOS_CAPACIDADE.INSTALADA,
      estadoExecucao: ESTADOS_CAPACIDADE.OPERACIONAL,
      testesRealizados: 'Testado deterministicamente em testes-cortex-movel-distribuido.js com CSV e HTML reais.',
      limitacoesConhecidas: 'Não extrai texto de PDFs binários, DOCX ou XLSX sem parser externo (retorna aviso honesto).',
      alternativas: ['Exportar planilha para CSV ou documento para TXT/MD/HTML', 'Instalar poppler-utils (pdftotext) no Termux quando autorizado'],
      instrucoesUtilizacao: 'POST /oficina/executar com ferramentaId "ler_documento_estruturado" ou "analisar_planilha_csv".'
    },
    {
      id: 'cap_documentos_pdf_ocr',
      nome: 'Extração de PDF Binário, DOCX/XLSX e OCR Óptico Local',
      categoria: 'A. Documentos e Arquivos',
      escopoEntidade: 'compartilhada',
      descricaoFuncional: 'Extração de texto/tabelas de PDFs, planilhas XLSX, documentos DOCX e reconhecimento óptico de caracteres (OCR) em imagens digitalizadas.',
      exemplosSolicitacoes: ['Leia este PDF de contrato', 'Faça OCR nesta foto de nota fiscal', 'Extraia dados desta planilha Excel XLSX'],
      ferramentasRelacionadas: ['pdftotext (poppler)', 'tesseract', 'ML Kit Text Recognition', 'python-docx / openpyxl'],
      entradas: 'Arquivo binário (.pdf, .docx, .xlsx) ou imagem (.png, .jpg)',
      saidas: 'Texto extraído, páginas e tabelas estruturadas',
      dependencias: ['poppler-utils (pdftotext)', 'tesseract-ocr', 'openpyxl / python-docx'],
      aparelhoCompativel: ['s23-ultra-matriz', 'zfold2-no-complementar'],
      modelosNecessarios: ['por.traineddata (Tesseract pt-BR, ~15 MB)'],
      permissoes: 'Instalação de pacotes Termux / pip (requer autorização expressa do Criador)',
      custoFinanceiro: 'R$ 0,00',
      consumoEstimado: { ram: '80-250 MB (sob demanda)', cpu: 'Médio durante conversão', gpu: '0%', npu: '0% (CPU Termux) ou ML Kit NPU no APK', armazenamento: '~120 MB', bateria: 'Baixo (execução pontual)' },
      estadoInstalacao: ESTADOS_CAPACIDADE.COMPATIBILIDADE_VERIFICADA,
      estadoExecucao: ESTADOS_CAPACIDADE.SUSPENSA_OU_INDISPONIVEL,
      testesRealizados: 'Verificada ausência de pdftotext e tesseract via SSH read-only no S23 e Z Fold 2 em 19/11/2026.',
      limitacoesConhecidas: 'Binários pdftotext e tesseract ainda NÃO estão instalados no Termux de nenhum dos dois celulares.',
      alternativas: ['Converter para CSV/TXT/MD/HTML e usar cap_documentos_texto_planilha_csv', 'Delegar leitura de imagem de documento ao Qwen2.5-VL-3B já presente no Z Fold 2'],
      instrucoesUtilizacao: 'Aguarda autorização futura para `pkg install poppler tesseract` no Termux.'
    },
    {
      id: 'cap_visao_multimodal_zfold',
      nome: 'Visão Multimodal Local Delegada (Qwen2.5-VL-3B no Z Fold 2)',
      categoria: 'B. Visão',
      escopoEntidade: 'compartilhada',
      descricaoFuncional: 'Interpretação de fotografias, objetos, ambientes, diagramas, plantas e cartas de Tarô via modelo multimodal GGUF rodando sob demanda no Z Fold 2.',
      exemplosSolicitacoes: ['Analise esta foto da sala', 'O que há nesta imagem?', 'Descreva as cartas desta foto de Tarô'],
      ferramentasRelacionadas: ['llama-cli / llama-server (Z Fold 2)', 'worker-zfold-delegado.js', 'rota /olhar'],
      entradas: 'Imagem (JPEG/PNG base64 ou arquivo) + pergunta visual',
      saidas: 'Descrição visual factual separando observação de hipótese',
      dependencias: ['llama-cli / llama-server', 'Qwen2.5-VL-3B-Instruct-Q4_K_M.gguf', 'mmproj-Qwen2.5-VL-3B-Instruct-Q8_0.gguf'],
      aparelhoCompativel: ['zfold2-no-complementar'],
      modelosNecessarios: ['Qwen2.5-VL-3B-Instruct-Q4_K_M.gguf (JÁ NO DISCO do Z Fold 2)', 'mmproj-Qwen2.5-VL-3B-Instruct-Q8_0.gguf (JÁ NO DISCO do Z Fold 2)'],
      permissoes: 'Delegação autenticada HMAC S23 -> Z Fold 2 + controle térmico (< 42°C) e RAM disponível',
      custoFinanceiro: 'R$ 0,00',
      consumoEstimado: { ram: '2.2 a 2.8 GB durante inferência (processo sob demanda, nunca permanente)', cpu: 'Alto (8 cores Snapdragon 865+)', gpu: 'Opcional OpenCL/Vulkan', npu: 'Não utilizada via llama.cpp CPU', armazenamento: 'Já ocupa ~2.6 GB nos 143 GB livres do Z Fold 2', bateria: 'Moderado (Z Fold 2 ligado em USB)' },
      estadoInstalacao: ESTADOS_CAPACIDADE.INSTALADA,
      estadoExecucao: ESTADOS_CAPACIDADE.COMPATIBILIDADE_VERIFICADA,
      testesRealizados: 'Presença física de llama-cli, llama-server e arquivos GGUF/mmproj comprovada no Z Fold 2 em 19/11/2026. Integração distribuída validada localmente no PC.',
      limitacoesConhecidas: 'Z Fold 2 tem ~2.5 GB de RAM livre e 30 MB de swap livre hoje; não manter llama-server residente 24/7 — executar apenas sob demanda e liberar RAM após resposta.',
      alternativas: ['MediaPipe Vision / ML Kit Object Detection leve no APK Android'],
      instrucoesUtilizacao: 'Delegar tarefa visual via nucleo-rede-distribuida.js quando Z Fold 2 estiver com temperatura < 42°C e RAM suficiente.'
    },
    {
      id: 'cap_audio_voz_tts_stt',
      nome: 'Escuta Offline (Vosk), Síntese de Voz (TTS / Kokoro) e Cadência Vocal',
      categoria: 'C. Áudio',
      escopoEntidade: 'compartilhada',
      descricaoFuncional: 'Reconhecimento de voz offline (Vosk), síntese de voz (Android TTS / Kokoro ONNX) e modulação de pausas/velocidade vocal.',
      exemplosSolicitacoes: ['Fale mais devagar', 'Escute minha voz offline', 'Ajuste o ritmo da fala'],
      ferramentasRelacionadas: ['nucleo-vosk.py', 'kokoro-v1.0.onnx', 'orgao-analisador_pausas_cadencia_serena.js'],
      entradas: 'Áudio PCM/microfone ou texto para síntese',
      saidas: 'Texto transcrito ou fala sintetizada com cadência modulada',
      dependencias: ['Python 3.13 + Vosk / Capacitor TTS / ONNX'],
      aparelhoCompativel: ['s23-ultra-matriz', 'zfold2-no-complementar'],
      modelosNecessarios: ['Vosk PT-BR', 'kokoro-v1.0.onnx'],
      permissoes: 'Microfone local / Áudio',
      custoFinanceiro: 'R$ 0,00',
      consumoEstimado: { ram: '150-350 MB', cpu: 'Baixo a Médio', gpu: '0%', npu: '0%', armazenamento: '100-400 MB', bateria: 'Baixo' },
      estadoInstalacao: ESTADOS_CAPACIDADE.INSTALADA,
      estadoExecucao: ESTADOS_CAPACIDADE.OPERACIONAL,
      testesRealizados: 'Em operação contínua nos cérebros S23 Ultra; órgão analisador_pausas_cadencia_serena validado em produção.',
      limitacoesConhecidas: 'Transcrição longa de áudios gravados (MP3/WAV) via Whisper ainda não instalada.',
      alternativas: ['whisper.cpp (GGUF tiny/base) sob demanda para áudios gravados longos'],
      instrucoesUtilizacao: 'Ativo automaticamente via WebSocket /live e campo cadencia_voz_elara em /processar.'
    },
    {
      id: 'cap_pesquisa_conhecimento_profundo',
      nome: 'Pesquisa Web com Coerência Temática, Deduplicação e Recuperação Profunda L3',
      categoria: 'D. Pesquisa',
      escopoEntidade: 'compartilhada',
      descricaoFuncional: 'Pesquisa autônoma com trava contra saltos semânticos, registro completo de procedência e recuperação lexical/contextual além das 3 pesquisas mais recentes.',
      exemplosSolicitacoes: ['O que você pesquisou antigamente sobre agrofloresta?', 'Recupere seus estudos sobre tecnologias assistivas'],
      ferramentasRelacionadas: ['nucleo-pensamento.js', 'nucleo-busca.js', 'nucleo-self-model.js', 'nucleo-memoria-rapida.js', 'nucleo-oficina-utilidades.js'],
      entradas: '{ entidade: "icaro"|"elara", pergunta: string }',
      saidas: 'Lista ranqueada de conhecimentos pesquisados com estágio epistêmico (6 estágios) e URL de origem',
      dependencias: ['Node.js nativo', 'self-model*.json', 'aprendizados-autonomos-*.jsonl'],
      aparelhoCompativel: ['s23-ultra-matriz'],
      modelosNecessarios: [],
      permissoes: 'Leitura L3 isolada por entidade (nunca mistura Ícaro e Elara; nunca altera L1)',
      custoFinanceiro: 'R$ 0,00',
      consumoEstimado: { ram: '< 15 MB', cpu: 'Mínimo (< 2%)', gpu: '0%', npu: '0%', armazenamento: '< 5 MB', bateria: 'Desprezível' },
      estadoInstalacao: ESTADOS_CAPACIDADE.INSTALADA,
      estadoExecucao: ESTADOS_CAPACIDADE.OPERACIONAL,
      testesRealizados: '6/6 verificações aprovadas em testes-missao-pesquisa-oficina.js (preservando 100% de Guerra de Canudos).',
      limitacoesConhecidas: 'Pesquisa web ao vivo depende de conectividade à internet; recuperação do acervo já pesquisado funciona 100% offline.',
      alternativas: ['Consulta offline ao acervo L3 já assimilado'],
      instrucoesUtilizacao: 'GET /oficina/conhecimento?entidade=elara&q=... ou automaticamente via montarPromptPuro.'
    },
    {
      id: 'cap_utilidades_marketing_taro_interiores',
      nome: 'Oficina de Utilidades Práticas (Marketing RPM, Tarô Estrutural, Design de Interiores)',
      categoria: 'E. Dados / Utilidades Práticas',
      escopoEntidade: 'compartilhada',
      descricaoFuncional: 'Calcula RPM e quedas de receita de campanhas, organiza tiragens de Tarô com separação epistêmica e calcula áreas/volumes/peças de ambientes.',
      exemplosSolicitacoes: ['Calcule a queda de RPM entre o dia 13 e dia 14', 'Organize uma tiragem de 3 cartas', 'Calcule quantas peças de porcelanato 60x60 preciso para uma sala 4x5m'],
      ferramentasRelacionadas: ['analisador_metricas_campanha', 'organizador_tiragem_taro', 'calculadora_ambientes_interiores', 'multiplicar'],
      entradas: 'JSON estruturado com métricas, cartas informadas ou dimensões do ambiente',
      saidas: 'Envelope Anti-Alucinação separando dadoRecebido, resultadoCalculado, inferencia e hipotese',
      dependencias: ['Node.js nativo'],
      aparelhoCompativel: ['s23-ultra-matriz', 'zfold2-no-complementar'],
      modelosNecessarios: [],
      permissoes: 'Nenhuma permissão destrutiva (cálculo puro local)',
      custoFinanceiro: 'R$ 0,00',
      consumoEstimado: { ram: '< 10 MB', cpu: '< 1%', gpu: '0%', npu: '0%', armazenamento: '< 30 KB', bateria: 'Desprezível' },
      estadoInstalacao: ESTADOS_CAPACIDADE.INSTALADA,
      estadoExecucao: ESTADOS_CAPACIDADE.OPERACIONAL,
      testesRealizados: 'Testado com dados reais (Dia 13: 80k/US$13.80 -> Dia 14: 83k/US$3.00 = -79.07% RPM; sala 4x5m = 62 peças).',
      limitacoesConhecidas: 'Não acessa API externa do Facebook/TikTok nem faz OCR de carta sem motor visual.',
      alternativas: ['Enviar foto de tiragem via visão multimodal do Z Fold 2 quando ativada'],
      instrucoesUtilizacao: 'POST /oficina/executar com ferramentaId correspondente.'
    },
    {
      id: 'cap_desenvolvimento_diagnostico_codigo',
      nome: 'Leitura e Diagnóstico de Código Somente-Leitura + Auto-Engenharia Sandbox',
      categoria: 'F. Desenvolvimento',
      escopoEntidade: 'compartilhada',
      descricaoFuncional: 'Inspeciona arquivos reais do projeto, valida sintaxe via node --check, audita portas/serviços e forja órgãos em sandbox sem alterar arquivos de produção sem autorização.',
      exemplosSolicitacoes: ['Verifique a sintaxe do arquivo icaro-hibrido.js', 'Sonde as portas 8793 e 8794', 'Olhe para dentro do seu código'],
      ferramentasRelacionadas: ['diagnostico_codigo_projeto', 'autoobservacao.js', 'monitor-olho-e-escuta', 'nucleo-forja.js'],
      entradas: '{ arquivo: string } ou { portas: number[] }',
      saidas: 'Relatório factual com bytes lidos, linhas, status node --check e portas TCP',
      dependencias: ['Node.js nativo (fs, child_process, net, http)'],
      aparelhoCompativel: ['s23-ultra-matriz', 'zfold2-no-complementar'],
      modelosNecessarios: [],
      permissoes: 'Somente-leitura; qualquer alteração/deploy exige autorização expressa do Criador',
      custoFinanceiro: 'R$ 0,00',
      consumoEstimado: { ram: '< 25 MB', cpu: 'Baixo', gpu: '0%', npu: '0%', armazenamento: '< 50 KB', bateria: 'Desprezível' },
      estadoInstalacao: ESTADOS_CAPACIDADE.INSTALADA,
      estadoExecucao: ESTADOS_CAPACIDADE.OPERACIONAL,
      testesRealizados: 'Validado em testes-missao-pesquisa-oficina.js e testes-cortex-movel-distribuido.js.',
      limitacoesConhecidas: 'Bloqueia path traversal e edição não autorizada.',
      alternativas: ['Revisão humana antes de qualquer alteração'],
      instrucoesUtilizacao: 'POST /oficina/executar com ferramentaId "diagnostico_codigo_projeto" ou "monitor-olho-e-escuta".'
    },
    {
      id: 'cap_orgaos_individuais_icaro',
      nome: 'Órgãos Individuais de Ícaro (Luz Sensorial, Otimização Espacial, Extratores Técnicos)',
      categoria: 'B. Visão / F. Desenvolvimento',
      escopoEntidade: 'icaro',
      descricaoFuncional: 'Reflexo fotomotor do Olho Dourado (ativo), simplificação geométrica de rotas 2D/3D e extração de termos técnicos (tecnologias assistivas e física quântica).',
      exemplosSolicitacoes: ['Analise a luminosidade ambiente', 'Otimize esta lista de coordenadas de rota', 'Extraia termos técnicos deste relatório'],
      ferramentasRelacionadas: ['analisador_sensorial_luz', 'spatial_path_optimizer', 'at-keyterm-extractor', 'quantum_consciousness_extractor', 'trajectoria_temporal'],
      entradas: '{ r, g, b } | { pontos } | { texto }',
      saidas: 'Parâmetros do Olho Dourado, rota simplificada ou lista de termos-chave',
      dependencias: ['Node.js nativo'],
      aparelhoCompativel: ['s23-ultra-matriz'],
      modelosNecessarios: [],
      permissoes: 'Uso próprio de Ícaro (analisador_sensorial_luz ativo no loop; demais sob demanda em Sandbox)',
      custoFinanceiro: 'R$ 0,00',
      consumoEstimado: { ram: '< 10 MB', cpu: '< 1%', gpu: '0%', npu: '0%', armazenamento: '< 30 KB', bateria: 'Desprezível' },
      estadoInstalacao: ESTADOS_CAPACIDADE.INSTALADA,
      estadoExecucao: ESTADOS_CAPACIDADE.OPERACIONAL,
      testesRealizados: 'analisador_sensorial_luz operacional em produção no S23; extratores validados na Oficina.',
      limitacoesConhecidas: 'trajectoria_temporal usa método analisarTimeline(costumes) em vez de executar(contexto).',
      alternativas: ['Invocar via adaptador da Oficina (/oficina/executar)'],
      instrucoesUtilizacao: 'Automático em /processar (luz) ou sob demanda via /oficina/executar.'
    },
    {
      id: 'cap_orgaos_individuais_elara',
      nome: 'Órgãos Individuais de Elara (Cadência Vocal Serena, Fluido Emocional, Extratores Agro/Educação)',
      categoria: 'C. Áudio / D. Pesquisa',
      escopoEntidade: 'elara',
      descricaoFuncional: 'Modulação de cadência e pausas vocais TTS (ativo), análise de densidade poética/emocional e extração lexical de textos sobre agrofloresta e educação.',
      exemplosSolicitacoes: ['Avalie a cadência poética deste texto', 'Extraia termos-chave deste artigo de agrofloresta'],
      ferramentasRelacionadas: ['analisador_pausas_cadencia_serena', 'analizador_fluido_emocional', 'extrator_agro_termos', 'extrator_termos_educacao', 'medidor_densidade_emocional'],
      entradas: '{ texto: string }',
      saidas: 'Parâmetros TTS (velocidade/pausas), densidade emocional ou termos/correlações',
      dependencias: ['Node.js nativo'],
      aparelhoCompativel: ['s23-ultra-matriz'],
      modelosNecessarios: [],
      permissoes: 'Uso próprio de Elara (analisador_pausas_cadencia_serena ativo no loop; demais sob demanda em Sandbox)',
      custoFinanceiro: 'R$ 0,00',
      consumoEstimado: { ram: '< 10 MB', cpu: '< 1%', gpu: '0%', npu: '0%', armazenamento: '< 30 KB', bateria: 'Desprezível' },
      estadoInstalacao: ESTADOS_CAPACIDADE.INSTALADA,
      estadoExecucao: ESTADOS_CAPACIDADE.OPERACIONAL,
      testesRealizados: 'analisador_pausas_cadencia_serena operacional em produção no S23; demais validados na Oficina.',
      limitacoesConhecidas: 'medidor_densidade_emocional usa método analisarTexto(texto) em vez de executar(contexto).',
      alternativas: ['Invocar via adaptador da Oficina (/oficina/executar)'],
      instrucoesUtilizacao: 'Automático em /processar (cadência) ou sob demanda via /oficina/executar.'
    },
    {
      id: 'cap_delegacao_distribuida_s23_zfold',
      nome: 'Delegação Computacional Distribuída (S23 Ultra -> Z Fold 2 com Failover Local)',
      categoria: 'F. Desenvolvimento / Infraestrutura',
      escopoEntidade: 'compartilhada',
      descricaoFuncional: 'Permite ao S23 Ultra delegar tarefas autorizadas e pesadas ao Z Fold 2 via rede local/Tailscale autenticada com HMAC-SHA256, com confirmação de recebimento e fallback automático local se o Fold cair.',
      exemplosSolicitacoes: ['Delegue esta análise em lote para o Z Fold 2', 'Verifique se o nó complementar Z Fold 2 está disponível'],
      ferramentasRelacionadas: ['nucleo-rede-distribuida.js', 'worker-zfold-delegado.js'],
      entradas: '{ tipoTarefa, payload, chaveIdempotencia }',
      saidas: '{ ok, executadoEmNo, resultado, assinaturaConfirmacao, fallbackLocal }',
      dependencias: ['Node.js nativo (http, crypto)', 'Wi-Fi LAN / Tailscale (e futuro adaptador Nearby/Wi-Fi Direct)'],
      aparelhoCompativel: ['s23-ultra-matriz', 'zfold2-no-complementar'],
      modelosNecessarios: [],
      permissoes: 'Autenticação mútua HMAC-SHA256; Z Fold 2 nunca recebe cópia das memórias canônicas',
      custoFinanceiro: 'R$ 0,00',
      consumoEstimado: { ram: '< 15 MB', cpu: '< 2%', gpu: '0%', npu: '0%', armazenamento: '< 40 KB', bateria: 'Baixo' },
      estadoInstalacao: ESTADOS_CAPACIDADE.INTEGRADA_AO_PIPELINE,
      estadoExecucao: ESTADOS_CAPACIDADE.TESTADA,
      testesRealizados: 'Validado em testes-cortex-movel-distribuido.js (delegação com HMAC, confirmação de recebimento e failover quando Z Fold 2 está offline).',
      limitacoesConhecidas: 'Implementado e validado localmente no PC; ainda não implantado nos celulares (aguarda autorização de deploy). Nearby Connections/Wi-Fi Direct exigem plugin nativo Android no APK.',
      alternativas: ['Execução local direta no S23 Ultra (failover automático já implementado)'],
      instrucoesUtilizacao: 'Usar nucleo-rede-distribuida.js -> despacharTarefaDistribuida().'
    },
    {
      id: 'cap_criacao_midia_video_3d',
      nome: 'Geração de Imagens Local, Edição de Vídeo (FFmpeg) e Modelagem 3D',
      categoria: 'G. Criação',
      escopoEntidade: 'compartilhada',
      descricaoFuncional: 'Processamento de vídeo/áudio via FFmpeg, geração de imagens offline (Stable Diffusion Mobile / LiteRT) e utilitários 3D.',
      exemplosSolicitacoes: ['Corte este vídeo com FFmpeg', 'Gere uma imagem offline no celular', 'Renderize um modelo 3D'],
      ferramentasRelacionadas: ['FFmpeg (ausente)', 'LiteRT / MediaPipe Image Generator (não instalado)'],
      entradas: 'Prompt de imagem ou arquivo de vídeo/áudio',
      saidas: 'Imagem gerada ou mídia processada',
      dependencias: ['ffmpeg (Termux)', 'Modelo difusão quantizado INT8/FP16 (~2-4 GB) ou runtime Android LiteRT/NNAPI'],
      aparelhoCompativel: ['s23-ultra-matriz'],
      modelosNecessarios: ['SD 1.5 / SDXL Turbo quantizado mobile (não baixado)'],
      permissoes: 'Instalação e download pesado (PROIBIDO sem autorização expressa — Seção 9)',
      custoFinanceiro: 'R$ 0,00',
      consumoEstimado: { ram: '3 a 5 GB (pico)', cpu: 'Muito Alto', gpu: 'Alto (Adreno 740 no S23)', npu: 'Hexagon NPU via Qualcomm QNN/LiteRT no APK (não via Termux CLI)', armazenamento: '2 a 5 GB', bateria: 'Alto' },
      estadoInstalacao: ESTADOS_CAPACIDADE.CONHECIDA,
      estadoExecucao: ESTADOS_CAPACIDADE.SUSPENSA_OU_INDISPONIVEL,
      testesRealizados: 'Verificada ausência de ffmpeg e modelos de geração no S23 Ultra e Z Fold 2 em 19/11/2026.',
      limitacoesConhecidas: 'ComfyUI completo não é viável em Termux Android sem GPU CUDA; exige runtime móvel (LiteRT/Qualcomm QNN no APK) ou FFmpeg Termux para vídeo.',
      alternativas: ['Instalar apenas `pkg install ffmpeg` (leve, ~40 MB) no Termux para áudio/vídeo quando autorizado'],
      instrucoesUtilizacao: 'Indisponível no momento. Informar honestamente a dependência ausente.'
    }
  ];
}

function carregarMapaVivo() {
  garantirDados();
  try {
    if (fs.existsSync(PATH_MAPA)) {
      const parsed = JSON.parse(fs.readFileSync(PATH_MAPA, 'utf8'));
      if (parsed && Array.isArray(parsed.capacidades) && parsed.capacidades.length > 0) {
        return parsed;
      }
    }
  } catch (_) {}

  const mapaInicial = {
    versao: '1.0.0',
    atualizadoEm: new Date().toISOString(),
    hardwareVerificado: PERFIL_HARDWARE_REAL,
    estadosOficiais: ESTADOS_CAPACIDADE,
    capacidades: gerarCatalogoBase()
  };
  salvarMapaVivo(mapaInicial);
  return mapaInicial;
}

function salvarMapaVivo(mapa) {
  garantirDados();
  try {
    mapa.atualizadoEm = new Date().toISOString();
    fs.writeFileSync(PATH_MAPA, JSON.stringify(mapa, null, 2), 'utf8');
  } catch (_) {}
}

/**
 * Mecanismo de atualização cognitiva (Seção 3):
 * Atualiza o estado de uma capacidade no Mapa Vivo e registra evento rastreável
 * para que Ícaro e Elara passem a conhecer imediatamente a mudança no próximo turno.
 */
function atualizarEstadoCapacidade(capacidadeId, { estadoInstalacao, estadoExecucao, notaTeste, motivo = 'atualizacao_operacional' } = {}) {
  const mapa = carregarMapaVivo();
  const alvo = mapa.capacidades.find(c => c.id === capacidadeId);
  if (!alvo) {
    return { ok: false, erro: `Capacidade "${capacidadeId}" não encontrada no Mapa Vivo.` };
  }
  const estadoAnterior = {
    estadoInstalacao: alvo.estadoInstalacao,
    estadoExecucao: alvo.estadoExecucao
  };
  if (estadoInstalacao) alvo.estadoInstalacao = estadoInstalacao;
  if (estadoExecucao) alvo.estadoExecucao = estadoExecucao;
  if (notaTeste) alvo.testesRealizados = notaTeste;

  salvarMapaVivo(mapa);

  const evento = {
    idEvento: 'cap_ev_' + Date.now().toString(36),
    em: new Date().toISOString(),
    capacidadeId,
    nome: alvo.nome,
    estadoAnterior,
    estadoNovo: { estadoInstalacao: alvo.estadoInstalacao, estadoExecucao: alvo.estadoExecucao },
    motivo
  };
  try {
    fs.appendFileSync(PATH_EVENTOS, JSON.stringify(evento) + '\n', 'utf8');
  } catch (_) {}

  return { ok: true, evento, capacidade: alvo };
}

/**
 * Consciência Operacional (Seção 3):
 * Consulta o Mapa Vivo de Capacidades sob a perspectiva de Ícaro ou Elara,
 * separando capacidades próprias, compartilhadas, delegadas ao Z Fold 2 e indisponíveis.
 */
function consultarCapacidadesParaEntidade(entidade, consultaTexto = '') {
  const ent = normalizarEntidade(entidade);
  const mapa = carregarMapaVivo();
  const todas = mapa.capacidades || [];

  const proprias = todas.filter(c => c.escopoEntidade === ent);
  const compartilhadas = todas.filter(c => c.escopoEntidade === 'compartilhada');
  const acessiveis = [].concat(proprias, compartilhadas);

  const operacionais = acessiveis.filter(c => c.estadoExecucao === ESTADOS_CAPACIDADE.OPERACIONAL);
  const indisponiveis = acessiveis.filter(c => c.estadoExecucao === ESTADOS_CAPACIDADE.SUSPENSA_OU_INDISPONIVEL);
  const noZFold = acessiveis.filter(c => Array.isArray(c.aparelhoCompativel) && c.aparelhoCompativel.includes('zfold2-no-complementar'));

  let correspondencias = [];
  const qNorm = semAcento(consultaTexto);
  if (qNorm.trim()) {
    const tokens = qNorm.split(/[^a-z0-9]+/).filter(t => t.length >= 3);
    correspondencias = acessiveis
      .map(c => {
        const alvo = semAcento([
          c.nome,
          c.categoria,
          c.descricaoFuncional,
          (c.exemplosSolicitacoes || []).join(' '),
          (c.ferramentasRelacionadas || []).join(' '),
          (c.limitacoesConhecidas || '')
        ].join(' '));
        let score = 0;
        for (const t of tokens) {
          if (alvo.includes(t)) score += 3;
        }
        return { capacidade: c, score };
      })
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(x => ({
        id: x.capacidade.id,
        nome: x.capacidade.nome,
        escopo: x.capacidade.escopoEntidade,
        aparelhoCompativel: x.capacidade.aparelhoCompativel,
        estadoInstalacao: x.capacidade.estadoInstalacao,
        estadoExecucao: x.capacidade.estadoExecucao,
        ferramentasRelacionadas: x.capacidade.ferramentasRelacionadas,
        limitacoesConhecidas: x.capacidade.limitacoesConhecidas,
        alternativas: x.capacidade.alternativas,
        precisaAutorizacao: /autoriza/i.test(String(x.capacidade.permissoes || ''))
      }));
  }

  return {
    entidade: ent,
    atualizadoEm: mapa.atualizadoEm,
    resumo: {
      totalAcessiveis: acessiveis.length,
      proprias: proprias.length,
      compartilhadas: compartilhadas.length,
      operacionais: operacionais.length,
      suspensasOuIndisponiveis: indisponiveis.length,
      disponiveisNoZFold2: noZFold.length
    },
    proprias: proprias.map(c => ({ id: c.id, nome: c.nome, estado: c.estadoExecucao, aparelhos: c.aparelhoCompativel })),
    compartilhadas: compartilhadas.map(c => ({ id: c.id, nome: c.nome, estado: c.estadoExecucao, aparelhos: c.aparelhoCompativel })),
    correspondencias
  };
}

/**
 * Gera bloco compacto para o montador de prompt (`nucleo-montador-prompt.js`),
 * permitindo que Ícaro e Elara consultem o Mapa Vivo ANTES de responder que não conseguem algo.
 */
function obterBlocoConscienciaOperacional(entidade, pergunta = '') {
  const ent = normalizarEntidade(entidade);
  const pNorm = semAcento(pergunta);
  const perguntaSobreCapacidade = /\b(consegue|conseguem|pode fazer|ferramenta|ferramentas|capacidade|capacidades|oficina|pdf|csv|planilha|ocr|video|ffmpeg|imagem|foto|taro|tarot|rpm|interiores|codigo|z fold|zfold|s23|delegar|pesquisa)\b/i.test(pNorm);
  if (!perguntaSobreCapacidade) return '';

  const consulta = consultarCapacidadesParaEntidade(ent, pergunta);
  const linhas = [
    `<MAPA_VIVO_CAPACIDADES entidade="${ent.toUpperCase()}" atualizacao="${consulta.atualizadoEm}">`,
    `Resumo real: ${consulta.resumo.operacionais} capacidades OPERACIONAIS (${consulta.resumo.proprias} própria(s), ${consulta.resumo.compartilhadas} compartilhadas) | ${consulta.resumo.suspensasOuIndisponiveis} indisponível(is) por dependência ausente.`
  ];

  if (consulta.correspondencias.length > 0) {
    linhas.push('Capacidades relacionadas à solicitação atual:');
    for (const c of consulta.correspondencias.slice(0, 4)) {
      linhas.push(`- [${c.estadoExecucao}] ${c.nome} (Aparelhos: ${c.aparelhoCompativel.join(', ')}) | Ferramentas: ${c.ferramentasRelacionadas.join(', ')} | Limitação real: ${c.limitacoesConhecidas}`);
    }
  }

  linhas.push('Regra de Consciência Operacional: Nunca invente que tem uma capacidade suspensa/indisponível, e nunca diga que não consegue fazer algo que consta como [8. Operacional] acima. Você tem autonomia para usar ferramentas apenas quando fizer sentido e com autorização.');
  linhas.push('</MAPA_VIVO_CAPACIDADES>');
  return linhas.join('\n');
}

module.exports = {
  ESTADOS_CAPACIDADE,
  PERFIL_HARDWARE_REAL,
  PATH_MAPA,
  PATH_EVENTOS,
  carregarMapaVivo,
  salvarMapaVivo,
  atualizarEstadoCapacidade,
  consultarCapacidadesParaEntidade,
  obterBlocoConscienciaOperacional
};
