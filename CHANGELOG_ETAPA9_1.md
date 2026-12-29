# Sinapse Connect 1.22.1 — Etapa 9.1: estabilidade do transporte

## Motivo
No teste real de 903 MB em ligação directa, o destinatário ficou em “Recebendo” e o emissor registou falhas de envio nos quatro canais. Os registos não permitem concluir se a causa foi saturação, limite de mensagem, falha do transporte ou outro erro do ambiente.

## Alterações conservadoras
- Regressão do tamanho dos blocos para 256 KB também na ligação directa.
- Limite de fila reduzido para 2 MB por canal, tanto na ligação directa como no perfil TURN (mantém-se 1 MB via TURN).
- A verificação da fila passa a considerar o tamanho do próximo bloco antes de o enviar, evitando ultrapassar desnecessariamente o limite configurado.
- Registo de erro de canal passa a incluir índice, fila pendente aproximada e estado do canal, para melhorar o diagnóstico.
- Mantidos quatro canais, protocolo, recepção, retoma existente e SHA-256.

## Validação pendente
Esta versão ainda precisa de teste real Web ↔ Windows com ficheiros grandes. Não se declara corrigida a falha até concluir uma transferência completa e confirmar SHA-256 no destino.
