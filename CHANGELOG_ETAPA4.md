# Sinapse 1.17.0 — QR Code local

## Alterações
- Integrada a biblioteca `qrcode.min.js` no projeto.
- QR Codes de ligação passam a ser gerados localmente no navegador/Electron.
- Removida a chamada à API externa `api.qrserver.com`.
- Mantido o conteúdo do QR: URL pública do Sinapse com o código da sala.
- Incluído `qrcode.min.js` nos ficheiros empacotados pelo Electron Builder.

## Privacidade
O link da sala deixa de ser enviado a um serviço externo apenas para gerar a imagem QR.
A ligação de sinalização e os restantes serviços de rede continuam a funcionar como antes.

## Validação
A sintaxe dos scripts e a presença da biblioteca no pacote foram verificadas.
É necessário testar o QR com câmaras reais em Web e Electron e confirmar que o domínio
público configurado em `URL_SERVIDOR` é acessível pelo telemóvel.
