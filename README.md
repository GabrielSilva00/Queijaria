# Queijaria DalBello

Landing page, catálogo e pedidos da Queijaria DalBello Jersey. A loja usa uma linguagem editorial, com fotos dos produtos como elemento central. O painel reúne pedidos, produtos, categorias, configurações e relatórios.

## Demonstração JSON na Vercel

Importe a branch `main` como um projeto Next.js e faça o deploy. Na ausência de `DATABASE_URL`, o projeto abre a demonstração com o catálogo de [`data/demo.json`](data/demo.json). Pedidos, configurações e edições do catálogo são salvos como JSON no navegador. O botão **Painel administrativo** abre os controles da demonstração. Use apenas dados fictícios. O acompanhamento funciona no mesmo navegador que registrou o pedido, inclusive após atualizar a página.

Para testar esse modo localmente, inicie o projeto sem `DATABASE_URL` e sem `LOCAL_DATABASE_PATH`. Se já tiver um `.env` para PGlite, use `LOCAL_DATABASE_PATH= npm run dev` com `DATABASE_URL` vazia.

## Rodar a demonstração com PGlite

Requisitos: Node.js 22 ou superior e npm. O banco local de desenvolvimento usa PGlite, com o mesmo esquema SQL aplicado no PostgreSQL externo.

```sh
npm ci
mkdir -p .dalbello
cp .env.example .env
```

Em `.env`, configure:

```dotenv
LOCAL_DATABASE_PATH=.dalbello/postgres
DEMO_SEED=1
ENABLE_DEMO_ADMIN=1
SITE_URL=http://localhost:3000
```

```sh
npm run db:migrate
npm run db:seed
npm run dev
```

Abra a porta 3000 no ambiente em que o servidor estiver rodando. Use **Painel administrativo** no cabeçalho ou no menu do celular. Quem ainda não tem sessão ativa entra por um diálogo na própria loja.

| Acesso exclusivo de demonstração | Valor |
| --- | --- |
| E-mail | `demo@dalbello.example` |
| Senha | `DalBello!Visita-2026#Cafe` |

O seed cadastra **12 produtos e 8 pedidos** em um banco vazio. Reexecutá-lo depois que a loja foi configurada preserva os dados existentes. Os nomes visíveis no catálogo enviado serviram de referência. Fotos, preços, pesos, sabores, descrições, clientes, endereço de teste e condições de venda são ilustrativos. O WhatsApp e o link do Maps são os fornecidos para a queijaria. O endereço de apresentação, os dias de funcionamento e a oferta de cafeteria aguardam confirmação.

Use dados fictícios no checkout de demonstração. O Pix da demonstração consiste em instruções fictícias. O compartilhamento no WhatsApp abre uma conversa a ser escolhida pelo cliente e não envia mensagem automaticamente.

## Design system

| Elemento | Padrão |
| --- | --- |
| Cores | Verde DalBello `#034B48`, verde suave `#E7F0E8`, fundo claro `#F5F8F3`, dourado `#F4CA5D` e texto `#182E29`. |
| Tipografia | Fraunces para títulos e DM Sans para texto, controles e tabelas. Fontes hospedadas com a aplicação. |
| Espaçamento | Base de 4 px. Controles usam intervalos de 8 a 16 px, grupos de conteúdo usam 24 a 32 px e seções usam respiros responsivos. |
| Ações | Verde sólido para a ação principal, contorno para ações secundárias e amarelo sobre fundos escuros. Controles incluem foco visível, estados de carregamento e erro. |
| Interface | Ícones Lucide complementam as ações. Modais nativos mantêm o foco no diálogo e fecham com Escape. Tabelas do painel rolam horizontalmente em telas estreitas. |
| Fotografia | Luz quente, enquadramentos de textura e materiais como cerâmica, madeira e linho. Imagens demonstrativas em `public/images`. O JPEG original está em `public/images/dalbello-logo.jpeg`. A versão usada na abertura e no menu é `public/images/dalbello-logo.png`, com fundo transparente e opção de substituição nas configurações. As três imagens da seção **Conheça o espaço** são ilustrativas. |

## Operação e arquitetura

- **Loja** — a landing page está em `/`, o catálogo em `/catalogo`, o checkout em `/checkout` e o acompanhamento em `/acompanhar/[token]`. O carrinho fica no navegador. O link de acompanhamento é privado e funciona como credencial do pedido.
- **Pedidos** — o servidor valida as variações e a disponibilidade, calcula preços em centavos e registra os dados do momento da compra. Reenviar o mesmo checkout reutiliza o pedido já registrado. A entrega é opcional e usa uma taxa fixa configurável. O Pix usa instruções e confirmação manual. O cartão é no recebimento. As formas disponíveis são controladas no painel.
- **Painel** — o acesso exige sessão administrativa. Os indicadores e relatórios consultam o banco. Os filtros usam a data de criação do pedido no fuso de São Paulo, e o faturamento considera pedidos concluídos.
- **Imagens** — envie as fotos ao Cloudinary ou Supabase Storage e cole a URL pública HTTPS no formulário de produto ou logotipo. O Next.js otimiza as imagens exibidas. Para trocar a capa e as fotos editoriais, substitua os arquivos referenciados em `app/(loja)/page.tsx`.
- **Código** — App Router, React, TypeScript, Tailwind CSS, Lucide, PostgreSQL via `pg` e SQL parametrizado. As regras ficam em `lib/store.ts`, a validação em `lib/validation.ts` e o esquema em `db/001_initial.sql`. As mutações administrativas exigem autenticação no servidor. Senhas usam scrypt com sal aleatório e as sessões usam cookies HttpOnly.
- **Integrações** — a loja abre os links fornecidos para WhatsApp e Maps. Pagamentos, cálculo de frete por CEP e despacho não têm integração externa. O campo de instruções do Pix é informativo.

