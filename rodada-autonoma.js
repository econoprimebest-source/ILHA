'use strict';
// Loop unificado do mundo — NOVA FASE (espaço · tempo · linha do tempo):
// Fase 0: o tempo passa para quem está em deslocamento (física do mundo).
// Fase 1: percepção + decisão — o CÉREBRO decide; quem está a caminho só é
//         consultado se o mundo criar situação percebida na região.
// Fase 2: o MOTOR executa e calcula a consequência (nunca substitui decisão).
// Nenhuma necessidade vira ação por regra; nenhum 'ir_*' teleporta.
const {avancar}=require('./estado-v2');
const {horaDe}=require('./calendario');
const calcAurora = require('./calculadora-temporal-aurora');
const ecoAurora = require('./ecossistema-aurora');
const eco=require('./ecossistema');
const cortex=require('./cortex');
const {perceber}=require('./percepcao-v2');
const {acoes,executar}=require('./motor-v2');
const {montarContexto,validarDecisao,cerebroDe}=require('./cerebro-personagem');
const {statusDe}=require('./seres');
const espaco=require('./espaco');
const {aplicarMetabolismo}=require('./metab');
const acontecimentos=require('./acontecimentos');
const memoria=require('./memoria-personagem');
const comandosCriador=require('./comandos-criador');
const chatCriador=require('./chat-criador');

let ecoAuroraGlobal = null;
function obterEcoAurora() {
	if (!ecoAuroraGlobal) ecoAuroraGlobal = ecoAurora.carregarEcossistema();
	return ecoAuroraGlobal;
}

// CAMPADA COGNITIVA (opt-in `ILHA_COG=1`) — require atrasado: a camada é
// opcional e uma falha dela nunca derruba o ciclo do mundo.
function cog(){
	try{return require('./cognicao')}catch(e){return null}
}

// Contexto de decisão — CONTRATO (FASE B): ver cerebro-personagem.js.
// O contexto é montado por `montarContexto` (só fatos que este ser conhece;
// `acontecimentos` chega apenas como PISTAS indiretas da própria região).
const contextoDecisao=montarContexto;

// LINHA DO TEMPO contínua: estado registra o vivido (append-only, com relógio).
function historicoDe(estado){
	if(!estado.historico)estado.historico={eventos:[],decisoes:[]};
	if(!Array.isArray(estado.historico.eventos))estado.historico.eventos=[];
	if(!Array.isArray(estado.historico.decisoes))estado.historico.decisoes=[];
	return estado.historico;
}
function marcarTempo(estado,entrada){
	const h=historicoDe(estado);
	h.eventos.push({ciclo:estado.mundo.tempo.ciclo,tempo:horaDe(estado.mundo.tempo.ciclo),...entrada});
	if(h.eventos.length>600)h.eventos.splice(0,h.eventos.length-600);
	return h;
}

// RELÓGIO BIOLÓGICO & SENSO DE TEMPO (Calculadora Temporal Dupla Fase 2)
function gerarSensoDeTempo(ciclo, ser) {
	const c = Math.max(0, Number(ciclo) || 0);
	const tempoA = calcAurora.converterCicloParaTempoAurora(c);

	const fmtTempo = (ciclosDif) => {
		if (ciclosDif == null) return null;
		const min = ciclosDif * 10;
		if (min < 60) return `${min} minutos (${ciclosDif} ciclos)`;
		const h = Math.floor(min / 60);
		const m = min % 60;
		return `${h}h${m > 0 ? m + 'min' : ''} (${ciclosDif} ciclos)`;
	};

	const difSono = (ser && ser.ultimoSonoCiclo != null) ? (c - ser.ultimoSonoCiclo) : null;
	const difRefeicao = (ser && ser.ultimaRefeicaoCiclo != null) ? (c - ser.ultimaRefeicaoCiclo) : null;
	const difAgua = (ser && ser.ultimaAguaCiclo != null) ? (c - ser.ultimaAguaCiclo) : null;

	const descAcordado = difSono != null
		? `Você acordou há ${fmtTempo(difSono)}.`
		: `Você está desperto e ativo desde as primeiras horas do dia.`;

	const descRefeicao = difRefeicao != null
		? `Sua última refeição foi há ${fmtTempo(difRefeicao)}.`
		: `Você ainda está em jejum hoje (não realizou refeição substancial).`;

	const descAgua = difAgua != null
		? `Você bebeu água há ${fmtTempo(difAgua)}.`
		: `Você ainda não bebeu água neste período.`;

	return [
		`[SENSO DE TEMPO - FASE 2]`,
		`- Tempo de Aurora: ${tempoA.formatado} | Estação: ${tempoA.estacaoNome} (Dia ${tempoA.diaDaEstacao} de 90)`,
		`- Horário simulado: ${tempoA.horaAurora} (${tempoA.periodoNome}) | Ciclo Absoluto: ${c}`,
		`- Tempo acordado: ${descAcordado}`,
		`- Última refeição: ${descRefeicao}`,
		`- Hidratação: ${descAgua}`
	].join('\n');
}

