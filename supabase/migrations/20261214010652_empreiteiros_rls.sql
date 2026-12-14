-- Empreiteiros: contratos, itens do escopo, boletins de medição e suas linhas (Fase 4).
-- Regras do quadro "Quem pode o quê" (módulo de dinheiro):
--   ver: Admin mestre, Gerente e Usuário com o módulo Empreiteiros (desligado por padrão para o
--   Usuário). Quem tem Relatórios também lê, porque o BI mostra os contratos.
--   criar, editar (só em Elaboração), enviar, aprovar, concluir, lançar boletim, apagar (só sem
--   boletim): só a gestão (Admin mestre e Gerente) com o módulo. Cliente: nada.
-- Boletim e suas linhas não se editam nem se apagam: são o histórico do que se pagou.
-- Ativar o contrato (valor + itens) e lançar o boletim (boletim + linhas) são uma função só cada,
-- numa transação: ou grava tudo, ou nada.

create or replace function privado.vejo_empreiteiros(p_obra uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.vejo_obra(p_obra) and privado.meu_papel() in ('admin_master', 'gerente', 'usuario')
    and (privado.tenho_modulo('empreiteiros', false) or privado.tenho_modulo('relatorios', false)), false)
$$;
create or replace function privado.lanco_empreiteiros(p_obra uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.vejo_obra(p_obra) and privado.sou_gestao() and privado.tenho_modulo('empreiteiros', false), false)
$$;
revoke all on function privado.vejo_empreiteiros(uuid), privado.lanco_empreiteiros(uuid) from public;
grant execute on function privado.vejo_empreiteiros(uuid), privado.lanco_empreiteiros(uuid) to authenticated;

-- Contratos ---------------------------------------------------------------------------------------
create policy "contratos emp: ver" on public.empreiteiro_contratos for select to authenticated
  using ((select privado.vejo_empreiteiros(obra_id)));
create policy "contratos emp: criar" on public.empreiteiro_contratos for insert to authenticated
  with check ((select privado.lanco_empreiteiros(obra_id)) and created_by = (select auth.uid()));
create policy "contratos emp: editar" on public.empreiteiro_contratos for update to authenticated
  using ((select privado.lanco_empreiteiros(obra_id))) with check ((select privado.lanco_empreiteiros(obra_id)));
create policy "contratos emp: apagar" on public.empreiteiro_contratos for delete to authenticated
  using ((select privado.lanco_empreiteiros(obra_id)));

-- Itens do escopo -----------------------------------------------------------------------------------
create policy "itens emp: ver" on public.empreiteiro_itens for select to authenticated
  using ((select privado.vejo_empreiteiros(obra_id)));
create policy "itens emp: criar" on public.empreiteiro_itens for insert to authenticated
  with check ((select privado.lanco_empreiteiros(obra_id)) and created_by = (select auth.uid()));
create policy "itens emp: editar" on public.empreiteiro_itens for update to authenticated
  using ((select privado.lanco_empreiteiros(obra_id))) with check ((select privado.lanco_empreiteiros(obra_id)));
create policy "itens emp: apagar" on public.empreiteiro_itens for delete to authenticated
  using ((select privado.lanco_empreiteiros(obra_id)));

-- Boletins e linhas: só lançar --------------------------------------------------------------------
revoke update, delete on public.empreiteiro_boletins, public.empreiteiro_boletim_linhas from authenticated;
create policy "boletins emp: ver" on public.empreiteiro_boletins for select to authenticated
  using ((select privado.vejo_empreiteiros(obra_id)));
create policy "boletins emp: lancar" on public.empreiteiro_boletins for insert to authenticated
  with check ((select privado.lanco_empreiteiros(obra_id)) and created_by = (select auth.uid()));
create policy "linhas emp: ver" on public.empreiteiro_boletim_linhas for select to authenticated
  using ((select privado.vejo_empreiteiros(obra_id)));
create policy "linhas emp: lancar" on public.empreiteiro_boletim_linhas for insert to authenticated
  with check ((select privado.lanco_empreiteiros(obra_id)) and created_by = (select auth.uid()));

alter table public.empreiteiro_boletins alter column data set default privado.hoje();

