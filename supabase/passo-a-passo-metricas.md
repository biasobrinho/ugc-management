# Métricas automáticas do Instagram e TikTok: passo a passo

Depois de configurado, o Supabase da Bia puxa as métricas sozinho às 6h e às 18h (horário de Brasília). Cada publicação vira uma publicação na aba Performance, com medições de 24 horas, 48 horas, 7 dias e 30 dias. Nada disso depende do app estar aberto.

São quatro partes. A ordem importa: o Supabase precisa das chaves que você pega na Meta e no TikTok.

Endereço do app (usado várias vezes abaixo): `https://biasobrinho.github.io/ugc-management/`

---

## Parte 1. Instagram (uns 15 minutos)

1. **Conta profissional.** No Instagram da Bia: Configurações › Tipo de conta e ferramentas › Mudar para conta profissional › **Criador de conteúdo**. Se já for profissional, pule.
2. Entre em https://developers.facebook.com com uma conta do Facebook (pode ser a sua ou a da Bia) e aceite virar desenvolvedor, se pedir.
3. **Meus apps › Criar app.** No caso de uso, escolha o que fala de **Instagram** ("Gerenciar mensagens e conteúdo no Instagram" ou parecido). Dê o nome `UGC Management`.
4. Dentro do app, vá em **Instagram › Configuração da API com login do Instagram** (em inglês: *API setup with Instagram business login*).
   - Na etapa **"Configurar o login empresarial do Instagram"**, abra as configurações e, em **URIs de redirecionamento do OAuth**, cole o endereço do app (com a barra no final). Salve.
   - No topo dessa página aparecem o **ID do app do Instagram** e a **Chave secreta do app do Instagram**. Guarde os dois para a Parte 3. (Atenção: é o ID **do Instagram**, diferente do ID do app da Meta.)
5. **Funções do app › Funções › Adicionar pessoas › Testador do Instagram** e informe o @ da Bia.
6. A Bia aceita o convite: no navegador, em instagram.com › Configurações › **Apps e sites › Convites de testador**, toque em Aceitar.

O app pode continuar em **modo de desenvolvimento**. Como só a conta da Bia usa, não precisa mandar para análise da Meta.

## Parte 2. TikTok (uns 20 minutos, mais a aprovação)

1. Entre em https://developers.tiktok.com com o TikTok da Bia. **Manage apps › Connect an app** (ou *Create app*).
2. Preencha:
   - Ícone, nome `UGC Management`, categoria e uma descrição curta: "Painel pessoal da criadora para ver o desempenho dos próprios vídeos".
   - **Terms of Service URL:** `https://biasobrinho.github.io/ugc-management/privacidade.html#termos`
   - **Privacy Policy URL:** `https://biasobrinho.github.io/ugc-management/privacidade.html#privacidade`
   - **Platform:** Web, com o endereço do app.
3. **Products:** adicione **Login Kit** e **Display API**. No Login Kit, em **Redirect URI** (Web), cole o endereço do app.
4. **Scopes:** marque `user.info.basic`, `user.info.stats` e `video.list`.
5. Copie a **Client key** e a **Client secret** para a Parte 3.
6. **Testar antes da aprovação (opcional):** na mesma página, crie um **Sandbox**, adicione a conta da Bia como *target user* e use a Client key e a Client secret do Sandbox na Parte 3. Depois da aprovação, troque pelas chaves de produção.
7. **Submit for review.** O TikTok pede um vídeo curto mostrando o uso: grave a tela do app em Configurações › Instagram e TikTok › Conectar TikTok, o login e a aba Performance com os vídeos. A análise costuma levar de 3 a 7 dias.

## Parte 3. Supabase (uns 10 minutos)

Tudo no painel do projeto da Bia em https://supabase.com/dashboard.

1. **SQL Editor › New query:** cole o conteúdo de [`redes.sql`](redes.sql) e clique **Run**. Isso cria as tabelas. Os tokens ficam numa tabela que o site não consegue ler.
2. **Edge Functions › Deploy a new function › Via Editor:**
   - Nome: `redes` (exatamente assim).
   - Apague o exemplo, cole o conteúdo de [`functions/redes/index.ts`](functions/redes/index.ts) e clique **Deploy**.
   - Nos detalhes da função, desligue **Verify JWT** (*Enforce JWT verification*). A própria função confere o login da Bia.
3. **Edge Functions › Secrets:** adicione um por um.

   | Nome | Valor |
   |---|---|
   | `IG_CLIENT_ID` | ID do app do Instagram (Parte 1) |
   | `IG_CLIENT_SECRET` | Chave secreta do app do Instagram (Parte 1) |
   | `TT_CLIENT_KEY` | Client key do TikTok (Parte 2) |
   | `TT_CLIENT_SECRET` | Client secret do TikTok (Parte 2) |
   | `REDES_CRON` | Uma senha longa inventada por você, só letras e números (ex.: 40 caracteres) |

   Se ainda não tiver o TikTok, deixe as duas do TikTok para depois. O Instagram já funciona.
4. **Database › Extensions:** ative **pg_cron** e **pg_net**.
5. **SQL Editor › New query:** cole [`redes-agendamento.sql`](redes-agendamento.sql), troque `COLE_AQUI_O_REDES_CRON` pela mesma senha do `REDES_CRON` e clique **Run**. Isso agenda a coleta das 6h e 18h.

Nunca mande essas chaves secretas por chat. Elas ficam só nos Secrets do Supabase.

## Parte 4. No app

1. Abra o app, entre com o login da Bia (Configurações › Dados e backup).
2. **Configurações › Instagram e TikTok › Conectar Instagram.** Faça o login do Instagram e autorize. O app volta sozinho e já puxa as publicações.
3. Depois, o mesmo para **Conectar TikTok**.
4. Pronto. Para forçar uma coleta fora do horário, use **Puxar métricas agora**.

## O que vem de cada rede

| Métrica no app | Instagram | TikTok |
|---|---|---|
| Visualizações | sim | sim |
| Alcance | sim | não informa |
| Curtidas, comentários, compartilhamentos | sim | sim |
| Salvamentos | sim | não informa |
| Tempo médio assistido | Reels | não informa |
| Visitas ao perfil e novos seguidores | só posts do feed | não informa |
| Seguidores da conta (por dia) | sim | sim |

Sem alcance, o engajamento por alcance dos vídeos do TikTok fica em branco. As outras métricas aparecem normalmente.

## Como as medições são registradas

- A coleta roda a cada 12 horas. Quando uma publicação completa 24 horas, 48 horas, 7 dias ou 30 dias, a leitura daquele momento vira a medição correspondente.
- Publicações que já existiam quando a conta foi conectada ganham uma medição **"Primeira leitura (N dias)"**, com a idade real, para não misturar com as de 24 horas ou 7 dias.
- Se já existe uma publicação cadastrada à mão com o mesmo link, as métricas entram nela, sem duplicar.
- Uma medição feita ou editada à mão nunca é substituída. Uma publicação apagada não volta.
- O Instagram pode levar até 48 horas para consolidar os números.

## Se algo der errado

A aba Configurações › Instagram e TikTok mostra a última coleta e o erro, se houver. Os mais comuns:

- **"Falta configurar IG_CLIENT_ID…"**: falta um Secret da Parte 3.
- **"redirect_uri"** ou **"Invalid redirect"**: o endereço do app não foi cadastrado igual (com `https://` e a barra no final).
- **"Error validating access token"** ou token expirado: toque em **Reconectar**.
- **TikTok "scope not authorized"**: o app ainda não foi aprovado (use o Sandbox) ou falta marcar o scope.
