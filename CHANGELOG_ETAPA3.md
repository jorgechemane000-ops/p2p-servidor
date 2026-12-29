# Sinapse 1.16.1 — Correção de retoma persistente

- Corrigido o cálculo dos intervalos de bytes por canal para corresponder ao cálculo usado pelo cliente WebRTC.
- Checkpoints passam a iniciar no offset correto de cada canal.
- Escritas de cada canal são serializadas para impedir checkpoints fora de sequência.
- Cada bloco é validado contra o intervalo atribuído ao respetivo canal.
- Metadados de retoma são validados antes de abrir um ficheiro parcial, incluindo ID, caminhos, número de canais e offsets.
- Metadados antigos da 1.16.0 com offsets zero em canais ainda não iniciados são normalizados durante a recuperação.

## Testes pendentes

A sintaxe e a estrutura do pacote podem ser verificadas localmente, mas é necessário testar transferências reais entre dois dispositivos, incluindo interrupção e recuperação após reiniciar o Electron.
