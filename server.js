/*
 * server.js — Servidor de sinalização do Sinapse
 *
 * O servidor encaminha apenas a negociação WebRTC; nunca recebe os ficheiros.
 * Também disponibiliza /turn-credentials, que obtém a lista ICE do Metered
 * sem expor credenciais de conta no navegador.
 *
 * Variáveis opcionais/necessárias para TURN:
 *   METERED_DOMAIN=nome-da-app.metered.live
 *   METERED_API_KEY=API key da credencial TURN (não é a Secret Key da conta)
 *   METERED_REGION=global (opcional)
 *
 * Outras:
 *   PORT=3000
 *   ALLOWED_ORIGINS=https://sinapse.example,https://app.example
 */

'use strict';

const http = require('http');
const { URL } = require('url');
const { Server } = require('socket.io');

const PORTA = Number(process.env.PORT || 3000);

const ORIGENS_CONFIGURADAS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origem) => origem.trim())
  .filter(Boolean);

const ORIGENS_PADRAO = new Set([
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173'
]);

const ORIGENS_PERMITIDAS = new Set([
  ...ORIGENS_PADRAO,
  ...ORIGENS_CONFIGURADAS
]);

const METERED_DOMAIN_RAW = (process.env.METERED_DOMAIN || '').trim();
const METERED_API_KEY = (process.env.METERED_API_KEY || process.env.METERED_TURN_API_KEY || '').trim();
const METERED_REGION = (process.env.METERED_REGION || '').trim();

function normalizarDominioMetered(valor) {
  if (!valor) return '';
  let host = valor.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim().toLowerCase();
  // Aceita apenas hosts Metered; impede que uma variável mal configurada
  // transforme este endpoint num proxy HTTP arbitrário (SSRF).
  if (!/^[a-z0-9-]+\.metered\.live$/.test(host)) return '';
  return host;
}

const METERED_HOST = normalizarDominioMetered(METERED_DOMAIN_RAW);
const httpServidor = http.createServer((req, res) => {
  const origem = req.headers.origin;
  if (origem === 'null') {
    // Electron com origem file:// envia Origin: null.
    res.setHeader('Access-Control-Allow-Origin', 'null');
    res.setHeader('Vary', 'Origin');
  } else if (origem && ORIGENS_PERMITIDAS.has(origem)) {
    res.setHeader('Access-Control-Allow-Origin', origem);
    res.setHeader('Vary', 'Origin');
  } else if (origem && !ORIGENS_PERMITIDAS.has(origem)) {
    res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Origem não autorizada' }));
    return;
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  const caminho = new URL(req.url, 'http://localhost').pathname;
  if (req.method === 'GET' && caminho === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, service: 'sinapse-signaling' }));
    return;
  }

  if (req.method === 'GET' && caminho === '/turn-credentials') {
    obterCredenciaisTurn()
      .then((iceServers) => {
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=300'
        });
        res.end(JSON.stringify({ iceServers }));
      })
      .catch((erro) => {
        console.error('[TURN] Não foi possível obter credenciais:', erro.message);
        res.writeHead(503, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        });
        res.end(JSON.stringify({ error: 'TURN temporariamente indisponível' }));
      });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

let cacheTurn = { iceServers: null, expiraEm: 0 };
let pedidoTurnEmCurso = null;

async function obterCredenciaisTurn() {
  if (!METERED_HOST || !METERED_API_KEY) {
    throw new Error('Configure METERED_DOMAIN e METERED_API_KEY no ambiente do servidor');
  }
  if (cacheTurn.iceServers && Date.now() < cacheTurn.expiraEm) {
    return cacheTurn.iceServers;
  }
  if (pedidoTurnEmCurso) return pedidoTurnEmCurso;

  pedidoTurnEmCurso = (async () => {
    const url = new URL(`https://${METERED_HOST}/api/v1/turn/credentials`);
    url.searchParams.set('apiKey', METERED_API_KEY);
    if (METERED_REGION) url.searchParams.set('region', METERED_REGION);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const resposta = await fetch(url, { signal: controller.signal });
      if (!resposta.ok) throw new Error(`Metered respondeu HTTP ${resposta.status}`);
      const iceServers = await resposta.json();
      if (!Array.isArray(iceServers) || iceServers.length === 0 ||
          !iceServers.some((servidor) => servidor && typeof servidor.urls === 'string' &&
            servidor.urls.startsWith('turn:'))) {
        throw new Error('A resposta do Metered não contém servidores TURN válidos');
      }
      cacheTurn = { iceServers, expiraEm: Date.now() + 5 * 60 * 1000 };
      return iceServers;
    } finally {
      clearTimeout(timeout);
      pedidoTurnEmCurso = null;
    }
  })();

  return pedidoTurnEmCurso;
}

