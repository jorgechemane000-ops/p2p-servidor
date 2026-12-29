# Sinapse Connect 1.21.0 — Etapa 8: decisões de receção em lote

## Alterações
- Adicionado protocolo de oferta em lote no canal WebRTC, mantendo o transporte P2P e o servidor apenas como sinalização.
- O destinatário pode aceitar todos os ficheiros apresentados numa única confirmação.
- O destinatário pode seleccionar ficheiros individuais e aceitar apenas os seleccionados.
- O destinatário pode recusar todos os ficheiros da oferta em lote.
- A oferta em lote limita cada apresentação a 100 itens; filas maiores são divididas em lotes.
- Cada ficheiro continua a ser transferido separadamente, com progresso individual, SHA-256 próprio, ACK de integridade e tratamento de falhas independente.
- Mantida a compatibilidade com clientes que suportam apenas a confirmação individual (`aceitaOferta`).
- Actualizada a versão da aplicação para 1.21.0.

## Verificações realizadas
- Sintaxe do JavaScript embutido em `index.html` verificada com `node --check`.
- Sintaxe de `main.js`, `preload.js` e `server.js` verificada com `node --check`.
- JSON de `package.json` e `package-lock.json` validado; versões alinhadas em 1.21.0.
- Verificação estática de IDs e handlers da interface de decisão em lote.

## Testes pendentes
- Testes reais Web ↔ Web, Web ↔ Windows e Windows ↔ Windows.
- Testes com selecção parcial, recusa total, desconexão durante a decisão, filas superiores a 100 ficheiros e falha de hash.
- Os testes de interoperabilidade com a versão 1.20.0 precisam de confirmar o fallback individual.
