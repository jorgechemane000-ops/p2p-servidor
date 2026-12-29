# Envio direto — guia passo a passo

App de Windows que manda arquivos de um computador para outro **direto**, sem o
arquivo passar por nenhum servidor. O servidor só apresenta os dois PCs um ao outro.

---

## Passo 1 — Instalar o Node.js

1. Entre em https://nodejs.org e baixe a versão **LTS** para Windows.
2. Instale clicando em "Next" até o fim (não precisa mudar nada).
3. Abra o **Prompt de Comando** (tecla Windows, digite `cmd`, Enter) e confira:

```
node -v
npm -v
```

Se aparecerem dois números de versão, está certo.
Se der erro, feche o cmd, abra de novo (ou reinicie o PC) e teste outra vez.

---

## Passo 2 — Montar a pasta do projeto

1. Crie a pasta `C:\p2p`.
2. Coloque dentro dela estes arquivos: `package.json`, `package-lock.json`, `server.js`, `main.js`, `preload.js`, `index.html` e a pasta `build` (com os ícones).
3. No Prompt de Comando, entre na pasta e instale as bibliotecas:

```
cd C:\p2p
npm install
```

Vai demorar alguns minutos e criar uma pasta `node_modules`. Isso é normal.

> Atenção: **não** instale o pacote `wrtc`. Ele não é necessário aqui e costuma
> falhar na instalação no Windows.

---

## Passo 3 — Ligar o servidor de sinalização

Nesta mesma janela do cmd:

```
npm run server
```

Deve aparecer: `Servidor de sinalização rodando em http://localhost:3000`.
**Deixe esta janela aberta.** Ela é o servidor.

---

## Passo 4 — Abrir duas cópias do aplicativo

Abra uma **segunda** janela do cmd:

```
cd C:\p2p
npm start
```

Abra uma **terceira** janela do cmd e repita o mesmo comando. Agora você tem duas
janelas do app, simulando dois computadores.

---

## Passo 5 — Testar a transferência

1. Nas duas janelas do app, digite o mesmo código (por exemplo `123`) e clique em
   **Entrar na sala**.
2. A faixa de estado deve ficar verde: **"Conexão direta estabelecida."**
3. Em uma das janelas, escolha um arquivo e clique em **Enviar arquivo**.
4. A outra janela mostra o progresso e abre a caixa "Salvar como" no fim.

Comece com um arquivo pequeno (uma foto). Depois teste um grande.

---

## Passo 6 — Gerar o .exe (só depois que o teste funcionar)

```
npm run build
```

O executável aparece na pasta `dist`. A versão `portable` é um `.exe` único, que
roda sem instalar nada.

Lembre-se: esse .exe ainda procura o servidor em `localhost`. Para funcionar entre
casas diferentes, o `server.js` precisa estar hospedado na internet e a linha
`URL_SERVIDOR` do `index.html` precisa apontar para o endereço da nuvem.

---

## Se algo der errado

| Sintoma | Causa provável |
|---|---|
| "Servidor de sinalização não encontrado" | A janela do `npm run server` não está rodando |
| `EADDRINUSE :3000` | Já existe um servidor rodando nessa porta; feche o outro cmd |
| `electron não é reconhecido` | O `npm install` não terminou; rode de novo dentro da pasta |
| A faixa nunca fica verde | Veja as mensagens na caixa cinza do rodapé do app |

### Versão Web (GitHub)

A versão Web usa o mesmo `index.html`. Depois de atualizar esse ficheiro, publique-o no repositório GitHub como já faz habitualmente. O navegador precisa de internet para carregar o cliente Socket.IO e ligar ao servidor de sinalização configurado no HTML. No serviço do Render, confirme que a variável `ALLOWED_ORIGINS` inclui a origem exata do GitHub Pages (por exemplo, `https://utilizador.github.io` ou o seu domínio personalizado), sem a barra final. Não use `*`.