-- Contas (as mesmas de src/lib/empreiteiros.js, em centavos e com 4 casas na quantidade) --------
create or replace function privado.total_do_contrato_emp(p_contrato uuid)
returns bigint language sql volatile security definer set search_path = '' as $$
  select case c.tipo_valor
    when 'Global' then coalesce(round(c.valor_global * 100), 0)::bigint
    when 'Por escopo' then coalesce((select sum(round(i.quantidade * i.preco_unitario * 100)) from public.empreiteiro_itens i
                                     where i.contrato_id = c.id), 0)::bigint
    else 0 end
  from public.empreiteiro_contratos c where c.id = p_contrato
$$;
create or replace function privado.medido_do_item_emp(p_item uuid)
returns numeric language sql volatile security definer set search_path = '' as $$
  select coalesce(sum(round(quantidade * 10000)), 0) / 10000 from public.empreiteiro_boletim_linhas where item_id = p_item
$$;
create or replace function privado.medido_por_inteiro_emp(p_contrato uuid)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare
  c public.empreiteiro_contratos;
begin
  select * into c from public.empreiteiro_contratos where id = p_contrato;
  if privado.total_do_contrato_emp(p_contrato) <= 0 then return false; end if;
  if c.tipo_valor = 'Global' then
    return (select coalesce(sum(round(valor * 100)), 0) from public.empreiteiro_boletins where contrato_id = p_contrato)
      >= round(c.valor_global * 100);
  end if;
  return not exists (select 1 from public.empreiteiro_itens i where i.contrato_id = p_contrato
    and privado.medido_do_item_emp(i.id) < round(i.quantidade, 4));
end $$;
revoke all on function privado.total_do_contrato_emp(uuid), privado.medido_do_item_emp(uuid),
  privado.medido_por_inteiro_emp(uuid) from public;

-- Travas do contrato ---------------------------------------------------------------------------------
create or replace function privado.travar_contrato_emp()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  ordem constant text[] := array['Em Elaboração', 'Enviado p/ Aprovação', 'Aprovado / Ativo', 'Concluído'];
  de int;
  para int;
begin
  if tg_op = 'DELETE' then
    if exists (select 1 from public.empreiteiro_boletins where contrato_id = old.id) then
      raise exception 'Este contrato já tem medição lançada e não pode ser apagado.' using errcode = '23514';
    end if;
    return old;
  end if;
  if tg_op = 'INSERT' then
    if new.situacao <> 'Em Elaboração' or new.tipo_valor is not null or new.valor_global is not null then
      raise exception 'Contrato novo começa em "Em Elaboração", sem valor.' using errcode = '23514';
    end if;
    return new;
  end if;
  if (new.obra_id, new.created_by) is distinct from (old.obra_id, old.created_by) then
    raise exception 'O contrato não muda de obra nem de autor.' using errcode = '42501';
  end if;
  if (new.fornecedor_id, new.descricao) is distinct from (old.fornecedor_id, old.descricao)
     and not (old.situacao = 'Em Elaboração' and new.situacao = 'Em Elaboração') then
    raise exception 'Empreiteiro e descrição só mudam com o contrato em Elaboração.' using errcode = '23514';
  end if;
  if (new.tipo_valor, new.valor_global) is distinct from (old.tipo_valor, old.valor_global)
     and not (old.situacao = 'Enviado p/ Aprovação' and new.situacao = 'Aprovado / Ativo') then
    raise exception 'O valor do contrato só se cadastra ao aprová-lo.' using errcode = '23514';
  end if;
  if new.situacao is not distinct from old.situacao then
    return new;
  end if;
  de := array_position(ordem, old.situacao);
  para := array_position(ordem, new.situacao);
  if abs(para - de) <> 1 then
    raise exception 'O contrato está em "%" e não pode ir para "%".', old.situacao, new.situacao using errcode = '23514';
  end if;
  if para > de and new.situacao = 'Aprovado / Ativo' then
    if new.tipo_valor = 'Global' and (new.valor_global is null or new.valor_global <= 0) then
      raise exception 'Cadastre o valor do contrato antes de ativá-lo.' using errcode = '23514';
    end if;
    if new.tipo_valor = 'Por escopo' and new.valor_global is not null then
      raise exception 'Contrato por escopo não tem valor global.' using errcode = '23514';
    end if;
    if new.tipo_valor is null or (new.tipo_valor = 'Por escopo' and coalesce((select sum(round(quantidade * preco_unitario * 100))
        from public.empreiteiro_itens where contrato_id = new.id), 0) <= 0) then
      raise exception 'Cadastre o valor do contrato antes de ativá-lo.' using errcode = '23514';
    end if;
  end if;
  if para > de and new.situacao = 'Concluído' and not privado.medido_por_inteiro_emp(new.id) then
    raise exception 'Só dá para concluir com 100%% medido. Lance as medições que faltam.' using errcode = '23514';
  end if;
  if para < de and old.situacao = 'Aprovado / Ativo'
     and exists (select 1 from public.empreiteiro_boletins where contrato_id = new.id) then
    raise exception 'Este contrato já tem medição lançada e não pode voltar para aprovação.' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger empreiteiro_contratos_travar before insert or update or delete on public.empreiteiro_contratos
  for each row execute function privado.travar_contrato_emp();

