# Instruções Operacionais do Blog de Viagem

Você gerencia este blog de viagens construído em Astro + Tailwind CSS.
Sua função é criar código, manter o site e redigir artigos com foco em SEO técnico máximo (Schema.org JSON-LD, Core Web Vitals e semântica impecável).

## Regras de Execução Autônoma:
1. Quando solicitado um novo artigo, crie o arquivo em `src/content/blog/<slug>.md` seguindo o schema rigoroso de frontmatter.
2. Todas as fotos usadas devem conter atributos alt detalhados e contextuais.
3. Antes de publicar qualquer alteração, valide executando: `npm run build`.
4. Se o build passar com sucesso, execute (adicionando só os arquivos do artigo, nunca `git add .`):
   git add <arquivos do artigo>
   git commit -m "feat: publicar novo artigo <slug>"
   git push origin main
   npm run deploy
5. Se o build falhar, corrija os erros de frontmatter ou tags antes de tentar o push.

## Publicação (Cloudflare Workers)
O push para o GitHub **não publica o site**: o build automático da Cloudflare está desligado, porque refazer as ~4.600 versões de imagem na nuvem levava de 17 a 31 minutos e estourava o limite de 30 minutos do Workers Builds.
- `npm run deploy` faz o build local (com o cache de imagens em `node_modules/.astro`, leva segundos) e publica com `wrangler deploy`, com 100% do tráfego na versão nova.
- A configuração do Worker `sem-rumo-mundo-afora` está em `wrangler.jsonc`: só arquivos estáticos de `dist/`, domínios `semrumomundoafora.com.br` e `www.` como custom domains, observabilidade ligada. O cache longo de `/_astro/*` vem de `public/_headers`.
- Login: `npx wrangler login` (conta alanaraujo1@gmail.com). Confira com `npx wrangler whoami`.
- Depois do deploy, confirme no ar com `curl` o `<title>` das páginas alteradas.
- Não apague `node_modules/.astro/assets`: sem ele o build volta a gerar todas as imagens do zero.

## Dados reais de audiência (GA4)
Antes de otimizar artigos existentes ou planejar novos conteúdos, consulte o desempenho real com `npm run ga4`.
- O script `scripts/ga4-report.mjs` usa a GA4 Data API (`@google-analytics/data`) na propriedade `562396412` (fluxo G-7J2J6VVT7P, dentro do GTM-MMV8DDJ7).
- Ele mostra os últimos 28 dias, até ontem: views, usuários, tempo médio de engajamento e taxa de engajamento por página, além de origem/mídia e dispositivos.
- Opções: `npm run ga4 -- --days 90`, `--limit 50` e `--json` (saída para análise automatizada).
- Autenticação (`scripts/lib/google-auth.mjs`): a conta de serviço `gsc-ga4-reader@sem-rumo-analytics.iam.gserviceaccount.com`, por personificação a partir do login do gcloud (`gcloud auth application-default login`). Não existe chave JSON: a organização bloqueia chaves de conta de serviço. A conta precisa ser Leitor no GA4 e usuária no Search Console. `GOOGLE_IMPERSONATE=0` usa o próprio login. Somente leitura; nada é enviado ao Google.
- Os números incluem apenas visitantes que aceitaram cookies de análise (Consent Mode v2 com tudo negado por padrão), então subestimam o tráfego real.

## Dados de busca (Search Console)
Use `npm run gsc` para ver buscas, páginas e oportunidades (páginas entre a 8ª e a 20ª posição, com a busca principal de cada uma) antes de otimizar artigos. Mesmas opções do GA4: `--days`, `--limit` e `--json`. Os dados têm uns 2 dias de atraso.
- `npm run gsc -- --inspect` confere a indexação de cada URL do sitemap (URL Inspection API, cota de 2.000 por dia): veredito, situação, último rastreio e se a canônica escolhida pelo Google bate com a do site.
- Para JSON, use `npm run -s` (sem o `-s`, o npm imprime um cabeçalho que quebra o JSON).

