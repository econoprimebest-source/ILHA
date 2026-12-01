'use strict';

/**
 * ============================================================================
 * TESTES DO WORKER QUÂNTICO DA ILHA (`testes-quantum-ilha.js`)
 * ============================================================================
 * Valida o critério de sucesso da seção 10 do CONTEXTO-QUANTUM.md:
 * - 100 chamadas a GET /evento retornam contrato válido
 * - Distribuição agregada dos bits passa no teste de chi-square (50/50)
 * - Eventos surgem nas faixas de probabilidade esperadas
 * - Tratamento de erro de parâmetro e rota desconhecida
 *
 * Uso (com o worker rodando em outra janela):
 *   node testes-quantum-ilha.js
 *
 * Sai com código 0 = PASS, 1 = FAIL.
 * ============================================================================
 */

const http = require('http');

const HOST = '127.0.0.1';
const PORTA = 8815;
const TOTAL_CHAMADAS = 100;
const CONCORRENCIA = 8;
const BITS_POR_CHAMADA = 100;
const CHI_QUADRADO_CRITICO_DF1 = 3.841; // α = 0.05
const TIPOS_EVENTO_VALIDOS = ['pantera', 'tempestade', 'milagre', 'vento', 'calmaria'];

const EVENTOS_ESPERADOS = {
  pantera: 0.05,
  tempestade: 0.10,
  milagre: 0.08,
  vento: 0.15,
  calmaria: 0.62
};

function get(caminho) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: HOST, port: PORTA, path: caminho, method: 'GET', timeout: 30000 }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const txt = Buffer.concat(chunks).toString('utf8');
        try {
          resolve({ status: res.statusCode, body: JSON.parse(txt || '{}') });
        } catch (e) {
          resolve({ status: res.statusCode, body: { _erroParse: e.message, _raw: txt.slice(0, 200) } });
        }
      });
    });
    req.on('timeout', () => req.destroy(new Error('Timeout na requisição')));
    req.on('error', reject);
    req.end();
  });
}

function validarContrato(body) {
  const erros = [];
  if (typeof body.timestamp !== 'string') erros.push('timestamp ausente');
  if (body.fonte !== 'qiskit-aer-local') erros.push(`fonte inesperada: ${body.fonte}`);
  if (body.bits_gerados !== BITS_POR_CHAMADA) erros.push(`bits_gerados: ${body.bits_gerados}`);
  if (typeof body.valor_quantico !== 'number' || body.valor_quantico < 0 || body.valor_quantico > 1) {
    erros.push(`valor_quantico inválido: ${body.valor_quantico}`);
  }
  if (body.zeros + body.uns !== body.bits_gerados) erros.push('zeros + uns != bits_gerados');
  if (!body.evento) erros.push('evento ausente');
  else {
    if (!TIPOS_EVENTO_VALIDOS.includes(body.evento.tipo)) erros.push(`tipo inválido: ${body.evento.tipo}`);
    if (typeof body.evento.prob !== 'number') erros.push('prob inválida');
    if (typeof body.evento.descricao !== 'string') erros.push('descricao inválida');
    // Coerência valor_quantico x faixa do evento escolhido
    const v = body.valor_quantico;
    const faixas = {
      pantera: v < 0.05,
      tempestade: v >= 0.05 && v < 0.15,
      milagre: v >= 0.15 && v < 0.23,
      vento: v >= 0.23 && v < 0.38,
      calmaria: v >= 0.38
    };
    if (faixas[body.evento.tipo] === false) {
      erros.push(`evento ${body.evento.tipo} fora da faixa (valor=${v})`);
    }
  }
  return erros;
}

async function executarEmLote(total, concorrencia, fn) {
  const resultados = [];
  let proximo = 0;
  const trilhas = Array.from({ length: Math.min(concorrencia, total) }, async () => {
    while (proximo < total) {
      const i = proximo++;
      resultados[i] = await fn(i);
    }
  });
  await Promise.all(trilhas);
  return resultados;
}

function chiQuadrado5050(zeros, uns) {
  const total = zeros + uns;
  const esperado = total / 2;
  return (Math.pow(zeros - esperado, 2) + Math.pow(uns - esperado, 2)) / esperado;
}

