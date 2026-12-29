# Sinapse 1.15.1 — Etapa 1

## Melhorias
- Endpoint HTTP `/turn-credentials` integrado com a API de credenciais TURN do Metered.
- Configuração do Metered através de variáveis de ambiente no servidor, sem colocar a chave no HTML.
- Cache de cinco minutos para a lista ICE e timeout de oito segundos na consulta ao Metered.
- Endpoint `/health` para verificar a disponibilidade do servidor.
- Compatibilidade CORS com a origem `null` usada por aplicações Electron `file://`.
- Falhas ao criar o destino de receção são comunicadas imediatamente ao remetente, inclusive quando chegam antes da instalação do listener de ACK.
- Notificação de receção Web passa a indicar o destino escolhido ou a pasta configurada no navegador, em vez de afirmar sempre que foi guardado em Downloads.
- Versão do produto atualizada para 1.15.1.

## Limites conhecidos
- A retoma existente cobre a reconexão enquanto as duas aplicações mantêm o estado da transferência em memória/ficheiro aberto. Ainda não é uma retoma após fechar ou reiniciar a aplicação.
- Não foi possível executar testes de integração com o Metered nem uma transferência real neste ambiente. É necessário validar no Render e entre Web/Desktop.
