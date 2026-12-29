# Sinapse Connect 1.22.4 — Diagnóstico WebRTC

- Mantém o cálculo SHA-256 nativo da versão 1.22.3.
- Acrescenta medição não intrusiva do transporte WebRTC durante o envio.
- Regista débito de saída estimado, RTT médio, bitrate de saída anunciado e tipos de candidatos ICE.
- As medições não alteram blocos, buffers, canais nem o comportamento da transferência.
- Mantém a confirmação de integridade SHA-256.

Esta versão é diagnóstica: os resultados reais devem ser recolhidos em testes com redes e dispositivos diferentes antes de alterar os parâmetros de desempenho.