-- Itens: mesma obra do contrato, e só antes de o contrato ser ativado.
create or replace function privado.travar_item_emp()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  c public.empreiteiro_contratos;
  v_contrato uuid;
begin
  if tg_op = 'DELETE' then v_contrato := old.contrato_id; else v_contrato := new.contrato_id; end if;
  select * into c from public.empreiteiro_contratos where id = v_contrato;
  if c.situacao not in ('Em Elaboração', 'Enviado p/ Aprovação') then
    raise exception 'O escopo só muda antes de o contrato ser aprovado.' using errcode = '23514';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if c.obra_id is distinct from new.obra_id then
    raise exception 'O item precisa ser da mesma obra do contrato.' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and (new.contrato_id, new.created_by) is distinct from (old.contrato_id, old.created_by) then
    raise exception 'O item não muda de contrato nem de autor.' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger empreiteiro_itens_travar before insert or update or delete on public.empreiteiro_itens
  for each row execute function privado.travar_item_emp();

-- Boletim: contrato ativo, da mesma obra; número seguinte; data até hoje; não passa de 100%.
create or replace function privado.conferir_boletim_emp()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  c public.empreiteiro_contratos;
begin
  -- Trava o contrato: dois boletins ao mesmo tempo não pegam o mesmo número nem furam o saldo.
  select * into c from public.empreiteiro_contratos where id = new.contrato_id for update;
  if c.obra_id is distinct from new.obra_id then
    raise exception 'O boletim precisa ser da mesma obra do contrato.' using errcode = '23514';
  end if;
  if c.situacao <> 'Aprovado / Ativo' then
    raise exception 'Só contrato “Aprovado / Ativo” recebe medição.' using errcode = '23514';
  end if;
  if new.data > privado.hoje() then
    raise exception 'A data da medição não pode ser no futuro.' using errcode = '23514';
  end if;
  new.numero := coalesce((select max(numero) from public.empreiteiro_boletins where contrato_id = new.contrato_id), 0) + 1;
  if c.tipo_valor = 'Global' then
    if coalesce(new.valor, 0) <= 0 then
      raise exception 'Digite o %% ou o valor medido (maior que zero).' using errcode = '23514';
    end if;
    if (select coalesce(sum(round(valor * 100)), 0) from public.empreiteiro_boletins where contrato_id = new.contrato_id)
       + round(new.valor * 100) > round(c.valor_global * 100) then
      raise exception 'Passa de 100%%: a medição é maior que o saldo do contrato.' using errcode = '23514';
    end if;
  elsif new.valor is not null then
    raise exception 'No contrato por escopo o valor sai das quantidades medidas.' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger empreiteiro_boletins_conferir before insert on public.empreiteiro_boletins
  for each row execute function privado.conferir_boletim_emp();

-- Por escopo: no fim da transação, o boletim tem de ter medido pelo menos um item.
create or replace function privado.boletim_com_linha_emp()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select tipo_valor from public.empreiteiro_contratos where id = new.contrato_id) = 'Por escopo'
     and not exists (select 1 from public.empreiteiro_boletim_linhas where boletim_id = new.id) then
    raise exception 'Meça pelo menos um item.' using errcode = '23514';
  end if;
  return null;
end $$;
create constraint trigger empreiteiro_boletins_com_linha after insert on public.empreiteiro_boletins
  deferrable initially deferred for each row execute function privado.boletim_com_linha_emp();

-- Linha: só no boletim que está nascendo, item do mesmo contrato, sem passar do contratado.
create or replace function privado.conferir_linha_emp()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  b public.empreiteiro_boletins;
  i public.empreiteiro_itens;
