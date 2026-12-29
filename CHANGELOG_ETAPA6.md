# Changelog — Sinapse Connect 1.19.0

## Etapa B — Emparelhamento explícito

- Um dispositivo novo já não é adicionado automaticamente à lista de dispositivos conhecidos apenas por anunciar a sua identidade.
- Cada lado recebe um pedido de confirmação de emparelhamento quando encontra um dispositivo ainda não conhecido.
- O dispositivo só é guardado localmente quando ambos os lados aceitam.
- Dispositivos já emparelhados continuam a atualizar a data da última ligação sem pedir confirmação em cada sessão.
- Registos herdados da Etapa A são tratados como não confirmados e precisam de novo consentimento bilateral antes de serem considerados emparelhados.
- Clientes antigos, sem identificador de aparelho, continuam compatíveis e não são adicionados à lista de dispositivos conhecidos.

## Segurança e limitações

- O emparelhamento confirma consentimento mútuo na sessão, mas o identificador local não é uma credencial criptográfica e pode ser falsificado.
- Não existe ainda autenticação criptográfica, verificação de fingerprint nem ligação automática a partir da lista.
- A confirmação é apresentada através do diálogo nativo do navegador/aplicação.
- É necessário testar em dispositivos reais Web↔Web, Web↔Windows e Windows↔Windows.