const io = new Server(httpServidor, {
  cors: {
    origin(origem, callback) {
      if (!origem || origem === 'null' || ORIGENS_PERMITIDAS.has(origem)) {
        return callback(null, true);
      }
      return callback(new Error('Origem não autorizada'));
    }
  },
  maxHttpBufferSize: 64 * 1024,
  pingInterval: 25000,
  pingTimeout: 20000
});

const ROOM_ID_REGEX = /^[a-z0-9]{3}(?:-[a-z0-9]{3}){2}$/i;
const MAX_SDP_LENGTH = 48 * 1024;
const MAX_CANDIDATE_LENGTH = 4096;
const JANELA_RATE_MS = 10_000;
const MAX_SINAIS_POR_JANELA = 80;

function salaValida(roomId) {
  return typeof roomId === 'string' && ROOM_ID_REGEX.test(roomId);
}

function sinalValido(sinal) {
  if (!sinal || typeof sinal !== 'object' || Array.isArray(sinal)) return false;
  const chaves = Object.keys(sinal);
  if (chaves.length !== 1) return false;

  if (sinal.sdp) {
    const sdp = sinal.sdp;
    return chaves[0] === 'sdp' && sdp &&
      typeof sdp === 'object' &&
      (sdp.type === 'offer' || sdp.type === 'answer') &&
      typeof sdp.sdp === 'string' &&
      sdp.sdp.length > 0 && sdp.sdp.length <= MAX_SDP_LENGTH;
  }

  if (sinal.candidate) {
    const candidate = sinal.candidate;
    return chaves[0] === 'candidate' && candidate &&
      typeof candidate === 'object' &&
      typeof candidate.candidate === 'string' &&
      candidate.candidate.length > 0 &&
      candidate.candidate.length <= MAX_CANDIDATE_LENGTH;
  }
  return false;
}

function podeEnviarSinal(socket) {
  const agora = Date.now();
  if (!socket.data.janelaSinais || agora - socket.data.janelaSinais.inicio >= JANELA_RATE_MS) {
    socket.data.janelaSinais = { inicio: agora, quantidade: 0 };
  }
  socket.data.janelaSinais.quantidade++;
  return socket.data.janelaSinais.quantidade <= MAX_SINAIS_POR_JANELA;
}

io.on('connection', (socket) => {
  console.log('[+] Dispositivo conectado:', socket.id);

  socket.on('join-room', (roomId) => {
    if (!salaValida(roomId)) {
      socket.emit('room-error', 'Código de sala inválido.');
      return;
    }
    if (socket.data.roomId) {
      socket.leave(socket.data.roomId);
      socket.to(socket.data.roomId).emit('user-disconnected');
      socket.data.roomId = null;
    }
    const sala = io.sockets.adapter.rooms.get(roomId);
    const quantidade = sala ? sala.size : 0;
    if (quantidade >= 2) {
      socket.emit('room-full');
      console.log(`[!] Sala cheia. Recusado: ${socket.id}`);
      return;
    }
    socket.join(roomId);
    socket.data.roomId = roomId;
    const isInitiator = quantidade === 0;
    socket.emit('joined', { isInitiator, roomId });
    console.log(`[>] ${socket.id} entrou numa sala como ${isInitiator ? 'INICIADOR' : 'CONVIDADO'}`);
    socket.to(roomId).emit('user-connected');
  });

  socket.on('signal', (data) => {
    const roomId = socket.data.roomId;
    if (!roomId || !data || data.roomId !== roomId || !sinalValido(data.signal)) return;
    if (!podeEnviarSinal(socket)) {
      socket.emit('signal-error', 'Demasiadas mensagens de negociação. Aguarde um momento.');
      return;
    }
    socket.to(roomId).emit('signal', data.signal);
  });

  socket.on('disconnect', () => {
    console.log('[-] Dispositivo desconectado:', socket.id);
    if (socket.data.roomId) socket.to(socket.data.roomId).emit('user-disconnected');
  });
});

httpServidor.listen(PORTA, () => {
  console.log(`Servidor de sinalização Sinapse iniciado na porta ${PORTA}.`);
  console.log(`Origens web adicionais permitidas: ${ORIGENS_CONFIGURADAS.length}`);
  console.log(`Integração Metered: ${METERED_HOST && METERED_API_KEY ? 'configurada' : 'não configurada (STUN/direto continua disponível)'}`);
});