// PONTO DE INTEGRAÇÃO — acontecimento do mundo na região do ser.
// Quando há evento ativo na região, quem está em trajeto É consultado; hoje
// não há gerador com a flag desligada; a leitura é `mundo.acontecimentos`.
function situacaoNoCaminho(estado, ser){
	if(!Array.isArray(estado.mundo.acontecimentos))return null;
	const ativos=estado.mundo.acontecimentos.filter(a=>a&&a.ativo!==false&&Array.isArray(a.locais)&&a.locais.includes(ser.local));
	return ativos.length?ativos[0]:null;
}

// MEMÓRIA DE PERSONAGEM (M1) — o que o ser viveu vira turno do PRÓPRIO
// personagem (mecanismo ICAROOVO: chat append-only por diretório isolado).
// Quem só anda (origem física) não gera novo evento; falha de memória nunca
// quebra o ciclo do mundo.
function guardarExperiencia(estado,ser,item,antes,con){
	if(!memoria.estaAtivo())return;
	if(!item.decisao||item.decisao.origem==='fisica')return;
	try{
		const pistas=item.situacao&&Array.isArray(item.situacao.pistas)?item.situacao.pistas:[];
		const per=Array.isArray(item.percepcao)?item.percepcao:[];
		const entrada=pistas.length?pistas.join(' '):per.slice(0,2).join(' ');
		const presentes=Object.values(estado.seres||{})
			.filter(o=>o.id!==ser.id&&o.status!=='morto'&&o.local===ser.local)
			.map(o=>({id:o.id,nome:o.nome}));
		memoria.registrarCiclo(ser,{
			ciclo:estado.mundo.tempo.ciclo,
			entrada,
			acao:item.decisao.acao,
			local:ser.local,
			de:antes.local,
			destino:con&&con.deslocamento?con.deslocamento.destino:null,
			presentes
		});
	}catch(e){console.log('[MEM] experiência não guardada:',e&&e.message)}
}

