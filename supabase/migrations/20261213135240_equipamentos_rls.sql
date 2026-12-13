-- Equipamentos (Fase 4). Regras do quadro "Quem pode o quê":
--   ver, ver a locadora, cadastrar, editar, mover de obra e mudar situação: Admin mestre, Gerente e
--   Usuário com o módulo Equipamentos ligado; apagar: Admin mestre e Gerente. Cliente: nada.
-- obra_id vazio = "No depósito" (exceção consciente do AGENTS.md): vê quem tem o módulo.
-- Mover de obra só para uma obra que a pessoa também vê (o with check confere a linha nova).

create or replace function privado.vejo_equipamento(p_obra uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select privado.tenho_modulo('equipamentos', true)
    and (p_obra is null or privado.vejo_obra(p_obra))
$$;
revoke all on function privado.vejo_equipamento(uuid) from public;
grant execute on function privado.vejo_equipamento(uuid) to authenticated;

create policy "equipamentos: ver" on public.equipamentos for select to authenticated
  using ((select privado.vejo_equipamento(obra_id)));

create policy "equipamentos: cadastrar" on public.equipamentos for insert to authenticated
  with check ((select privado.vejo_equipamento(obra_id)) and created_by = (select auth.uid()));

create policy "equipamentos: editar e mover" on public.equipamentos for update to authenticated
  using ((select privado.vejo_equipamento(obra_id)))
  with check ((select privado.vejo_equipamento(obra_id)));

create policy "equipamentos: apagar" on public.equipamentos for delete to authenticated
  using ((select privado.vejo_equipamento(obra_id)) and (select privado.meu_papel()) in ('admin_master', 'gerente'));

-- Nome da locadora de cada equipamento que eu vejo. A tabela fornecedores (com CNPJ, telefone e
-- e-mail) ainda está fechada; esta função devolve só id e nome, e só das locadoras dos meus equipamentos.
create or replace function public.locadoras_dos_equipamentos()
returns table (id uuid, nome text) language sql stable security definer set search_path = '' as $$
  select f.id, f.nome from public.fornecedores f
  where f.id in (select e.fornecedor_id from public.equipamentos e where privado.vejo_equipamento(e.obra_id))
$$;
revoke all on function public.locadoras_dos_equipamentos() from public, anon;
grant execute on function public.locadoras_dos_equipamentos() to authenticated;