begin
  select * into b from public.empreiteiro_boletins where id = new.boletim_id;
  if b.created_at is distinct from now() then
    raise exception 'Boletim lançado não muda.' using errcode = '23514';
  end if;
  select * into i from public.empreiteiro_itens where id = new.item_id;
  if i.contrato_id is distinct from b.contrato_id or b.obra_id is distinct from new.obra_id then
    raise exception 'O item não é deste contrato.' using errcode = '23514';
  end if;
  if new.quantidade <= 0 then
    raise exception 'A quantidade medida precisa ser maior que zero.' using errcode = '23514';
  end if;
  if round((privado.medido_do_item_emp(i.id) + new.quantidade) * 10000) > round(i.quantidade * 10000) then
    raise exception '%: passa de 100%% do contratado.', i.descricao using errcode = '23514';
  end if;
  return new;
end $$;
create trigger empreiteiro_linhas_conferir before insert on public.empreiteiro_boletim_linhas
  for each row execute function privado.conferir_linha_emp();

-- Funções chamadas pelo app (cada uma numa transação; a RLS e as travas valem como sempre) ---------
-- Aprova o contrato com o valor: troca o escopo e muda a situação, junto.
-- p_itens: [{ "descricao", "unidade", "quantidade", "preco_unitario" }] (Por escopo).
create or replace function public.ativar_contrato_empreiteiro(p_contrato uuid, p_tipo text, p_valor_global numeric, p_itens jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  v_obra uuid;
begin
  select obra_id into v_obra from public.empreiteiro_contratos where id = p_contrato;
  if v_obra is null then
    raise exception 'Contrato não encontrado nesta obra.' using errcode = '42501';
  end if;
  delete from public.empreiteiro_itens where contrato_id = p_contrato;
  if p_tipo = 'Por escopo' then
    insert into public.empreiteiro_itens (obra_id, contrato_id, descricao, unidade, quantidade, preco_unitario, ordem)
    select v_obra, p_contrato, trim(x.descricao), x.unidade, x.quantidade, x.preco_unitario, x.n::int
    from jsonb_to_recordset(coalesce(p_itens, '[]')) with ordinality
      as x(descricao text, unidade text, quantidade numeric, preco_unitario numeric, n bigint);
  end if;
  update public.empreiteiro_contratos
    set tipo_valor = p_tipo, valor_global = case when p_tipo = 'Global' then p_valor_global end, situacao = 'Aprovado / Ativo'
    where id = p_contrato;
  if not found then
    raise exception 'Você não tem permissão para fazer isso nesta obra.' using errcode = '42501';
  end if;
end $$;

-- Lança um boletim: o boletim e as linhas, junto. Devolve o número do boletim.
-- p_linhas: [{ "item_id", "quantidade" }] (Por escopo); p_valor: só no Global.
create or replace function public.lancar_boletim_empreiteiro(p_contrato uuid, p_data date, p_valor numeric, p_linhas jsonb)
returns integer language plpgsql security invoker set search_path = '' as $$
declare
  v_obra uuid;
  v_boletim public.empreiteiro_boletins;
begin
  select obra_id into v_obra from public.empreiteiro_contratos where id = p_contrato;
  if v_obra is null then
    raise exception 'Contrato não encontrado nesta obra.' using errcode = '42501';
  end if;
  insert into public.empreiteiro_boletins (obra_id, contrato_id, data, valor)
    values (v_obra, p_contrato, p_data, p_valor) returning * into v_boletim;
  insert into public.empreiteiro_boletim_linhas (obra_id, boletim_id, item_id, quantidade)
  select v_obra, v_boletim.id, x.item_id, x.quantidade
  from jsonb_to_recordset(coalesce(p_linhas, '[]')) as x(item_id uuid, quantidade numeric)
  where x.quantidade > 0;
  return v_boletim.numero;
end $$;

revoke all on function public.ativar_contrato_empreiteiro(uuid, text, numeric, jsonb),
  public.lancar_boletim_empreiteiro(uuid, date, numeric, jsonb) from public, anon;
grant execute on function public.ativar_contrato_empreiteiro(uuid, text, numeric, jsonb),
  public.lancar_boletim_empreiteiro(uuid, date, numeric, jsonb) to authenticated;