Na Web, os ficheiros recebidos são descarregados pelo próprio navegador e ficam temporariamente em memória até o download terminar. Para ficheiros muito grandes, prefira a aplicação Desktop.

### Atualização de segurança do Electron

O `preload.js` é obrigatório na versão Desktop. Não o remova: ele permite manter `nodeIntegration` desligado e `contextIsolation` ligado.

A caixa cinza embaixo da tela do app mostra tudo o que está acontecendo. Se travar,
copie o que está escrito ali.


## Receção de ficheiros na Web (Fase 3)

Em navegadores compatíveis com a File System Access API (por exemplo, versões
atuais do Chrome e Edge em contexto seguro HTTPS), ao aceitar um ficheiro o
utilizador escolhe o destino e o Sinapse grava os blocos diretamente no disco.
Isto reduz bastante o uso de memória em transferências grandes.

Em navegadores sem esta API, mantém-se o método compatível de reunir o ficheiro
em memória e iniciar a descarga no fim. A disponibilidade depende do navegador;
a versão Desktop continua a gravar em Downloads através do processo principal.



## Configurar TURN Metered no Render

O servidor inclui o endpoint `GET /turn-credentials`, utilizado pela Web e pelo
Desktop para obter a lista ICE. Para ativar a integração no Render, configure
estas variáveis em **Environment**:

- `METERED_DOMAIN`: domínio da aplicação Metered, por exemplo
  `minha-app.metered.live` (sem caminho).
- `METERED_API_KEY`: API Key de uma credencial TURN criada no painel Metered
  (em Get credential → Show API Key).
- `METERED_REGION`: opcional; por exemplo `global`, se quiser fixar uma região.

**Importante:** `METERED_API_KEY` é a chave da credencial TURN. Não coloque a
Secret Key geral da conta Metered nesta variável. A Secret Key nunca deve ser
exposta ao navegador. O servidor consulta a API oficial Metered e devolve
apenas a lista `iceServers` necessária ao WebRTC. A resposta fica em cache
durante 5 minutos para evitar pedidos repetidos.

Depois de guardar as variáveis, faça um novo deploy no Render. Pode verificar
o servidor abrindo `/health` no domínio do Render: deverá responder com
`{"ok":true,"service":"sinapse-signaling"}`. O endpoint `/turn-credentials`
deverá responder com `iceServers` quando a configuração Metered estiver válida.

Os 500 MB gratuitos são uma quota do serviço Metered, não um limite de tamanho
de ficheiro do Sinapse. Só o tráfego que passa pelo TURN consome essa quota;
uma ligação WebRTC direta não usa o retransmissor.


## Sinapse 1.16.0 — retoma persistente (Electron)

1. Instalar/atualizar a aplicação com o pacote 1.16.0.
2. Iniciar uma receção Electron e interrompê-la (não cancelar manualmente).
3. Fechar e reabrir o Sinapse.
4. No dispositivo remetente, voltar a selecionar exatamente o mesmo ficheiro e iniciar o envio/retoma.
5. O recetor deve reconhecer o parcial local e continuar a partir dos checkpoints guardados.
6. Quando terminar, confirmar o SHA-256 e verificar o ficheiro final em Downloads.

Os ficheiros parciais ficam em Downloads com nomes ocultos `.UUID.sinapse-partial`; os metadados ficam em `userData/transferencias-parciais`. Não apagar esses ficheiros se pretender recuperar uma receção interrompida.


## Sinapse 1.17.0 — QR Code local

- O ficheiro `qrcode.min.js` deve permanecer na mesma pasta de `index.html`.
- No alojamento Web, publicar também `qrcode.min.js` junto com `index.html`.
- No Electron, o ficheiro já está incluído na configuração do empacotamento.
- Não é necessário adicionar dependências npm para gerar QR Codes.
- O QR é criado localmente; o endereço da sala deixa de ser enviado a `api.qrserver.com`.
- Testar lendo o QR com um telemóvel e confirmar que abre a versão Web do Sinapse.
