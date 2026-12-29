# Sinapse 1.16.0 — Etapa 2

## Retoma persistente de receções no Electron

- As receções Electron são gravadas num ficheiro temporário oculto dentro de Downloads.
- O estado de cada canal é guardado em metadados locais na pasta de dados do Sinapse.
- Se a aplicação fechar ou o processo terminar inesperadamente, o ficheiro parcial e os checkpoints são preservados.
- Quando o remetente voltar a selecionar o mesmo ficheiro e iniciar uma retoma, o Sinapse procura uma receção parcial compatível (nome, tamanho, hash e número de canais) e pede ao remetente para continuar a partir das posições guardadas.
- Ao concluir, o ficheiro temporário é movido para o nome final em Downloads.
- Se a verificação SHA-256 falhar, o parcial é eliminado.

## Limitações conhecidas

- A recuperação persistente está implementada apenas no Electron nesta etapa.
- O remetente tem de voltar a selecionar o ficheiro original após reiniciar.
- O navegador Web continua com o comportamento anterior; a persistência Web depende das capacidades e permissões de armazenamento do navegador.
- A compatibilidade real entre dois dispositivos, queda de energia e falhas durante a escrita ainda precisa de testes práticos.
