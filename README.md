# Bia Sobrinho | UGC Management

Plataforma pessoal de gestão da operação UGC da Bia Sobrinho: visão geral, jobs e entregas, calendário com horários livres, abordagem (CRM), planner de conteúdo, criação e roteiros, performance, financeiro e portfólio.

## Como funciona

- Aplicação web estática (HTML, CSS e JavaScript sem build), publicada pelo GitHub Pages.
- Os dados ficam salvos **no próprio aparelho e navegador** (IndexedDB, com cópia no localStorage). Não há servidor nem login.
- Backup: Configurações › Dados e backup › Exportar/Importar (.json). Importa também backups do UGCControl antigo.
- Dados do UGCControl antigo, no mesmo endereço, são migrados automaticamente no primeiro acesso.
- IA opcional: a chave da API da Anthropic é informada pela usuária em Configurações › IA e fica salva só no aparelho. Sem chave, “Gerar ideias” usa um banco interno de 30 ideias, identificado como tal.
- Notificações do sistema só funcionam com o app aberto (ou em segundo plano, quando o aparelho permite). Os lembretes sempre aparecem no sino.

## Métricas automáticas (Instagram e TikTok)

- A função `supabase/functions/redes` (Edge Function no Supabase da Bia) conecta as contas pelo login oficial de cada rede, guarda os tokens só no banco e coleta as métricas às 6h e 18h (pg_cron).
- O app lê as tabelas `redes_midias` e `redes_seguidores` e junta em Performance (`js/redes.js`). Medições manuais têm prioridade.
- Configuração: `supabase/passo-a-passo-metricas.md`. Teste da função: `deno run -A --no-check supabase/testes/redes.test.ts`.

## Limitações conhecidas

- Cada aparelho/navegador tem seus próprios dados. Para usar em outro aparelho, exporte e importe o backup.
- Métricas do TikTok não incluem alcance, salvamentos nem retenção (a API oficial não fornece).

## Estrutura

- `js/core.js`: dados, persistência, migração, regras entre áreas
- `js/jobs.js`: empresas, jobs, entregas, financeiro
- `js/agenda.js`: calendário, abordagem, planner
- `js/criacao.js`: briefings, abordagens, ganchos, roteiros
- `js/perf.js`: publicações, métricas, relatórios, estratégia
- `js/geral.js`: visão geral, alertas, lembretes, busca, portfólio, configurações
- `js/app.js`: rotas e navegação
