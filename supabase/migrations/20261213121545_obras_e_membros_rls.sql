-- Fase 4 · Obras: quem vê qual obra, e quem põe e tira pessoa de obra.
-- Admin mestre e Gerente (ativos) veem todas; os outros ativos, só as obras em que estão em membros.
-- Pendente e bloqueado: nada (meu_papel() é nulo).

create or replace function privado.vejo_obra(p_obra uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    privado.meu_papel() in ('admin_master', 'gerente')
    or (privado.meu_papel() is not null
        and exists (select 1 from public.membros m where m.obra_id = p_obra and m.profile_id = auth.uid())),
    false)
$$;
revoke all on function privado.vejo_obra(uuid) from public, anon;
grant execute on function privado.vejo_obra(uuid) to authenticated;

-- obras: ver (quadro obra.ver); criar, editar e apagar só a gestão (obra.criar/editar/apagar).
create policy "obras: ver as liberadas" on public.obras
  for select to authenticated using ((select privado.vejo_obra(id)));
create policy "obras: gestão cria" on public.obras
  for insert to authenticated with check ((select privado.meu_papel()) in ('admin_master', 'gerente'));
create policy "obras: gestão edita" on public.obras
  for update to authenticated
  using ((select privado.meu_papel()) in ('admin_master', 'gerente'))
  with check ((select privado.meu_papel()) in ('admin_master', 'gerente'));
create policy "obras: gestão apaga" on public.obras
  for delete to authenticated using ((select privado.meu_papel()) in ('admin_master', 'gerente'));

-- membros: gestão vê todos; os outros, só as próprias linhas (equipe.ver "só os dele").
-- Pôr e tirar pessoa de obra: só o Admin mestre (equipe.por_tirar). Ninguém edita uma linha: tira e põe.
create policy "membros: ver" on public.membros
  for select to authenticated
  using ((select privado.meu_papel()) in ('admin_master', 'gerente')
         or (profile_id = (select auth.uid()) and (select privado.meu_papel()) is not null));
create policy "membros: admin põe" on public.membros
  for insert to authenticated with check ((select privado.sou_admin()));
create policy "membros: admin tira" on public.membros
  for delete to authenticated using ((select privado.sou_admin()));
revoke update on public.membros from authenticated;

-- Nomes da equipe de uma obra, para a ficha da obra (gestão). O Gerente não lê profiles
-- (e-mail de terceiro é só do admin): esta função devolve só id e nome, e só para quem vê a obra.
create or replace function public.equipe_da_obra(p_obra uuid)
returns table (membro_id uuid, profile_id uuid, nome text, role text)
language sql stable security definer set search_path = '' as $$
  select m.id, p.id, p.nome, p.role
  from public.membros m join public.profiles p on p.id = m.profile_id
  where m.obra_id = p_obra
    and (select privado.meu_papel()) in ('admin_master', 'gerente')
  order by p.nome
$$;
revoke all on function public.equipe_da_obra(uuid) from public, anon;
grant execute on function public.equipe_da_obra(uuid) to authenticated;