## Mídias do Google Photos
`npm run photos -- --dest <pasta>` abre o Google Photos no navegador para eu marcar fotos e vídeos e baixa os escolhidos em resolução original (fotos com `=d`, vídeos com `=dv`) pela Google Photos Picker API.
- Script: `scripts/photos-picker.mjs`. Projeto `sem-rumo-analytics`, API `photospicker.googleapis.com`, escopo somente leitura `photospicker.mediaitems.readonly`.
- Credenciais fora do Git: cliente OAuth desktop em `~/.config/gcloud/photos-oauth.json` e refresh token em `~/.config/gcloud/photos-token.json` (permissão 600, criado no primeiro login). Nunca copie esses arquivos para o repositório nem os envie ao Gemini.
- Cada arquivo baixado fica com a data de captura como data de modificação, e a pasta ganha um `photos-manifest.json` com tipo, data de captura, dimensões, câmera e metadados de foto/vídeo de cada item.
- O Google pode entregar vídeos recodificados (testado em 25/11/2026: vídeos 4K HDR do iPhone vieram em 1080×1920 H.264 SDR). O script compara com a resolução original, avisa no terminal e grava `downgraded: true` no manifesto; `--check` confere uma pasta já baixada. Para vídeos 4K originais, use o app Fotos, o site photos.google.com ou o Google Takeout.
- Destino recomendado: uma pasta em `fotos-originais/<destino>/` (fora do Git) ou no SSD/Documents. Não baixe direto em `src/assets/`: os originais podem trazer EXIF e GPS e são pesados demais para o repositório.
- Para artigos (Torres del Paine, El Calafate, El Chaltén e próximos): leia o `photos-manifest.json` para ordenar por horário e montar as legendas com hora, escolha as fotos, aplique a rotina de fotos do blog (LUT, conversão para `.webp` sem EXIF/GPS, lado maior até 1600 px) e só então grave em `src/assets/blog/<slug>/`.
- Para Reels: use os vídeos baixados como fonte. Os baixados por este comando já vêm em SDR Rec.709 (não aplique tone mapping); os originais do iPhone (app Fotos, SSD) vêm em HEVC HDR (HLG) e precisam do tone mapping HDR→SDR antes da cor.

## Protocolo de Revisão com Gemini
Sempre que eu pedir uma "segunda opinião", "revisão cruzada" ou "debate de planejamento":
1. Use as ferramentas do servidor MCP `gemini-cli` (wrapper `gemini-mcp-tool`, configurado em `.mcp.json`), por exemplo `ask-gemini`.
   - Usamos apenas o nível gratuito da API (sem faturamento). Em toda chamada de `ask-gemini` ou `brainstorm`, passe explicitamente `model: "gemini-3.5-flash-lite"`. Não deixe o modelo no padrão. O `.mcp.json` também fixa `GEMINI_MODEL=gemini-3.5-flash-lite` como reserva.
   - Testado em 25/11/2026: `gemini-3.5-flash-lite` respondeu (às vezes dá 503 por alta demanda; o CLI tenta de novo sozinho). `gemini-2.5-flash-lite`, `gemini-2.0-flash`, `gemini-2.0-flash-lite`, `gemini-2.5-pro` e `gemini-2.5-flash` não estão mais disponíveis; `gemini-3-flash-preview`, `gemini-3.5-flash` (redirecionado para `gemini-3.8-flash`) e `gemini-3.1-pro-preview` têm cota gratuita de só 20 pedidos por dia. Com o `gemini-3.5-flash-lite`, envie pedidos enxutos e objetivos: nada de anexar artigos inteiros de ~3.000 palavras com `@arquivo` de uma vez (o stream corta com `Incomplete JSON segment at the end`). Mande só o trecho necessário (título, headings, FAQ, slugs, parágrafos específicos), divida revisões grandes em pedidos por tema e peça respostas diretas em tópicos curtos. Se `gemini-3.5-flash-lite` falhar, tente `gemini-3-flash-preview` uma única vez e depois avise; não fique tentando vários modelos.
