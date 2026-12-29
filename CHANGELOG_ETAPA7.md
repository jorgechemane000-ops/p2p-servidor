# Sinapse Connect 1.20.0 — Etapa 7: Sinapse Core / SHA-256 incremental

## Alterações
- Implementado SHA-256 incremental em JavaScript para a versão Web, processando o ficheiro em blocos de 4 MiB.
- Removido o limite anterior de 128 MiB para cálculo SHA-256 no navegador.
- A verificação do ficheiro recebido na Web passou a usar o mesmo cálculo incremental, tanto para ficheiros guardados com File System Access como para blocos mantidos em memória.
- O envio é interrompido se não for possível calcular o SHA-256 de origem; deixa de avançar silenciosamente sem hash.
- O destino rejeita o ficheiro se não conseguir calcular o hash esperado, em vez de o apresentar como recebido sem verificação.
- O remetente só marca a transferência como concluída quando recebe confirmação explícita de integridade (`integro: true`).
- Atualizada a versão para 1.20.0.

## Verificações realizadas
- Vetores de teste SHA-256 conhecidos: vazio, `abc` e `The quick brown fox jumps over the lazy dog` — aprovados.
- Sintaxe dos scripts JavaScript embutidos no HTML — aprovada com `node --check`.
- `main.js`, `preload.js` e `server.js` — sintaxe aprovada.
- `package.json` e `package-lock.json` — JSON válido e versão alinhada.

## Limitações e testes pendentes
- Não foram executados testes reais Web ↔ Web, Web ↔ Windows ou Windows ↔ Windows.
- Não foram realizados testes de carga com ficheiros de vários GB, interrupção de rede ou retomada.
- Quando a Web não dispõe de File System Access, os blocos recebidos continuam a ser mantidos em memória; o hash é incremental, mas o armazenamento de receção ainda não é totalmente baseado em disco/stream.
- Esta alteração melhora a integridade SHA-256, mas não implementa ainda retoma transacional nem autenticação criptográfica dos dispositivos.
