# Sinapse Connect — Plano de evolução para 2.0

## Base confirmada

A versão recebida é a 1.17.0. A aplicação Web e o Electron partilham o `index.html`; o Electron usa `main.js` e `preload.js` para operações locais. A biblioteca `qrcode.min.js` já é carregada localmente e está incluída no empacotamento Windows.

Funcionalidades já presentes no código:
- Transferência P2P através de WebRTC; o servidor Socket.IO faz a sinalização.
- Código de sala aleatório e QR Code local.
- Nome personalizado do aparelho, anunciado ao outro lado depois de abrir o canal WebRTC.
- Lista local de até cinco salas recentes.
- Reconexão automática à mesma sala após certas quedas de ligação.
- Retoma persistente de receções no Electron, com metadados e ficheiro parcial.
- Histórico local de transferências.

Limitações confirmadas nos registos e na implementação:
- A lista de salas recentes guarda códigos, não uma lista de dispositivos conhecidos.
- O nome do aparelho identifica visualmente o dispositivo, mas não constitui autenticação.
- A retoma persistente após reiniciar está documentada apenas para Electron; na Web depende das capacidades do navegador.
- A ligação continua dependente do servidor de sinalização e, para certos percursos de rede, de TURN.
- Os testes reais entre dispositivos, incluindo leitura do QR e interrupção/retoma, continuam pendentes.

## Estratégia de desenvolvimento

Manter uma base comum para Web e Electron. Alterações à interface e ao protocolo de ligação devem funcionar nas duas plataformas; operações de ficheiros específicas do Windows ficam no processo principal Electron, expostas apenas pelo `preload.js`.

## Etapa A — 1.18.x: identidade local e dispositivos conhecidos

1. Criar um identificador aleatório persistente por instalação/perfil, separado do nome editável do aparelho.
2. Trocar esse identificador e o nome no canal WebRTC, mantendo compatibilidade com versões anteriores.
3. Guardar localmente os pares vistos, com nome, identificador, primeira/última ligação e último código de sala conhecido.
4. Acrescentar uma secção “Dispositivos conhecidos” com opção para remover um registo e iniciar uma tentativa de ligação usando a última sala conhecida.
5. Não apresentar um dispositivo como autenticado: o identificador é uma conveniência de reconhecimento, não prova criptográfica de identidade.

## Etapa B — 1.19.x: emparelhamento e reconexão mais simples

1. Definir um fluxo explícito de emparelhamento iniciado por QR/código.
2. Confirmar visualmente os dois aparelhos antes de guardar a associação.
3. Ao reconectar, mostrar claramente qual aparelho está a ser contactado e pedir confirmação quando a associação não puder ser validada.
4. Evitar reconexão silenciosa baseada apenas num nome ou identificador fornecido pelo outro cliente.
5. Tratar sala ocupada, código expirado, aparelho offline e mudança de rede com mensagens específicas.

## Etapa C — 2.0.0: estabilidade e lançamento

1. Testar Web ↔ Web, Web ↔ Windows e Windows ↔ Windows.
2. Testar QR em telemóvel, mudança de rede, suspensão do computador e reinício da aplicação.
3. Testar ficheiros pequenos e grandes, múltiplos ficheiros, cancelamento, falha e retoma.
4. Verificar que o servidor nunca recebe os bytes dos ficheiros e que as credenciais TURN não são expostas no cliente.
5. Gerar e testar o executável portable; publicar no alojamento Web `index.html` e `qrcode.min.js` em conjunto.

## Critérios para cada entrega

- `node --check` sem erros em `main.js`, `preload.js` e `server.js`.
- Verificação de referências entre HTML, preload e handlers IPC.
- Nenhuma dependência ou serviço externo novo sem necessidade documentada.
- Registo das alterações e limitações no changelog correspondente.
- Não declarar testes reais concluídos sem execução nos dispositivos-alvo.


## Estado da implementação — 29/12/2026

- Etapa A (1.18.0): identidade local e lista de dispositivos conhecidos.
- Etapa B (1.19.0): confirmação bilateral de emparelhamento implementada no cliente; a validação entre plataformas permanece pendente.


## Atualização — Sinapse Core 1.20.0 (Etapa 7)

- SHA-256 incremental no navegador, com blocos de 4 MiB.
- Verificação obrigatória para novas transferências: falha de hash não pode ser apresentada como sucesso.
- Próximos trabalhos: receção Web em armazenamento incremental, retoma transacional, gestão de falhas e matriz de testes Web/Desktop.


## Atualização — Sinapse Core 1.21.0 (Etapa 8)

- Implementada decisão de receção em lote: aceitar todos, aceitar selecionados ou recusar todos.
- A autorização em lote não agrega os bytes dos ficheiros: cada transferência permanece individual, com progresso, SHA-256 e confirmação de integridade próprios.
- Compatibilidade de fallback mantida para clientes que só anunciam confirmação individual.
- A validação em dispositivos reais continua pendente.
