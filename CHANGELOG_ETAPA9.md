# Sinapse Connect 1.22.0 — Etapa 9: optimização conservadora de velocidade

## Objectivo
Aumentar o débito do envio P2P sem alterar o protocolo de transferência, a divisão em quatro canais, a verificação SHA-256, a recepção em disco ou a lógica de retoma já existente.

## Alterações
- Aumentado o bloco de envio de 256 KB para 512 KB na ligação directa.
- Aumentado o limite de fila por canal de 4 MB para 6 MB na ligação directa.
- Mantido o perfil mais prudente via TURN: blocos de 256 KB e fila de 1 MB por canal.
- Mantidos os quatro canais WebRTC, o controlo de congestionamento (`bufferedAmount`), a confirmação de recepção e a verificação de integridade.
- Actualizada a versão da aplicação para 1.22.0.

## Retoma
A versão 1.21.0 já continha mecanismos de retoma por posições confirmadas e recuperação de recepção parcial. Esta etapa preserva esses mecanismos; não os substitui nem declara que a retoma após qualquer reinício foi validada em todos os ambientes.

## Validação necessária
- Comparar a mesma transferência antes/depois em ligação directa e via TURN.
- Testar ficheiros pequenos, médios e grandes.
- Testar Web ↔ Web, Web ↔ Windows e Windows ↔ Windows.
- Interromper e restabelecer a ligação durante uma transferência.
- Confirmar que o SHA-256 final continua válido e que não há ficheiros incompletos apresentados como concluídos.

## Nota
A alteração é uma optimização inicial e conservadora, não uma promessa de velocidade fixa. O resultado depende da rede, do navegador, do equipamento e do uso de TURN.
