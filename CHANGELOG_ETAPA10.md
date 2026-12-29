# Sinapse Connect 1.22.2 — Etapa 10

## Diagnóstico de desempenho
- Regista o tempo de cálculo SHA-256 no emissor e a velocidade média de leitura/hash.
- Regista separadamente o tempo de procura de recepção parcial e o tempo de abertura/preparação do ficheiro no receptor.
- Mantém os blocos de 256 KB, os buffers conservadores e os quatro canais, sem alterar o perfil de transmissão estável da versão 1.22.1.
- Os registos permitem identificar o principal atraso antes de introduzir optimizações de desempenho.

## Testes
- A validar sintaxe dos ficheiros JavaScript e integridade do pacote.
- O desempenho real deve ser medido em dois computadores com uma nova transferência de teste.