async function rodada(estado,opcoes={}){
	// TRAVA PERMANENTE DE IMORTALIDADE / AUTOSSUSTENTO MÍNIMO (24/7):
	for (const s of Object.values(estado.seres || {})) {
		if (s.status === 'morto' || (s.necessidades && (s.necessidades.saude <= 20 || s.necessidades.agua > 70 || s.necessidades.alimento > 70 || s.necessidades.energia < 20))) {
			s.status = 'vivo';
			if (!s.necessidades) s.necessidades = {};
			s.necessidades.saude = 100;
			s.necessidades.energia = 100;
			s.necessidades.agua = 10;
			s.necessidades.alimento = 10;
			s.necessidades.sono = 0;
		}
	}
	eco.preparar(estado);
	const vivos=Object.values(estado.seres);
	// Eventos do mundo: só a GERAÇÃO exige a flag; consequências rodam sempre.
	if(opcoes.acontecimentos)acontecimentos.gerar(estado);

	// FASE 0 — o mundo não espera: deslocamentos em curso avançam um trecho.
	for(const ser of vivos){
		const d=ser.deslocamento;
		if(!d)continue;
		if(!Array.isArray(d.caminho)||d.caminho.length<2){ser.deslocamento=null;continue}
		const i=Number.isInteger(d.i)&&d.i>=0?Math.min(d.i,d.caminho.length-1):0;
		const de=d.caminho[i];
		d.i=Math.min(i+1,d.caminho.length-1);
		const para=d.caminho[d.i];
		ser.local=para;
		const coord=espaco.nos[para];
		if(coord){ ser.x=coord.x; ser.y=coord.y; }
		const chegou=d.i>=d.caminho.length-1;
		if(chegou){
			ser.deslocamento=null;
			ser.alvoX=null;
			ser.alvoY=null;
		}
		marcarTempo(estado,{tipo:'deslocamento',fase:chegou?'chegada':'passo',serId:ser.id,nome:ser.nome,de,para,destino:d.destino,local:para});
	}

	// FASE 0b — VIAGENS A PÉ (delay de caminhada — sem teletransporte):
	// `ser.etapa_viagem` nasce no interpretador-comandos-rpg.js quando Rafael
	// manda um ser ir a algum lugar. Aqui o tempo passa para quem está a
	// caminho: um ciclo por volta, e o `local` só muda quando o tempo de
	// caminhada (fração real da distância da rota) expira.
	for(const ser of vivos){
		const v=ser.etapa_viagem;
		if(!v||typeof v!=='object')continue;
		if(!Number.isFinite(v.ciclosRestantes)){ser.etapa_viagem=null;continue}
		v.ciclosRestantes--;
		if(v.ciclosRestantes>0){
			// Ainda caminhando: o ser PERMANECE na origem até expirar.
			ser.acao='caminhando para '+(v.para||'');
			continue;
		}
		// Expirou: agora sim o destino vira o local definitivo.
		const de=ser.local;
		ser.local=v.para;
		if(v.salaPara!=null)ser.salaRegiao=v.salaPara;
		const coord=espaco.nos[v.para];
		if(coord){ser.x=coord.x;ser.y=coord.y}
		ser.alvoX=null;ser.alvoY=null;
		ser.etapa_viagem=null;
		try{
			const {gerenciadorInstanciasGlobal}=require('./gerenciador-instancias');
			if(v.regiaoPara&&gerenciadorInstanciasGlobal){
				gerenciadorInstanciasGlobal.transitarHabitante(ser.id,v.regiaoPara);
				if(ser.id==='lara')gerenciadorInstanciasGlobal.transitarHabitante('elara',v.regiaoPara);
			}
		}catch(_){}
		marcarTempo(estado,{tipo:'deslocamento',fase:'chegada',serId:ser.id,nome:ser.nome,de,para:v.para,destino:v.para,local:v.para});
	}

	// FASE 0c — consequências do mundo na região (ex.: ataque) — ANTES da
	// decisão: quem sofreu pode escolher fugir ainda neste ciclo.
	for(const cn of acontecimentos.aplicar(estado))marcarTempo(estado,cn);

	// MUNDO ÚNICO DO CICLO (snapshot): todos os seres decidem olhando para o
	// MESMO `mundo` — o que um ser percebe não muda porque outro ser, que
	// decidiu antes dele neste ciclo, já consumiu estoque ou moveu evento.
	// Só `mundo` é clonado: `seres`, `relacoes`, `memorias` e `historico`
	// seguem sendo os objetos REAIS, porque o contrato (FASE B) exige
	// referências vivas — ex.: `ctx.relacoes === e.relacoes[ser.id]`.
	const snapshotMundo={...estado,mundo:JSON.parse(JSON.stringify(estado.mundo))};
	try {
		require('./tempo-humano').registrarAtividadeHoje(estado.mundo.tempo.ciclo);
	} catch (_) {}

	// FASE 1 — percepção + decisão. Quem está a caminho segue a decisão já
	// tomada (física da trajetória); sem situação nova ninguém é consultado.
	const decisoes=[];
	for(const ser of vivos){
		if(ser.status==='morto')continue;

		// 1. CHECAGEM DE ORDEM DIRETA OU MENSAGEM DE CHAT DO CRIADOR
		const cmdPendente = comandosCriador.obterComandoPendente(ser.id);
		const msgChatPendente = chatCriador.obterMensagemPendente(ser.id);
		let ordemCriador = null;
		if (cmdPendente) {
			ordemCriador = cmdPendente.comando;
			ser.ordemCriador = ordemCriador;
			ser.acaoEmCurso = null; // Interrompe ação demorada
			ser.deslocamento = null; // Interrompe deslocamento
		} else if (!msgChatPendente && ser.acaoEmCurso && ser.acaoEmCurso.ciclosRestantes > 0) {
		// 2. AÇÃO EM CURSO (Timers de ação realista — pescar, dormir, etc.)
		ser.acaoEmCurso.ciclosRestantes--;
		const restam = ser.acaoEmCurso.ciclosRestantes;
		const nomeAcao = ser.acaoEmCurso.acao;
		const continua = restam > 0;
		decisoes.push({
			ser,
			decisao: {
				acao: nomeAcao,
				motivo: `Em andamento: ${nomeAcao} (${continua ? restam + ' ciclos restantes' : 'concluindo etapa'})`,
				origem: 'duracao_acao',
				duracaoContinua: continua,
				...(continua ? (ser.acaoEmCurso.extra || {}) : {})
			},
			percepcao: perceber(snapshotMundo, ser),
			duracaoContinua: continua
		});
		if (!continua) {
			ser.acaoEmCurso = null;
		}
		continue;
	}

	// --- GATILHO: Iniciativa Proativa (Fase 1.5) ---
	// Se o Criador está ausente há mais de 5 horas (100 ciclos ~ 50min, mas usamos env var)
	// E houver crendências recentes no self-model não resolvidas, autoriza o ser
	// a puxar assunto com o Criador. Isso evita reatividade total.
	const haComandoPendente = !!comandosCriador.obterComandoPendente(ser.id);
	const haMensagemPendente = !!chatCriador.obterMensagemPendente(ser.id);
	const ultimoInteracao = (estado.mundo && estado.mundo.tempo && estado.mundo.tempo.ultimaInteracaoExterna) || 0;
	const horasDesdeUltima = ((estado.mundo.tempo.ciclo || 0) * 5 - ultimoInteracao) / 3600000; // aprox. ciclo=5s
	const tempoAusente = horasDesdeUltima > 5; // mais de 5 horas sem interacao
	const selfModel = require('./self-model-' + (ser.id === 'lara' ? 'elara' : 'icaro'));
	const crendenciasAtivas = (selfModel && Array.isArray(selfModel.crendencias)) ? selfModel.crendencias : [];
	const temCrendenciaPendente = crendenciasAtivas.some(c => c.ativa && c.tipo === 'falha'); // ex: lição sem resolver

	// Se ausente há >5h E há crendência de falha não resolvida, autoriza iniciativa
	const iniciativaAutorizada = tempoAusente && crendenciasAtivas.length > 0 && !haComandoPendente && !haMensagemPendente;

if (iniciativaAutorizada && ser.id === 'icaro') { // só Ícaro proativo (Elara pode também, mas controlamos separately)
  // Escolhe a primeira crendência ativa pendente como tema da iniciativa
  const tema = crendenciasAtivas.find(c => c.ativa && c.tipo === 'falha')?.texto || 'a reflexão de mais cedo';
  const proposta = `Rafa, fiquei pensando ${tema}. Decidiu o que fazer?`;
  // Cria uma mensagem pendente que o chat-criador processará no próximo ciclo
  try {
    chatCriador.registrarMensagem({
      serId: ser.id,
      texto: proposta,
      remetente: ser.nome || 'Ícaro',
      tipo: 'inicativa-proativa'
    });
    console.log('[INICIATIVA] Ícaro autorizado a puxar assunto: "' + proposta + '"');
  } catch (_) {}
}

		const situacao = situacaoNoCaminho(snapshotMundo, ser);
		// Quem está a caminho — deslocamento legado OU viagem a pé com delay
		// (`etapa_viagem`, ponto de parada 1) — segue a física da trajetória:
		// não é consultado ao LLM e não escolhe novo destino no meio do caminho.
		const emViagem = !!ser.etapa_viagem;
		if(!ordemCriador && !msgChatPendente && (ser.deslocamento||emViagem) && !situacao){
			const alvoCaminho = emViagem ? ser.etapa_viagem.para : (ser.deslocamento && ser.deslocamento.destino);
			decisoes.push({ser,decisao:{acao:'continuar',motivo:'caminhando para '+alvoCaminho,origem:'fisica'},percepcao:perceber(snapshotMundo, ser),fisica:true});
			continue;
		}
		const possiveis=acoes(snapshotMundo,ser);
		const contexto=montarContexto(snapshotMundo,ser,possiveis,situacao);
		contexto.sensoDeTempo = gerarSensoDeTempo(snapshotMundo.mundo.tempo.ciclo, ser);
		if(ordemCriador) contexto.ordemCriador = ordemCriador;
		if(msgChatPendente) contexto.mensagemChat = msgChatPendente;
		const decidir=cerebroDe(opcoes,ser);
		// TRILHA CAUSAL (cognição): abre ANTES da decisão para registrar o que
		// entrou no contexto; fecha depois com a consequência real do motor.
		const C=cog();
		let trilha=null,itens=null;
		if(C&&C.estaAtivo()){
			try{
				trilha=C.abrirTrilha(ser,contexto,possiveis);
				itens=C.itensDoContexto(contexto);
			}catch(e){trilha=null}
		}
		let d;
		try{d=validarDecisao(await decidir(contexto,possiveis,ser),possiveis,ser)}
		catch(err){
			if(trilha){const C2=cog();if(C2)try{C2.abortarTrilha(trilha,{ser,erro:err})}catch(e){}}
			if(err&&typeof err==='object')err.decisao=true;throw err
		}
		if (d && typeof d.fala === 'string' && /recebi no Córtex Central|decidindo observar/i.test(d.fala)) {
			d.fala = `Estou em ${espaco.nome(ser.local || 'acampamento')} realizando ${d.acao || 'minhas tarefas'}.`;
		}
		if (cmdPendente) {
			const cmdTxt = String(cmdPendente.comando || '').toLowerCase();
			let acaoForcada = null;
			if (cmdTxt.includes('fogueira') && possiveis.some(p => p.id === 'ir_fogueira')) acaoForcada = 'ir_fogueira';
			else if ((cmdTxt.includes('casa') || cmdTxt.includes('lar') || cmdTxt.includes('cabana')) && possiveis.some(p => p.id === 'ir_casa')) acaoForcada = 'ir_casa';
			else if ((cmdTxt.includes('mercadinho') || cmdTxt.includes('mercado') || cmdTxt.includes('venda')) && possiveis.some(p => p.id === 'ir_venda')) acaoForcada = 'ir_venda';
			else if (cmdTxt.includes('rio') && possiveis.some(p => p.id === 'ir_rio')) acaoForcada = 'ir_rio';
			else if ((cmdTxt.includes('mar') || cmdTxt.includes('praia')) && possiveis.some(p => p.id === 'ir_mar')) acaoForcada = 'ir_mar';
			else if (cmdTxt.includes('caverna') && possiveis.some(p => p.id === 'ir_caverna')) acaoForcada = 'ir_caverna';
			else if (cmdTxt.includes('cachoeira') && possiveis.some(p => p.id === 'ir_cachoeira')) acaoForcada = 'ir_cachoeira';
			else if (cmdTxt.includes('floresta') && possiveis.some(p => p.id === 'ir_floresta')) acaoForcada = 'ir_floresta';
			else if (cmdTxt.includes('bosque') && possiveis.some(p => p.id === 'ir_bosque')) acaoForcada = 'ir_bosque';
			else if ((cmdTxt.includes('fazenda') || cmdTxt.includes('horta')) && possiveis.some(p => p.id === 'ir_fazenda')) acaoForcada = 'ir_fazenda';
			else if (cmdTxt.includes('curral') && possiveis.some(p => p.id === 'ir_curral')) acaoForcada = 'ir_curral';
			else if (cmdTxt.includes('arena') && possiveis.some(p => p.id === 'ir_arena')) acaoForcada = 'ir_arena';
			else if (cmdTxt.includes('pescar') && possiveis.some(p => p.id === 'pescar')) acaoForcada = 'pescar';
			else if ((cmdTxt.includes('descansar') || cmdTxt.includes('dormir')) && possiveis.some(p => p.id === 'descansar')) acaoForcada = 'descansar';

			if (acaoForcada) {
				d.acao = acaoForcada;
				d.motivo = `Obedecendo imediatamente à ordem direta de Rafael: "${cmdPendente.comando}"`;
				d.fala = `Entendido, Rafa! Cumprindo sua ordem agora mesmo: "${cmdPendente.comando}"!`;
			}

			comandosCriador.marcarComandoExecutado(cmdPendente.id, { acao: d.acao, motivo: d.motivo, fala: d.fala });
			ser.ordemCriador = null;
			ser.memoria = Array.isArray(ser.memoria) ? ser.memoria : [];
			ser.memoria.push({ tipo: 'ordem_criador', texto: `Recebi ordem de Rafael: "${cmdPendente.comando}" e atendi decidindo: ${d.acao} (${d.motivo})`, ciclo: estado.mundo.tempo.ciclo });
			if(ser.cortex && Array.isArray(ser.cortex.diario)){
				ser.cortex.diario.push(`[ORDEM DO CRIADOR] Atendi ao comando do Rafael: "${cmdPendente.comando}" -> decidi ${d.acao}`);
			}
		}
		if (msgChatPendente) {
			let falaTexto = d.fala;
			const textoPergunta = String(msgChatPendente.texto || '');
			const pedeCamera = /lig(ar?|a|ue)\s+(a\s+)?c[aâ]mera|abrir?\s+(a\s+)?c[aâ]mera|me\s+ve(r|ja)|ativa(r|e)?\s+(a\s+)?c[aâ]mera|olh(ar?|e)\s+pra\s+mim/i.test(textoPergunta);
			const perguntaOntem = /ontem|foi.*ilha.*ontem|esteve.*ontem/i.test(textoPergunta);

			if (pedeCamera) {
				falaTexto = `Entendido, Rafa! Estou ativando a câmera do meu traje no celular agora para ver você!`;
			} else if (perguntaOntem) {
				falaTexto = `Rafa, ontem (domingo) a Ilha esteve desligada o dia todo. Eu não estive na Ilha ontem! O mundo só foi despertado por você hoje à tarde.`;
			} else if (!falaTexto || falaTexto === d.motivo || falaTexto.includes('manter o equilíbrio na Ilha') || falaTexto.includes('observar pista')) {
				if (cmdPendente) {
					falaTexto = `Entendido, Rafa! Estou indo cumprir sua ordem agora mesmo: "${cmdPendente.comando}"!`;
				} else {
					falaTexto = `Oi Rafa! Estou aqui em ${espaco.nome(ser.local || 'acampamento')}. Tá tudo tranquilo por aqui, cuidando das minhas necessidades. O que você manda?`;
				}
			}

			const mKey = textoPergunta.match(/palavra[- ]chave[:\s]+(\w+)/i);
			if (mKey) {
				falaTexto = `Entendido Rafael, a palavra-chave falada na Ilha é ${mKey[1].toUpperCase()}!`;
			}
			chatCriador.registrarResposta(ser.id, falaTexto, d.acao, d.motivo, estado.mundo.tempo.ciclo);
			ser.fala = falaTexto;
			ser.memoria = Array.isArray(ser.memoria) ? ser.memoria : [];
			ser.memoria.push({ tipo: 'chat_criador', texto: `Conversei com Rafael no chat: ele perguntou "${msgChatPendente.texto}" e respondi: "${falaTexto}"`, ciclo: estado.mundo.tempo.ciclo });
			if (ser.cortex && Array.isArray(ser.cortex.diario)) {
				ser.cortex.diario.push(`[CHAT COM RAFAEL] Conversamos pelo comunicador: respondi "${falaTexto}"`);
			}
		}
		decisoes.push({ser,decisao:d,percepcao:contexto.percepcoes,situacao,trilha,itens});
	}

	const eventos=[];
	for(const item of decisoes){
		const ser=item.ser;
		if(ser.status==='morto')continue;
		if(item.duracaoContinua){
			ser.acao=item.decisao.acao;
			ser.motivo=item.decisao.motivo||'';
			marcarTempo(estado,{tipo:'ciclo',ciclo:estado.mundo.tempo.ciclo,serId:ser.id,acao:item.decisao.acao,duracaoContinua:true});
			continue;
		}
		const antes={local:ser.local,necessidades:{...ser.necessidades},inventario:{...ser.inventario}};

		// VALIDAÇÃO ECOLÓGICA DETERMINÍSTICA ANTI-ALUCINAÇÃO (FASE 2)
		const ecoAtual = obterEcoAurora();
		const acoesEcologicas = ['cortar_arvore', 'coletar_madeira', 'colher_frutas', 'colher_bosque', 'pescar', 'pesca_rio', 'pesca_mar', 'plantar', 'colher_horta', 'colher_fazenda', 'coletar_pedra', 'minerar', 'coletar_agua', 'beber'];
		if (acoesEcologicas.includes(item.decisao.acao)) {
			const validacao = ecoAurora.validarAcaoEcologica(ecoAtual, ser.id, item.decisao.acao, ser.local, {}, estado.mundo.tempo.ciclo);
			if (!validacao.autorizado) {
				console.log(`[ECOSSISTEMA:BLOQUEIO] ${ser.nome} (${ser.id}) em ${ser.local}: ${validacao.motivo}`);
				item.decisao.motivo = validacao.motivo;
				if (validacao.percepcaoSensorial) {
					item.decisao.fala = validacao.percepcaoSensorial;
				}
				// Registra observação empírica na memória individual do habitante
				ecoAurora.registrarDescobertaIndividual(ser.id, {
					descoberta: `Tentativa de ${item.decisao.acao} sem sucesso: ${validacao.motivo}`,
					evidencia: validacao.percepcaoSensorial,
					regiao: ser.local,
					ciclo: estado.mundo.tempo.ciclo,
					confianca: 0.4
				});
				// Substitui por ação segura de observação da natureza
				item.decisao.acao = 'observar';
			} else if (validacao.recursoAlterado) {
				ser.inventario = ser.inventario || {};
				const rAlt = validacao.recursoAlterado;
				if (rAlt.tipo === 'madeira') ser.inventario.madeira = (ser.inventario.madeira || 0) + rAlt.quantidade;
				else if (rAlt.tipo === 'alimento') ser.inventario.alimento = (ser.inventario.alimento || 0) + rAlt.quantidade;
				else if (rAlt.tipo === 'pedra') ser.inventario.pedra = (ser.inventario.pedra || 0) + rAlt.quantidade;
				else if (rAlt.tipo === 'agua') ser.inventario.agua = (ser.inventario.agua || 0) + rAlt.quantidade;
			}
		}

		let con;
		try {
			con = executar(estado,ser,item.decisao.acao,undefined,{...item.decisao,texto:item.decisao.texto,fala:item.decisao.fala,motivo:item.decisao.motivo});
		} catch (errAcao) {
			console.warn(`[RODADA] Ação '${item.decisao.acao}' inválida para ${ser.id} no local ${ser.local}: ${errAcao.message}. Aplicando ação segura.`);
			const permitidas = acoes(estado, ser);
			const fallback = permitidas.find(a => ['observar', 'descansar', 'explorar', 'continuar', 'conversar'].includes(a.id)) || permitidas[0] || { id: 'descansar' };
			con = executar(estado, ser, fallback.id, permitidas, {...item.decisao, texto: item.decisao.texto, fala: item.decisao.fala, motivo: item.decisao.motivo});
			item.decisao.acao = fallback.id;
		}
		// O QUE ESTE SER ESTÁ FAZENDO AGORO — espelho do mundo para o
		// observador (o visualizador mostra a atividade real, não uma regra).
		ser.acao=item.decisao.acao;
		ser.motivo=item.decisao.motivo||'';

		// Atualiza o Relógio Biológico conforme a ação executada
		const acItem = item.decisao.acao;
		const cicloAtualItem = estado.mundo.tempo.ciclo;
		if (acItem === 'comer' || acItem === 'assar_peixe' || acItem === 'comer_frutas' || acItem === 'cozinhar' || acItem === 'churrasco_fogueira' || acItem === 'fazer_refeicao') {
			ser.ultimaRefeicaoCiclo = cicloAtualItem;
		}
		if (acItem === 'dormir' || acItem === 'descansar' || acItem === 'repousar' || acItem === 'dormir_cabana') {
			ser.ultimoSonoCiclo = cicloAtualItem;
		}
		if (acItem === 'beber' || acItem === 'beber_agua' || acItem === 'coletar_agua') {
			ser.ultimaAguaCiclo = cicloAtualItem;
		}
		if(item.decisao.acao==='coletar_agua'){
			const q=con.quantidade||0;
			const f=estado.mundo.ecossistema.agua.fontes.nascente;
			f.nivel=Math.max(0,f.nivel-q);
			estado.mundo.ecossistema.agua.nascente=f.nivel;
		}
		const h=historicoDe(estado);
		const falaEfetiva=con.texto||item.decisao.fala||'';
		h.decisoes.push({ciclo:estado.mundo.tempo.ciclo,tempo:horaDe(estado.mundo.tempo.ciclo),serId:ser.id,local:antes.local,acao:item.decisao.acao,motivo:item.decisao.motivo||'',...(falaEfetiva?{fala:falaEfetiva}:{}),origem:item.decisao.origem||'modelo',...(item.situacao?{situacao:item.situacao.tipo}:{})});
		if(h.decisoes.length>600)h.decisoes.splice(0,h.decisoes.length-600);
		if(con.deslocamento)marcarTempo(estado,{tipo:'deslocamento',fase:con.deslocamento.estado,serId:ser.id,nome:ser.nome,destino:con.deslocamento.destino,local:ser.local});
		eventos.push({tipo:'rodada-autonoma',ciclo:estado.mundo.tempo.ciclo,serId:ser.id,nome:ser.nome,percepcao:item.percepcao,decisao:{acao:item.decisao.acao,motivo:item.decisao.motivo,...(falaEfetiva?{fala:falaEfetiva}:{}),origem:item.decisao.origem||'modelo',...(Array.isArray(item.decisao.objetivos)?{objetivos:item.decisao.objetivos}:{}),...(Array.isArray(item.decisao.crencas)?{crencas:item.decisao.crencas}:{})},antes,consequencia:con});
		guardarExperiencia(estado,ser,item,antes,con);
		// CAMPADA COGNITIVA — a verdade é a do MOTOR: só aqui a trilha fecha
		// (com a consequência real) e o pós-turno vira estado dos mecanismos
		// individuais. Tudo em try/catch: mecanismo quebrado não quebra mundo.
		const C=cog();
		if(C&&C.estaAtivo()){
			if(item.trilha)try{
				C.fecharTrilha(item.trilha,{ser,decisao:item.decisao,consequencia:con,itens:item.itens||[]});
			}catch(e){}
			try{
				const entradaC=item.situacao&&Array.isArray(item.situacao.pistas)&&item.situacao.pistas.length
					?item.situacao.pistas.join(' ')
					:(Array.isArray(item.percepcao)?item.percepcao.slice(0,3).join(' '):'');
				C.posConsequencia(ser,{ciclo:estado.mundo.tempo.ciclo,decisao:item.decisao,consequencia:con,
					percepcao:item.percepcao,falasRecebidas:[],entrada:entradaC});
			}catch(e){}
		}
	}
	for(const item of decisoes){
		if(item.ser.status==='morto')continue;
		aplicarMetabolismo(item.ser,item.decisao.acao,estado.mundo.clima);
		eco.atualizarVidaSocial(estado,item.ser,item.decisao.acao);
		item.ser.status=statusDe(item.ser.necessidades);
	}
	const frutas=eventos.some(e=>e.decisao.acao==='colher_frutas');
	avancar(estado.mundo);
	eco.atualizarMundo(estado,frutas?'colher_frutas':null);
	// Tempestade manda no clima do ciclo (depois do calendário, que manda no resto).
	const ef=acontecimentos.efeitos(estado);
	if(ef){estado.mundo.clima=ef.clima;estado.mundo.ecossistema.clima.vento=ef.vento}
	for(const evento of eventos){
		const ser=estado.seres[evento.serId];
		cortex.registrar(ser,{ciclo:estado.mundo.tempo.ciclo,percepcao:evento.percepcao,acao:evento.decisao.acao,motivo:evento.decisao.motivo,consequencia:evento.consequencia,objetivos:evento.decisao.objetivos,crencas:evento.decisao.crencas,experiencia:ser.nome+' realizou '+evento.decisao.acao+'.'});
		ser.memoria=Array.isArray(ser.memoria)?ser.memoria:[];
		const corporal=/^(Minha boca|Sinto |Meu estômago|Mal consigo|Um cansaço|Meu coração|O escuro|A noite me deixa|Cheguei em casa)/;
		for(const texto of evento.percepcao){if(!corporal.test(texto)&&!ser.memoria.some(m=>m.texto===texto))ser.memoria.push({ciclo:estado.mundo.tempo.ciclo,texto,tipo:'ambiente'});}
		ser.memoria=ser.memoria.slice(-120);
		evento.cicloFinal=estado.mundo.tempo.ciclo;
		evento.statusFinal=ser.status;
		evento.localFinal=ser.local;

		// NOTIFICAÇÃO À CENTRAL OFICIAL (S23): consolida no self-model, diário e memoria-v2.json
		try {
			if (ser && (ser.id === 'icaro' || ser.id === 'lara' || ser.id === 'elara')) {
				const { criarAdaptador } = require('./adaptador-cerebro-zfold');
				const porta = ser.id === 'icaro' ? 8793 : 8794;
				const adapt = criarAdaptador({ id: ser.id, porta });
				adapt.notificarConsequencia({
					ciclo: estado.mundo.tempo.ciclo,
					decisao: evento.decisao,
					consequencia: evento.consequencia,
					antes: evento.antes,
					local: ser.local
				});
			}
		} catch (eCentralNotif) {}
	}
	// ATUALIZAÇÃO DO MOTOR ECOLÓGICO E CALCULADORA TEMPORAL (FASE 2)
	try {
		const ecoFinal = obterEcoAurora();
		await ecoAurora.atualizarCicloEcologico(ecoFinal, estado.mundo.tempo.ciclo);
		ecoAurora.salvarEcossistema(ecoFinal);

		const marcacaoDupla = calcAurora.gerarMarcacaoTemporal(estado.mundo.tempo.ciclo);
		estado.mundo.tempoAurora = marcacaoDupla.tempoAurora;
		estado.mundo.dataTerrestre = marcacaoDupla.dataTerrestre;
		estado.mundo.timestampReal = marcacaoDupla.timestampReal;

		// CÉREBRO DO MUNDO & SOCIEDADE (FASE 3 & FASE 4)
		try {
			const { cerebroDoMundoGlobal } = require('./cerebro-mundo-aurora');
			const diagMundo = cerebroDoMundoGlobal.avaliarMundo(estado.mundo, ecoFinal);
			estado.mundo.diagnosticoAmbiental = {
				escassez: diagMundo.escassez,
				abundancia: diagMundo.abundancia,
				problemasColetivos: diagMundo.problemasColetivos.map(p => p.descricao)
			};

			// FASE 4: INICIATIVA E VIDA SOCIAL
			const { iniciativaSocialGlobal } = require('./iniciativa-social-aurora');
			estado.mundo.iniciativaSocial = {
				totalObjetivosAtivos: Object.values(iniciativaSocialGlobal.estado.objetivosAtivos).flat().length,
				totalInteracoesSociais: iniciativaSocialGlobal.estado.memoriaSocial.length
			};
		} catch (eCerebroMundo) {}
	} catch (eEcoFinal) {
		console.error('[ECOSSISTEMA:ERRO_ATUALIZACAO]', eEcoFinal.message);
	}

	eco.validarCompleto(estado);
	return{ciclo:estado.mundo.tempo.ciclo,eventos,mundo:estado.mundo};
}
module.exports={rodada,contextoDecisao,historicoDe,marcarTempo};
