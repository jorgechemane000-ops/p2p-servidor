'use strict';

const { contextBridge, ipcRenderer } = require('electron');

// Expor apenas operações específicas. O HTML nunca recebe ipcRenderer,
// fs, shell, process ou qualquer outro módulo Node.
contextBridge.exposeInMainWorld('sinapseDesktop', Object.freeze({
  lerHistorico: () => ipcRenderer.invoke('sinapse:historico:ler'),
  guardarHistorico: (json) => ipcRenderer.invoke('sinapse:historico:guardar', json),
  calcularHashArquivo: (caminho) => ipcRenderer.invoke('sinapse:arquivo:hash', caminho),
  calcularHashArquivoOrigem: (caminho) => ipcRenderer.invoke('sinapse:arquivo:hash-origem', caminho),
  iniciarRecebimento: (nome, tamanho, hash, partes) =>
    ipcRenderer.invoke('sinapse:recebimento:iniciar', nome, tamanho, hash, partes),
  retomarRecebimento: (nome, tamanho, hash, partes) =>
    ipcRenderer.invoke('sinapse:recebimento:retomar', nome, tamanho, hash, partes),
  escreverPedaco: (id, buffer, posicao, indice) =>
    ipcRenderer.invoke('sinapse:recebimento:escrever', id, buffer, posicao, indice),
  finalizarRecebimento: (id) => ipcRenderer.invoke('sinapse:recebimento:finalizar', id),
  fecharRecebimento: (id) => ipcRenderer.invoke('sinapse:recebimento:fechar', id),
  apagarRecebimento: (id) => ipcRenderer.invoke('sinapse:recebimento:apagar', id),
  mostrarNoExplorador: (caminho) => ipcRenderer.invoke('sinapse:arquivo:mostrar', caminho),
  abrirExterno: (url) => ipcRenderer.invoke('sinapse:externo:abrir', url),
  copiarTexto: (texto) => ipcRenderer.invoke('sinapse:clipboard:copiar', texto),
  atualizarProgresso: (fracao) => ipcRenderer.send('sinapse:progresso', fracao)
}));
