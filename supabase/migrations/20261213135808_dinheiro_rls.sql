-- Pagamentos, notas fiscais, vínculos (conciliação) e contrato da obra (Fase 4 · Dinheiro).
-- Regras do quadro "Quem pode o quê":
--   ver: Admin mestre, Gerente e Usuário; o Usuário só se o Admin mestre ligou um módulo de dinheiro.
--   criar e editar pagamento e nota, vincular e desfazer vínculo: os mesmos.
--   apagar pagamento ou nota, e marcar "Dispensa nota": só Admin mestre e Gerente, e só sem vínculo.
--   contrato da obra: ver como o resto; criar e editar só Admin mestre e Gerente. Cliente: nada.
-- A soma dos vínculos nunca passa do valor do pagamento nem do da nota: quem garante é o gatilho,
-- em centavos, com a linha do pagamento e da nota travada (dois vínculos ao mesmo tempo não furam).

-- Vejo dinheiro desta obra? Vejo a obra e tenho algum módulo de dinheiro ligado.
-- Para o Usuário eles nascem desligados (false); o Gerente nasce com tudo; Admin mestre sempre.
create or replace function privado.vejo_dinheiro(p_obra uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.vejo_obra(p_obra) and (
    privado.tenho_modulo('pagamentos', false) or privado.tenho_modulo('notas', false)
    or privado.tenho_modulo('conciliacao', false) or privado.tenho_modulo('obras', false)
    or privado.tenho_modulo('comparativo', false) or privado.tenho_modulo('relatorios', false)), false)
$$;
revoke all on function privado.vejo_dinheiro(uuid) from public;
grant execute on function privado.vejo_dinheiro(uuid) to authenticated;

-- Lanço dinheiro nesta obra? Vejo a obra e tenho Pagamentos, Notas ou Conciliação ligado.
create or replace function privado.lanco_dinheiro(p_obra uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.vejo_obra(p_obra)
    and privado.meu_papel() in ('admin_master', 'gerente', 'usuario')
    and (privado.tenho_modulo('pagamentos', false) or privado.tenho_modulo('notas', false)
         or privado.tenho_modulo('conciliacao', false)), false)
$$;
revoke all on function privado.lanco_dinheiro(uuid) from public;
grant execute on function privado.lanco_dinheiro(uuid) to authenticated;

create or replace function privado.sou_gestao()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.meu_papel() in ('admin_master', 'gerente'), false)
$$;
grant execute on function privado.sou_gestao() to authenticated;

-- Pagamentos ------------------------------------------------------------------
create policy "pagamentos: ver" on public.pagamentos for select to authenticated
  using ((select privado.vejo_dinheiro(obra_id)));
create policy "pagamentos: criar" on public.pagamentos for insert to authenticated
  with check ((select privado.lanco_dinheiro(obra_id)) and created_by = (select auth.uid())
    and (dispensa_motivo is null or (select privado.sou_gestao())));
create policy "pagamentos: editar" on public.pagamentos for update to authenticated
  using ((select privado.lanco_dinheiro(obra_id))) with check ((select privado.lanco_dinheiro(obra_id)));
create policy "pagamentos: apagar" on public.pagamentos for delete to authenticated
  using ((select privado.vejo_dinheiro(obra_id)) and (select privado.sou_gestao())
    and not exists (select 1 from public.pagamento_notas v where v.pagamento_id = pagamentos.id));

-- Notas fiscais ---------------------------------------------------------------
create policy "notas: ver" on public.notas_fiscais for select to authenticated
  using ((select privado.vejo_dinheiro(obra_id)));
create policy "notas: criar" on public.notas_fiscais for insert to authenticated
  with check ((select privado.lanco_dinheiro(obra_id)) and created_by = (select auth.uid()));
create policy "notas: editar" on public.notas_fiscais for update to authenticated
  using ((select privado.lanco_dinheiro(obra_id))) with check ((select privado.lanco_dinheiro(obra_id)));
create policy "notas: apagar" on public.notas_fiscais for delete to authenticated
  using ((select privado.vejo_dinheiro(obra_id)) and (select privado.sou_gestao())
    and not exists (select 1 from public.pagamento_notas v where v.nota_id = notas_fiscais.id));

-- Vínculos: só se cria e se desfaz; mudar o valor de um vínculo é desfazer e vincular de novo.
revoke update on public.pagamento_notas from authenticated;
create policy "vinculos: ver" on public.pagamento_notas for select to authenticated
  using ((select privado.vejo_dinheiro(obra_id)));
create policy "vinculos: vincular" on public.pagamento_notas for insert to authenticated
  with check ((select privado.lanco_dinheiro(obra_id)) and created_by = (select auth.uid()));
create policy "vinculos: desfazer" on public.pagamento_notas for delete to authenticated
  using ((select privado.lanco_dinheiro(obra_id)));

