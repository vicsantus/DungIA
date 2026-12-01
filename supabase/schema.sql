-- Dungia: cópia na nuvem dos dados de cada conta (chave do Gemini, modelo, partidas, histórias criadas).
-- Cole no Supabase: SQL Editor > New query > Run.
create table public.itens (
  dono uuid not null default auth.uid() references auth.users on delete cascade,
  chave text not null,         -- 'perfil' | 'campanha:<id>' | 'historia:<id>'
  valor jsonb not null,
  atualizado bigint not null,  -- milissegundos
  primary key (dono, chave)
);

-- Cada usuário só enxerga e altera as próprias linhas.
alter table public.itens enable row level security;
create policy "so o dono" on public.itens
  for all using (auth.uid() = dono) with check (auth.uid() = dono);
