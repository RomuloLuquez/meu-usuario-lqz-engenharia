-- Diário de campo (Fase 4 · Diário). Regras do quadro "Quem pode o quê":
--   ver e criar: Admin mestre, Gerente e Usuário, na obra que veem e com o módulo Diário ligado.
--   editar: Admin mestre e Gerente; o Usuário só o diário que ele lançou, até 7 dias depois do dia.
--   apagar: Admin mestre e Gerente. Cliente: nunca vê diário; vê só as fotos marcadas para ele.

-- O módulo está ligado para mim? Mesma regra de moduloVisivel (src/lib/permissoes.js):
-- Admin mestre sempre; Cliente nunca; os outros, o que o admin marcou ou o padrão do papel.
-- p_padrao_usuario é o padrão do Usuário (módulo de dinheiro nasce desligado); o Gerente nasce com tudo.
create or replace function privado.tenho_modulo(p_modulo text, p_padrao_usuario boolean)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case
      when p.role = 'admin_master' then true
      when p.role = 'cliente' then false
      else coalesce((p.module_permissions ->> p_modulo)::boolean,
                    case when p.role = 'gerente' then true else p_padrao_usuario end)
    end
    from public.profiles p where p.id = auth.uid() and p.status = 'ativo'), false)
$$;
revoke all on function privado.tenho_modulo(text, boolean) from public;
grant execute on function privado.tenho_modulo(text, boolean) to authenticated;

-- "Hoje" no Brasil: current_date do banco é UTC e, à noite, já seria amanhã.
create or replace function privado.hoje()
returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Sao_Paulo')::date
$$;
grant execute on function privado.hoje() to authenticated;

create policy "diarios: ver" on public.diarios for select to authenticated
  using ((select privado.vejo_obra(obra_id)) and (select privado.tenho_modulo('diario', true)));

create policy "diarios: criar" on public.diarios for insert to authenticated
  with check ((select privado.vejo_obra(obra_id)) and (select privado.tenho_modulo('diario', true))
    and created_by = (select auth.uid()));

create policy "diarios: editar" on public.diarios for update to authenticated
  using ((select privado.vejo_obra(obra_id)) and (select privado.tenho_modulo('diario', true))
    and ((select privado.meu_papel()) in ('admin_master', 'gerente')
         or (created_by = (select auth.uid()) and data >= (select privado.hoje()) - 7)))
  with check ((select privado.vejo_obra(obra_id)) and (select privado.tenho_modulo('diario', true))
    and ((select privado.meu_papel()) in ('admin_master', 'gerente')
         or (created_by = (select auth.uid()) and data >= (select privado.hoje()) - 7)));

create policy "diarios: apagar" on public.diarios for delete to authenticated
  using ((select privado.vejo_obra(obra_id)) and (select privado.meu_papel()) in ('admin_master', 'gerente'));

-- Fotos: quem vê o diário vê as fotos; o Cliente, só as marcadas como visíveis.
-- Gravar foto chega com o envio de fotos (Fase 4b).
create policy "fotos: ver" on public.fotos for select to authenticated
  using ((select privado.vejo_obra(obra_id)) and (
    (select privado.tenho_modulo('diario', true))
    or ((select privado.meu_papel()) = 'cliente' and visivel_cliente)));

-- Nome de quem lançou cada diário da obra. O Usuário não lê o perfil dos outros (RLS de
-- profiles); esta função devolve só id e nome, e só de quem lançou diário numa obra que eu vejo.
create or replace function public.autores_dos_diarios(p_obra uuid)
returns table (id uuid, nome text) language sql stable security definer set search_path = '' as $$
  select p.id, p.nome from public.profiles p
  where privado.vejo_obra(p_obra) and privado.tenho_modulo('diario', true)
    and p.id in (select d.created_by from public.diarios d where d.obra_id = p_obra)
$$;
revoke all on function public.autores_dos_diarios(uuid) from public, anon;
grant execute on function public.autores_dos_diarios(uuid) to authenticated;
