-- Coleta automática duas vezes por dia (6h e 18h de Brasília = 9h e 21h UTC).
-- Antes de rodar: em Database > Extensions, ative "pg_cron" e "pg_net".
-- Troque COLE_AQUI_O_REDES_CRON pelo mesmo valor do segredo REDES_CRON que você criou nas Edge Functions.

select cron.unschedule('redes-coleta') where exists (select 1 from cron.job where jobname = 'redes-coleta');

select cron.schedule(
  'redes-coleta',
  '0 9,21 * * *',
  $$
  select net.http_post(
    url := 'https://txdhfcatyxtjaclelijb.supabase.co/functions/v1/redes',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-redes-cron', 'COLE_AQUI_O_REDES_CRON'),
    body := '{"acao":"coleta"}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