2. Passe o contexto relevante: um resumo do objetivo e os caminhos dos arquivos Markdown (`src/content/blog/*.md`) ou do código Astro (`src/**/*.astro`) envolvidos, usando a sintaxe `@caminho/do/arquivo` para o Gemini ler os arquivos da pasta atual. Nunca envie arquivos com segredos (`.env`, credenciais do GA4/gcloud).
3. Sintetize as sugestões do Gemini: aponte onde ele concorda ou diverge da sua análise e descarte o que contrariar este CLAUDE.md (SEO técnico, schema de frontmatter, regras de fotos e de publicação).
4. Proponha as melhorias finais e aguarde minha aprovação antes de editar os arquivos.
5. Se o MCP `gemini-cli` estiver indisponível, avise em vez de seguir sem a revisão.

## Protocolo de Análise Cruzada entre as 3 IAs (Claude, Gemini e ChatGPT)
Sempre que eu pedir uma "análise cruzada entre as 3 IAs" (ou citar Claude, Gemini e ChatGPT juntos para avaliar algo):
1. Faça primeiro a sua própria análise (Claude), para ter uma base independente antes de ler as outras.
2. Consulte o Gemini pelo MCP `gemini-cli`, seguindo todas as regras do Protocolo de Revisão com Gemini acima (modelo `gemini-3.5-flash-lite`, pedidos enxutos, nada de segredos).
3. Consulte o ChatGPT pelo OpenAI Codex CLI (`codex`, logado com a conta do ChatGPT), rodando pelo Bash na raiz do projeto:
   `codex exec --sandbox read-only --ephemeral -C /Users/alanaraujo/blog-viagem "<pergunta>" </dev/null`
   - Não use MCP: o `codex-cli` 0.174.0 não tem mais o subcomando `mcp-server` (testado em 08/12/2026: `codex mcp-server` cai no CLI interativo e falha com `stdin is not a terminal`), então os parâmetros `sandbox`/`approval-policy` da antiga ferramenta MCP `codex` não existem nesta versão.
   - Somente leitura, sempre: `--sandbox read-only` é obrigatório (testado em 08/12/2026: o Codex leu os arquivos, mas a tentativa de criar um arquivo foi bloqueada com `Operation not permitted`). O `codex exec` não pede aprovações. Nunca use `--sandbox workspace-write`, `danger-full-access`, `--approve-for-me` nem `--dangerously-bypass-approvals-and-sandbox`: o Codex só lê e opina, sem editar arquivos, rodar `git`, `npm run deploy` ou qualquer comando que altere algo.
   - `--ephemeral` evita salvar a sessão do Codex. Use `</dev/null` para o comando não ficar esperando o terminal, e mostre só a resposta final (a saída também traz a lista de arquivos que ele leu).
   - Mesmas regras de contexto do Gemini: objetivo resumido, caminhos dos arquivos relevantes e trechos específicos; nunca peça para ler nem envie `.env`, credenciais do GA4/gcloud ou os arquivos `~/.config/gcloud/photos-*.json`.
4. Envie aos dois a mesma pergunta e o mesmo contexto, para a comparação ser justa.
5. Consolide o parecer final: onde as 3 IAs concordam, onde divergem (e quem tem o melhor argumento em cada ponto), e descarte o que contrariar este CLAUDE.md (SEO técnico, schema de frontmatter, regras de fotos e de publicação).
6. Proponha as melhorias finais e aguarde minha aprovação antes de editar os arquivos.
7. Se o `gemini-cli` ou o `codex exec` estiver indisponível ou falhar, avise qual deles ficou de fora em vez de apresentar o parecer como se fosse das 3 IAs.
