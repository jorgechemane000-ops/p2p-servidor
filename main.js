'use strict';

const { app, BrowserWindow, ipcMain, shell, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

app.setAppUserModelId('com.jorge.sinapse');

const recebimentosAbertos = new Map();
const pastaParciais = () => path.join(app.getPath('userData'), 'transferencias-parciais');

async function guardarMetaRecebimento(meta) {
  const pasta = pastaParciais();
  await fs.promises.mkdir(pasta, { recursive: true });
  const destino = path.join(pasta, `${meta.id}.json`);
  const temporario = destino + '.tmp';
  await fs.promises.writeFile(temporario, JSON.stringify(meta), { mode: 0o600 });
  await fs.promises.rename(temporario, destino);
}

const MAX_HISTORICO_BYTES = 5 * 1024 * 1024;
const MAX_NOME_ARQUIVO = 240;

function textoSeguro(valor, maximo = 500) {
  return typeof valor === 'string' ? valor.slice(0, maximo) : '';
}

function nomeSeguro(nome) {
  let limpo = path.basename(textoSeguro(nome, MAX_NOME_ARQUIVO))
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/[. ]+$/g, '')
    .trim();
  if (!limpo || limpo === '.' || limpo === '..') limpo = 'arquivo_sem_nome';
  return limpo.slice(0, MAX_NOME_ARQUIVO);
}

function caminhoDentroDaPasta(caminho, pasta) {
  const absoluto = path.resolve(String(caminho || ''));
  const raiz = path.resolve(pasta) + path.sep;
  return absoluto.startsWith(raiz);
}

function criarJanela() {
  const janela = new BrowserWindow({
    width: 760,
    height: 720,
    minWidth: 520,
    minHeight: 560,
    title: 'Sinapse',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    backgroundColor: '#0b0f19',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      webviewTag: false
    }
  });

  janela.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  janela.webContents.on('will-navigate', (evento, url) => {
    // A janela principal só pode permanecer no index.html local.
    if (!url.startsWith('file://')) evento.preventDefault();
  });

  janela.loadFile(path.join(__dirname, 'index.html'));
}

ipcMain.handle('sinapse:historico:ler', async () => {
  const ficheiro = path.join(app.getPath('userData'), 'historico.json');
  try {
    const stat = await fs.promises.stat(ficheiro);
    if (stat.size > MAX_HISTORICO_BYTES) throw new Error('histórico demasiado grande');
    const dados = JSON.parse(await fs.promises.readFile(ficheiro, 'utf8'));
    return Array.isArray(dados) ? dados.slice(0, 200) : [];
  } catch (erro) {
    if (erro.code === 'ENOENT') return [];
    throw erro;
  }
});

ipcMain.handle('sinapse:historico:guardar', async (_evento, json) => {
  if (typeof json !== 'string' || Buffer.byteLength(json, 'utf8') > MAX_HISTORICO_BYTES) {
    throw new Error('dados de histórico inválidos ou demasiado grandes');
  }
  const dados = JSON.parse(json);
  if (!Array.isArray(dados)) throw new Error('formato de histórico inválido');
  const pasta = app.getPath('userData');
  await fs.promises.mkdir(pasta, { recursive: true });
  const destino = path.join(pasta, 'historico.json');
  const temporario = destino + '.tmp';
  await fs.promises.writeFile(temporario, JSON.stringify(dados.slice(0, 200), null, 2), 'utf8');
  await fs.promises.rename(temporario, destino);
  return true;
});

ipcMain.handle('sinapse:arquivo:hash', async (_evento, caminho) => {
  if (typeof caminho !== 'string' || !path.isAbsolute(caminho) ||
      !caminhoDentroDaPasta(caminho, app.getPath('downloads'))) {
    throw new Error('só é permitido calcular hash de ficheiros recebidos em Downloads');
  }
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const leitura = fs.createReadStream(caminho);
    leitura.on('data', (pedaco) => hash.update(pedaco));
    leitura.on('end', () => resolve(hash.digest('hex')));
    leitura.on('error', reject);
  });
});

// Hash de ficheiros de origem seleccionados pelo utilizador para envio.
// Separado do handler de recebimentos, que continua restrito à pasta Downloads.
ipcMain.handle('sinapse:arquivo:hash-origem', async (_evento, caminho) => {
  if (typeof caminho !== 'string' || !path.isAbsolute(caminho)) {
    throw new Error('caminho do ficheiro de origem inválido');
  }
  const stat = await fs.promises.stat(caminho);
  if (!stat.isFile()) throw new Error('a origem seleccionada não é um ficheiro regular');
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const leitura = fs.createReadStream(caminho, { highWaterMark: 1024 * 1024 });
    leitura.on('data', (pedaco) => hash.update(pedaco));
    leitura.on('end', () => resolve(hash.digest('hex')));
    leitura.on('error', reject);
  });
});