async function main() {
  const falhas = [];
  const contagemEventos = {};
  let somaZeros = 0;
  let somaUns = 0;

  console.log(`[teste] Fazendo ${TOTAL_CHAMADAS} chamadas a GET /evento (concorrência ${CONCORRENCIA})...`);

  let respostas;
  try {
    respostas = await executarEmLote(TOTAL_CHAMADAS, CONCORRENCIA, () => get('/evento'));
  } catch (e) {
    console.error(`[teste] FAIL — não foi possível falar com o worker: ${e.message}`);
    console.error('[teste] Suba o worker: node worker-quantum-ilha.js');
    process.exit(1);
  }

  for (let i = 0; i < respostas.length; i++) {
    const r = respostas[i];
    if (r.status !== 200) {
      falhas.push(`chamada ${i}: status ${r.status} — ${JSON.stringify(r.body).slice(0, 150)}`);
      continue;
    }
    const erros = validarContrato(r.body);
    if (erros.length) falhas.push(`chamada ${i}: ${erros.join('; ')}`);
    somaZeros += r.body.zeros || 0;
    somaUns += r.body.uns || 0;
    const tipo = r.body.evento && r.body.evento.tipo;
    if (tipo) contagemEventos[tipo] = (contagemEventos[tipo] || 0) + 1;
  }

  // --- Chi-square da distribuição de bits agregada (df=1) ---
  const qui2 = chiQuadrado5050(somaZeros, somaUns);
  const totalBits = somaZeros + somaUns;
  const passaQui2 = qui2 <= CHI_QUADRADO_CRITICO_DF1;

  console.log(`\n[teste] Bits agregados: ${somaZeros} zeros / ${somaUns} uns (total ${totalBits})`);
  console.log(`[teste] Chi-square = ${qui2.toFixed(4)} (crítico df=1, α=0.05: ${CHI_QUADRADO_CRITICO_DF1}) → ${passaQui2 ? 'PASS' : 'FAIL'}`);
  if (!passaQui2) falhas.push(`chi-square rejeitado: ${qui2.toFixed(4)} > ${CHI_QUADRADO_CRITICO_DF1}`);

  // --- Distribuição de eventos (chi-square df=4, α=0.01 para poupar flakiness) ---
  const CHI_QUADRADO_CRITICO_DF4 = 13.277;
  console.log('\n[teste] Distribuição de eventos (esperado com 100 chamadas):');
  let qui2Eventos = 0;
  for (const [tipo, prob] of Object.entries(EVENTOS_ESPERADOS)) {
    const obs = contagemEventos[tipo] || 0;
    const esp = prob * TOTAL_CHAMADAS;
    qui2Eventos += Math.pow(obs - esp, 2) / esp;
    console.log(`[teste]   ${tipo.padEnd(11)} observado ${String(obs).padStart(3)}  esperado ~${esp.toFixed(1)}`);
  }
  const passaEventos = qui2Eventos <= CHI_QUADRADO_CRITICO_DF4;
  console.log(`[teste] Chi-square eventos = ${qui2Eventos.toFixed(4)} (crítico df=4, α=0.01: ${CHI_QUADRADO_CRITICO_DF4}) → ${passaEventos ? 'PASS' : 'FAIL'}`);
  if (!passaEventos) falhas.push(`chi-square de eventos rejeitado: ${qui2Eventos.toFixed(4)} > ${CHI_QUADRADO_CRITICO_DF4}`);

  // --- Testes de erro ---
  console.log('\n[teste] Validando tratamento de erros...');
  const rBits = await get('/evento?bits=abc');
  if (rBits.status !== 400) falhas.push(`bits=abc deveria dar 400, deu ${rBits.status}`);
  const rRota = await get('/rota-inexistente');
  if (rRota.status !== 404) falhas.push(`rota inexistente deveria dar 404, deu ${rRota.status}`);
  console.log(`[teste]   bits=abc → ${rBits.status} | rota errada → ${rRota.status}`);

  // --- Veredito ---
  console.log('\n========================================');
  if (falhas.length === 0) {
    console.log(`[teste] PASS — ${TOTAL_CHAMADAS} chamadas válidas, chi-square OK, erros tratados.`);
    process.exit(0);
  }
  console.log(`[teste] FAIL — ${falhas.length} problema(s):`);
  for (const f of falhas.slice(0, 20)) console.log(`  - ${f}`);
  process.exit(1);
}

main();
