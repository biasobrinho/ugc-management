-- Métricas do Instagram e do TikTok (rode uma vez no SQL Editor do Supabase da Bia).
-- Os tokens ficam numa tabela que o site NÃO consegue ler: só a função "redes" (com a chave de serviço) acessa.

-- Contas conectadas: tokens e estado da última coleta
create table if not exists public.redes_contas (
  user_id uuid not null references auth.users(id) on delete cascade,
  rede text not null check (rede in ('instagram','tiktok')),
  conta_id text,
  usuario text,
  access_token text not null,
  refresh_token text,
  expira_em timestamptz,
  refresh_expira_em timestamptz,
  seguidores bigint,
  conectado_em timestamptz not null default now(),
  ultima_coleta timestamptz,
  ultimo_erro text,
  primary key (user_id, rede)
);
alter table public.redes_contas enable row level security;
-- o site lê só as colunas sem segredo
revoke all on public.redes_contas from anon, authenticated;
grant select (user_id, rede, usuario, seguidores, conectado_em, ultima_coleta, ultimo_erro) on public.redes_contas to authenticated;
drop policy if exists "dono le contas" on public.redes_contas;
create policy "dono le contas" on public.redes_contas for select using (auth.uid() = user_id);

-- Publicações e métricas puxadas (metricas = última leitura; fotos = leituras de 24 h, 48 h, 7 dias e 30 dias)
create table if not exists public.redes_midias (
  user_id uuid not null references auth.users(id) on delete cascade,
  rede text not null,
  midia_id text not null,
  publicado_em timestamptz,
  link text,
  legenda text,
  tipo text,
  duracao numeric,
  metricas jsonb not null default '{}'::jsonb,
  fotos jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now(),
  primary key (user_id, rede, midia_id)
);
alter table public.redes_midias enable row level security;
revoke all on public.redes_midias from anon, authenticated;
grant select on public.redes_midias to authenticated;
drop policy if exists "dono le midias" on public.redes_midias;
create policy "dono le midias" on public.redes_midias for select using (auth.uid() = user_id);

-- Total de seguidores por dia
create table if not exists public.redes_seguidores (
  user_id uuid not null references auth.users(id) on delete cascade,
  rede text not null,
  dia date not null,
  total bigint not null,
  primary key (user_id, rede, dia)
);
alter table public.redes_seguidores enable row level security;
revoke all on public.redes_seguidores from anon, authenticated;
grant select on public.redes_seguidores to authenticated;
drop policy if exists "dono le seguidores" on public.redes_seguidores;
create policy "dono le seguidores" on public.redes_seguidores for select using (auth.uid() = user_id);
