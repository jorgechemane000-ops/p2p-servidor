# Changelog — Sinapse Connect 1.18.0

## Etapa A — Identidade local e dispositivos conhecidos

- Criado um identificador aleatório persistente por perfil/instalação, separado do nome editável do aparelho.
- A mensagem de capacidades enviada pelo canal WebRTC passa a incluir o identificador local.
- Ao receber a identidade de outro cliente compatível, a aplicação guarda localmente o nome, a primeira ligação, a última ligação e a última sala utilizada.
- Adicionada a secção **Dispositivos conhecidos** no ecrã inicial, com opção para remover um registo.
- Mantida a compatibilidade com clientes anteriores: quando não existe identificador remoto, a ligação continua a funcionar normalmente.

## Notas de segurança e validação

- O identificador é apenas um mecanismo de reconhecimento local. Não autentica o aparelho e pode ser copiado ou falsificado.
- A lista é local a cada perfil/navegador; não é sincronizada entre Web e Windows.
- Não foi implementada ligação automática a partir da lista nesta etapa.
- A validação desta entrega deve incluir testes reais Web↔Web, Web↔Windows e Windows↔Windows. A verificação estática de sintaxe não substitui esses testes.