## Publicar com PostgreSQL compartilhado na Vercel

1. Crie um PostgreSQL externo em uma região próxima à do aplicativo. Use bancos separados para produção, demonstração e testes.
2. Configure `DATABASE_URL` com a conexão PostgreSQL e TLS conforme as instruções do provedor. Para serviços com pooler, use a conexão recomendada para aplicações serverless no runtime e uma conexão apropriada para migrações no terminal.
3. No ambiente de destino, execute `npm ci` e `npm run db:migrate`. Para criar um administrador, forneça `ADMIN_EMAIL` e `ADMIN_PASSWORD` ao processo e execute `npm run db:admin`. Use uma senha exclusiva de pelo menos 16 caracteres. As variáveis do administrador só são necessárias durante o comando.
4. Importe o repositório na Vercel com o preset Next.js, Node 22 ou superior e `npm run build`. Defina `DATABASE_URL` e `SITE_URL` para o ambiente de destino. Em produção, deixe `LOCAL_DATABASE_PATH`, `DEMO_SEED` e `ENABLE_DEMO_ADMIN` desativados.
5. No primeiro acesso ao painel, cadastre as categorias, produtos e informações comerciais verificadas. Habilite os pedidos online na aba **Configurações** depois de revisar preços e regras de recebimento. Para uma prévia hospedada de demonstração, use um banco separado, aplique a migração e o seed e habilite `ENABLE_DEMO_ADMIN=1` apenas no ambiente com acesso controlado.

As migrações e o seed são executados pelo operador. O build pode ser feito antes de configurar o banco, pois as páginas com dados consultam o PostgreSQL em runtime.

## Pedidos na mesa

1. No painel, abra **Mesas** e cadastre os números usados no salão. Para instalar um tablet, habilite o link dedicado ao cadastrá-lo ou editá-lo.
2. Em **Configurar mesa**, gere o QR Code, baixe o PNG e imprima-o. Para NFC, grave a mesma URL como registro NDEF do tipo URL. **Gravar NFC** funciona em navegadores e aparelhos com Web NFC. Em outros dispositivos, use **Copiar link NFC** e o aplicativo da etiqueta.
3. No tablet, abra o link dedicado e adicione `/tablet` à tela inicial. O vínculo fica salvo naquele navegador. Renovar o QR Code/NFC ou o acesso do tablet invalida os links anteriores daquele tipo.
4. O cliente abre o cardápio identificado pelo número da mesa, seleciona os itens, informa o nome na revisão e envia. O pagamento é feito no local.
5. A bancada abre **Bancada** para confirmar, iniciar o preparo e sinalizar que está pronto. A equipe de salão abre **Garçons** para acompanhar a fila e marcar quando servir. As filas compartilhadas atualizam a cada 5 segundos enquanto a tela está visível.
6. Em **Garçons → Iniciar pedido**, selecione a mesa, escolha um dos nomes do atendimento atual ou informe o nome de um novo cliente. Adicione os itens e envie para a bancada.
7. Em **Mesas → Configurar mesa**, veja se a mesa está ocupada e os nomes registrados. O primeiro pedido abre o atendimento. Depois de servir ou cancelar todos os pedidos, use **Encerrar atendimento** para liberar a mesa. Os pedidos continuam no histórico.

No modo JSON, as mesas e pedidos de teste ficam no mesmo navegador. Para operar com celulares, tablets e telas de equipe diferentes, configure `DATABASE_URL` e execute `npm run db:migrate`. As migrações de mesas e atendimentos preservam o histórico de pedidos. Gere os QR Codes no domínio onde o cardápio será usado.

## Verificações

```sh
npm run typecheck
npm test
npm run build
```

Para executar os mesmos testes de regras em um PostgreSQL real, defina `TEST_DATABASE_URL` apontando para um **banco vazio de testes**, pois os testes escrevem dados.

O teste de navegador usa Chromium. Rode-o contra **uma instância local descartável de demonstração**. Ele detecta o modo JSON automaticamente. Para testar PostgreSQL ou PGlite, habilite o seed e o login de demonstração. O teste registra um pedido, altera seu status e muda uma configuração da loja.

```sh
E2E_BASE_URL=http://localhost:3000 CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e
```

Para testar o cadastro de mesas, QR Code, a fila de serviço e o vínculo de tablet, use uma instância descartável com o catálogo de demonstração:

```sh
E2E_BASE_URL=http://localhost:3000 CHROMIUM_PATH=/usr/bin/chromium npm run test:tables
```