ipcMain.handle('sinapse:recebimento:iniciar', async (_evento, nomeOriginal, tamanho, hash, partes) => {
  if (!Number.isSafeInteger(tamanho) || tamanho < 0) throw new Error('tamanho de ficheiro inválido');
  if (!Number.isInteger(partes) || partes < 1 || partes > 8) throw new Error('número de partes inválido');
  const pasta = app.getPath('downloads');
  await fs.promises.mkdir(pasta, { recursive: true });
  const nome = nomeSeguro(nomeOriginal);
  const extensao = path.extname(nome);
  const base = path.basename(nome, extensao);
  let destinoFinal = path.join(pasta, nome);
  let contador = 1;
  while (fs.existsSync(destinoFinal)) destinoFinal = path.join(pasta, `${base} (${contador++})${extensao}`);
  const id = crypto.randomUUID();
  const temporario = path.join(pasta, `.${id}.sinapse-partial`);
  const handle = await fs.promises.open(temporario, 'wx+');
  await handle.truncate(tamanho);
  const meta = { id, nome, tamanho, hash: typeof hash === 'string' ? hash : null,
    partes, posicoes: Array.from({ length: partes }, (_, indice) => Math.floor(tamanho / partes) * indice), temporario, destinoFinal, criado: Date.now() };
  await guardarMetaRecebimento(meta);
  recebimentosAbertos.set(id, { handle, caminho: temporario, meta, metaPendente: Promise.resolve(), filasEscrita: Array(partes).fill(Promise.resolve()), fechado: false });
  return { id, path: temporario, name: nome, posicoes: meta.posicoes, retomado: false };
});

ipcMain.handle('sinapse:recebimento:retomar', async (_evento, nomeOriginal, tamanho, hash, partes) => {
  if (!Number.isSafeInteger(tamanho) || !Number.isInteger(partes) || partes < 1 || partes > 8) return null;
  const pasta = pastaParciais();
  let ficheiros = [];
  try { ficheiros = await fs.promises.readdir(pasta); } catch (erro) { if (erro.code === 'ENOENT') return null; throw erro; }
  for (const ficheiro of ficheiros.filter((n) => n.endsWith('.json'))) {
    const caminhoMeta = path.join(pasta, ficheiro);
    try {
      const meta = JSON.parse(await fs.promises.readFile(caminhoMeta, 'utf8'));
      const base = Math.floor(tamanho / partes);
      if (Array.isArray(meta.posicoes) && meta.posicoes.length === partes) {
        meta.posicoes = meta.posicoes.map((posicao, indice) =>
          indice > 0 && posicao === 0 ? base * indice : posicao);
      }
      const posicoesValidas = Array.isArray(meta.posicoes) && meta.posicoes.length === partes &&
        meta.posicoes.every((posicao, indice) => {
          const inicio = base * indice;
          const fim = indice === partes - 1 ? tamanho : inicio + base;
          return Number.isSafeInteger(posicao) && posicao >= inicio && posicao <= fim;
        });
      const temporarioEsperado = path.join(app.getPath('downloads'), `.${meta.id}.sinapse-partial`);
      if (meta.id !== path.basename(ficheiro, '.json') ||
          meta.nome !== nomeSeguro(nomeOriginal) || meta.tamanho !== tamanho ||
          meta.hash !== (typeof hash === 'string' ? hash : null) || meta.partes !== partes ||
          !posicoesValidas || path.resolve(meta.temporario || '') !== path.resolve(temporarioEsperado) ||
          !caminhoDentroDaPasta(meta.destinoFinal, app.getPath('downloads')) ||
          path.dirname(path.resolve(meta.destinoFinal)) !== path.resolve(app.getPath('downloads'))) continue;
      const stat = await fs.promises.stat(meta.temporario);
      if (!stat.isFile() || stat.size !== tamanho) continue;
      const handle = await fs.promises.open(meta.temporario, 'r+');
      recebimentosAbertos.set(meta.id, { handle, caminho: meta.temporario, meta, metaPendente: Promise.resolve(), filasEscrita: Array(partes).fill(Promise.resolve()), fechado: false });
      return { id: meta.id, path: meta.temporario, name: meta.nome,
        posicoes: Array.isArray(meta.posicoes) ? meta.posicoes : Array(partes).fill(0), retomado: true };
    } catch (_) { /* ignora metadados parciais/corrompidos */ }
  }
  return null;
});

