-- Fase 2: login. Toda conta nova ganha uma linha em profiles, criada pelo banco.
-- O primeiro cadastro vira admin_master ativo; os outros nascem usuario/pendente.
-- Ninguém muda o próprio papel, situação ou módulos, e só admin_master ativo muda os dos outros.

-- Funções de apoio fora do schema public (não ficam expostas como API).
create schema if not exists privado;
grant usage on schema privado to authenticated;

-- Papel de quem está logado, só se a conta está ativa (pendente e bloqueado = null).
create or replace function privado.meu_papel() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid() and status = 'ativo'
$$;

create or replace function privado.sou_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(privado.meu_papel() = 'admin_master', false)
$$;

revoke all on function privado.meu_papel() from public, anon;
revoke all on function privado.sou_admin() from public, anon;
grant execute on function privado.meu_papel() to authenticated;
grant execute on function privado.sou_admin() to authenticated;

-- Cadastro novo -> linha em profiles. O que vem do navegador (metadata) só dá o nome.
create or replace function privado.criar_perfil_do_cadastro() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  primeiro boolean;
begin
  -- Dois cadastros ao mesmo tempo não viram admin os dois.
  perform pg_advisory_xact_lock(hashtext('lqz:primeiro_admin'));
  primeiro := not exists (select 1 from public.profiles);
  insert into public.profiles (id, email, nome, role, status)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'nome'), ''), split_part(new.email, '@', 1)),
    case when primeiro then 'admin_master' else 'usuario' end,
    case when primeiro then 'ativo' else 'pendente' end
  );
  return new;
end $$;

create trigger criar_perfil_do_cadastro
  after insert on auth.users
  for each row execute function privado.criar_perfil_do_cadastro();

-- A trava. Vale para quem chega pelo app (papel authenticated); o banco e o painel passam.
create or replace function privado.travar_perfil() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Perfil criado pelo navegador nasce sem poder nenhum.
    new.role := 'usuario';
    new.status := 'pendente';
    new.module_permissions := '{}'::jsonb;
    return new;
  end if;

  if new.id <> old.id or new.email <> old.email then
    raise exception 'Não é possível trocar o e-mail ou a conta de um perfil.' using errcode = '42501';
  end if;

  if new.role is distinct from old.role
     or new.status is distinct from old.status
     or new.module_permissions is distinct from old.module_permissions then
    if not privado.sou_admin() then
      raise exception 'Só o administrador muda papel, situação ou módulos.' using errcode = '42501';
    end if;
    if old.id = auth.uid() then
      raise exception 'Ninguém muda o próprio papel, situação ou módulos.' using errcode = '42501';
    end if;
  end if;

  return new;
end $$;

create trigger travar_perfil
  before insert or update on public.profiles
  for each row execute function privado.travar_perfil();

-- Regras de profiles: cada um lê o próprio; o admin ativo lê e altera todos.
-- Ninguém cria perfil pelo navegador (só o gatilho do cadastro) e ninguém apaga.
revoke insert, delete on public.profiles from authenticated;

create policy "profiles: ver o próprio ou admin vê todos" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select privado.sou_admin()));

create policy "profiles: só admin altera" on public.profiles
  for update to authenticated
  using ((select privado.sou_admin()))
  with check ((select privado.sou_admin()));