-- Contrato da obra --------------------------------------------------------------
create policy "contrato: ver" on public.obras_contratos for select to authenticated
  using ((select privado.vejo_dinheiro(obra_id)));
create policy "contrato: criar" on public.obras_contratos for insert to authenticated
  with check ((select privado.vejo_obra(obra_id)) and (select privado.sou_gestao()));
create policy "contrato: editar" on public.obras_contratos for update to authenticated
  using ((select privado.vejo_obra(obra_id)) and (select privado.sou_gestao()))
  with check ((select privado.vejo_obra(obra_id)) and (select privado.sou_gestao()));

-- Travas de dinheiro (gatilhos) ------------------------------------------------------
-- Vínculo: mesma obra nos três; pagamento sem "Dispensa nota"; somas dentro do valor, em centavos.
create or replace function privado.conferir_vinculo()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  pag record;
  nota record;
  ja_pag numeric;
  ja_nota numeric;
begin
  -- Trava as duas linhas: dois vínculos ao mesmo tempo esperam um pelo outro.
  select id, obra_id, valor, dispensa_motivo into pag from public.pagamentos where id = new.pagamento_id for update;
  select id, obra_id, valor into nota from public.notas_fiscais where id = new.nota_id for update;
  if pag.id is null or nota.id is null then
    raise exception 'Pagamento ou nota não encontrados.' using errcode = '23503';
  end if;
  if pag.obra_id <> new.obra_id or nota.obra_id <> new.obra_id then
    raise exception 'Pagamento e nota são de obras diferentes.' using errcode = '23514';
  end if;
  if pag.dispensa_motivo is not null then
    raise exception 'Este pagamento está marcado como "Dispensa nota".' using errcode = '23514';
  end if;
  select coalesce(sum(valor), 0) into ja_pag from public.pagamento_notas where pagamento_id = new.pagamento_id;
  select coalesce(sum(valor), 0) into ja_nota from public.pagamento_notas where nota_id = new.nota_id;
  if round((ja_pag + new.valor) * 100) > round(pag.valor * 100) then
    raise exception 'O valor passa do que falta vincular no pagamento.' using errcode = '23514';
  end if;
  if round((ja_nota + new.valor) * 100) > round(nota.valor * 100) then
    raise exception 'O valor passa do que falta vincular na nota.' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger pagamento_notas_conferir before insert on public.pagamento_notas
  for each row execute function privado.conferir_vinculo();

-- Pagamento: não muda de obra; valor não fica menor que o já vinculado; "Dispensa nota" só a
-- gestão marca, e só sem vínculo.
create or replace function privado.travar_pagamento()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  vinculado numeric;
begin
  select coalesce(sum(valor), 0) into vinculado from public.pagamento_notas where pagamento_id = new.id;
  if new.obra_id is distinct from old.obra_id then
    raise exception 'O pagamento não muda de obra.' using errcode = '42501';
  end if;
  if round(new.valor * 100) < round(vinculado * 100) then
    raise exception 'O valor não pode ficar menor que o já vinculado a notas.' using errcode = '23514';
  end if;
  if new.dispensa_motivo is distinct from old.dispensa_motivo then
    if not privado.sou_gestao() then
      raise exception 'Só o Admin mestre e o Gerente marcam "Dispensa nota".' using errcode = '42501';
    end if;
    if vinculado > 0 then
      raise exception 'Este pagamento já tem nota vinculada; desfaça o vínculo antes.' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
create trigger pagamentos_travar before update on public.pagamentos
  for each row execute function privado.travar_pagamento();

create or replace function privado.travar_nota()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  vinculado numeric;
begin
  if new.obra_id is distinct from old.obra_id then
    raise exception 'A nota não muda de obra.' using errcode = '42501';
  end if;
  select coalesce(sum(valor), 0) into vinculado from public.pagamento_notas where nota_id = new.id;
  if round(new.valor * 100) < round(vinculado * 100) then
    raise exception 'O valor não pode ficar menor que o já pago por vínculos.' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger notas_fiscais_travar before update on public.notas_fiscais
  for each row execute function privado.travar_nota();

-- Nomes dos fornecedores, sem CNPJ, telefone nem e-mail (fornecedores.ver_nome no quadro):
-- para mostrar de quem é um pagamento ou uma nota. Ficha completa chega com o módulo Fornecedores.
create or replace function public.nomes_dos_fornecedores()
returns table (id uuid, nome text) language sql stable security definer set search_path = '' as $$
  select f.id, f.nome from public.fornecedores f
  where privado.meu_papel() in ('admin_master', 'gerente', 'usuario')
$$;
revoke all on function public.nomes_dos_fornecedores() from public, anon;
grant execute on function public.nomes_dos_fornecedores() to authenticated;