ipcMain.handle('sinapse:recebimento:escrever', async (_evento, id, dados, posicao, indice) => {
  const alvo = recebimentosAbertos.get(id);
  if (!alvo || alvo.fechado) throw new Error('recebimento não está aberto');
  if (!Number.isSafeInteger(posicao) || posicao < 0 ||
      !Number.isInteger(indice) || indice < 0 || indice >= alvo.meta.partes) {
    throw new Error('posição inválida');
  }

  let buffer;
  if (dados instanceof ArrayBuffer) buffer = Buffer.from(dados);
  else if (ArrayBuffer.isView(dados)) buffer = Buffer.from(dados.buffer, dados.byteOffset, dados.byteLength);
  else throw new Error('bloco de dados inválido');

  const base = Math.floor(alvo.meta.tamanho / alvo.meta.partes);
  const inicioFaixa = base * indice;
  const fimFaixa = indice === alvo.meta.partes - 1
    ? alvo.meta.tamanho
    : inicioFaixa + base;
  if (posicao + buffer.length > fimFaixa) {
    throw new Error('bloco fora da faixa atribuída ao canal');
  }

  // Serializa as escritas de cada canal para manter checkpoints contíguos.
  const operacao = alvo.filasEscrita[indice].then(async () => {
    if (posicao !== alvo.meta.posicoes[indice]) {
      throw new Error('bloco fora da sequência esperada');
    }
    let escrito = 0;
    while (escrito < buffer.length) {
      const resultado = await alvo.handle.write(buffer, escrito, buffer.length - escrito, posicao + escrito);
      if (!resultado.bytesWritten) throw new Error('não foi possível gravar o bloco');
      escrito += resultado.bytesWritten;
    }
    alvo.meta.posicoes[indice] = posicao + buffer.length;
    alvo.metaPendente = alvo.metaPendente.then(() => guardarMetaRecebimento(alvo.meta));
    await alvo.metaPendente;
    return true;
  });
  alvo.filasEscrita[indice] = operacao.catch(() => {});
  return operacao;
});

ipcMain.handle('sinapse:recebimento:fechar', async (_evento, id) => {
  const alvo = recebimentosAbertos.get(id);
  if (!alvo) return false;
  if (!alvo.fechado) {
    alvo.fechado = true;
    await alvo.handle.close();
  }
  // Mantém o registo em memória para permitir finalizar ou apagar depois.
  return true;
});

ipcMain.handle('sinapse:recebimento:finalizar', async (_evento, id) => {
  const alvo = recebimentosAbertos.get(id);
  if (!alvo) throw new Error('recebimento não encontrado');
  if (!alvo.fechado) { alvo.fechado = true; await alvo.handle.close(); }
  let destino = alvo.meta.destinoFinal;
  if (fs.existsSync(destino)) {
    const ext = path.extname(destino); const base = path.basename(destino, ext);
    let n = 1;
    while (fs.existsSync(destino)) destino = path.join(path.dirname(destino), `${base} (${n++})${ext}`);
  }
  await fs.promises.rename(alvo.caminho, destino);
  await fs.promises.unlink(path.join(pastaParciais(), `${id}.json`)).catch(() => {});
  recebimentosAbertos.delete(id);
  return { path: destino, name: path.basename(destino) };
});

ipcMain.handle('sinapse:recebimento:apagar', async (_evento, id) => {
  const alvo = recebimentosAbertos.get(id);
  if (alvo) {
    try { if (!alvo.fechado) await alvo.handle.close(); }
    finally { recebimentosAbertos.delete(id); }
    await fs.promises.unlink(alvo.caminho).catch((erro) => { if (erro.code !== 'ENOENT') throw erro; });
  }
  await fs.promises.unlink(path.join(pastaParciais(), `${id}.json`)).catch((erro) => { if (erro.code !== 'ENOENT') throw erro; });
  return true;
});

ipcMain.handle('sinapse:arquivo:mostrar', async (_evento, caminho) => {
  if (typeof caminho !== 'string' || !caminhoDentroDaPasta(caminho, app.getPath('downloads'))) {
    throw new Error('só é permitido abrir ficheiros dentro da pasta Downloads');
  }
  if (!fs.existsSync(caminho)) throw new Error('o ficheiro já não existe');
  shell.showItemInFolder(caminho);
  return true;
});

ipcMain.handle('sinapse:externo:abrir', async (_evento, valor) => {
  let url;
  try { url = new URL(valor); } catch { throw new Error('endereço inválido'); }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('tipo de endereço não permitido');
  await shell.openExternal(url.toString());
  return true;
});

ipcMain.handle('sinapse:clipboard:copiar', (_evento, valor) => {
  clipboard.writeText(textoSeguro(String(valor), 10000));
  return true;
});

ipcMain.on('sinapse:progresso', (evento, fracao) => {
  const janela = BrowserWindow.fromWebContents(evento.sender);
  if (!janela) return;
  const numero = Number(fracao);
  janela.setProgressBar(Number.isFinite(numero) ? Math.max(-1, Math.min(1, numero)) : -1);
});

app.whenReady().then(() => {
  criarJanela();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) criarJanela();
  });
});

app.on('before-quit', async () => {
  const abertos = Array.from(recebimentosAbertos.values());
  recebimentosAbertos.clear();
  await Promise.all(abertos.map((alvo) => alvo.handle.close().catch(() => {})));
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
