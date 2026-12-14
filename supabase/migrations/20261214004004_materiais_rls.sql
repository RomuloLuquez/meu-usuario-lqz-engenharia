-- Materiais: catálogo, pedidos (kanban), histórico, estoque (Fase 4).
-- Regras do quadro "Quem pode o quê":
--   ver, criar pedido, mover de coluna, conferir recebimento, catálogo (ver, criar, editar), baixa
--   manual e saldo mínimo: Admin mestre, Gerente e Usuário com o módulo Materiais (ligado por padrão).
--   apagar pedido e apagar material do catálogo (só sem uso): só a gestão. Cliente: nada.
--   entrada e saída automáticas: ninguém lança à mão (o banco lança ao mover o pedido).
--   editar ou apagar movimento: ninguém.
-- Mover o pedido grava tudo junto, numa transação só (gatilho): a situação, o histórico e o
-- movimento de estoque. O saldo nunca fica negativo (insumo travado ao lançar uma saída).

create or replace function privado.tenho_materiais()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.meu_papel() in ('admin_master', 'gerente', 'usuario')
    and privado.tenho_modulo('materiais', true), false)
$$;
create or replace function privado.vejo_materiais(p_obra uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.vejo_obra(p_obra) and privado.tenho_materiais(), false)
$$;
revoke all on function privado.tenho_materiais(), privado.vejo_materiais(uuid) from public;
grant execute on function privado.tenho_materiais(), privado.vejo_materiais(uuid) to authenticated;

-- Catálogo (compartilhado entre as obras) ---------------------------------------------
create policy "materiais: ver" on public.materiais for select to authenticated
  using ((select privado.tenho_materiais()));
create policy "materiais: criar" on public.materiais for insert to authenticated
  with check ((select privado.tenho_materiais()) and created_by = (select auth.uid()));
create policy "materiais: editar" on public.materiais for update to authenticated
  using ((select privado.tenho_materiais())) with check ((select privado.tenho_materiais()));
create policy "materiais: apagar" on public.materiais for delete to authenticated
  using ((select privado.tenho_materiais()) and (select privado.sou_gestao()));

-- Pedidos -------------------------------------------------------------------------------------
create policy "pedidos: ver" on public.pedidos for select to authenticated
  using ((select privado.vejo_materiais(obra_id)));
create policy "pedidos: criar" on public.pedidos for insert to authenticated
  with check ((select privado.vejo_materiais(obra_id)) and created_by = (select auth.uid()) and situacao = 'Solicitar');
create policy "pedidos: mover" on public.pedidos for update to authenticated
  using ((select privado.vejo_materiais(obra_id))) with check ((select privado.vejo_materiais(obra_id)));
create policy "pedidos: apagar" on public.pedidos for delete to authenticated
  using ((select privado.vejo_materiais(obra_id)) and (select privado.sou_gestao()));

-- Histórico: só o gatilho escreve.
revoke insert, update, delete on public.pedido_historico from authenticated;
create policy "historico: ver" on public.pedido_historico for select to authenticated
  using ((select privado.vejo_materiais(obra_id)));

-- Estoque ---------------------------------------------------------------------------------------
create policy "insumos: ver" on public.insumos for select to authenticated
  using ((select privado.vejo_materiais(obra_id)));
create policy "insumos: criar" on public.insumos for insert to authenticated
  with check ((select privado.vejo_materiais(obra_id)) and created_by = (select auth.uid()));
create policy "insumos: saldo minimo" on public.insumos for update to authenticated
  using ((select privado.vejo_materiais(obra_id))) with check ((select privado.vejo_materiais(obra_id)));

-- Movimento: à mão, só a baixa manual (saída sem pedido). Ninguém edita nem apaga.
revoke update, delete on public.movimentos from authenticated;
create policy "movimentos: ver" on public.movimentos for select to authenticated
  using ((select privado.vejo_materiais(obra_id)));
create policy "movimentos: baixa manual" on public.movimentos for insert to authenticated
  with check ((select privado.vejo_materiais(obra_id)) and created_by = (select auth.uid())
    and tipo = 'Saída' and origem = 'Manual' and pedido_id is null);

-- Travas e lançamentos automáticos (gatilhos) ---------------------------------------------------
create or replace function privado.proxima_situacao_pedido(p_situacao text)
returns text language sql immutable set search_path = '' as $$
  select case p_situacao
    when 'Solicitar' then 'Em cotação' when 'Em cotação' then 'Comprado'
    when 'Comprado' then 'No almoxarifado' when 'No almoxarifado' then 'Entregue na frente' end
$$;

-- Saldo do insumo em milésimos (o mesmo arredondamento de src/lib/estoque.js).
create or replace function privado.saldo_do_insumo(p_insumo uuid)
returns numeric language sql stable security definer set search_path = '' as $$
  select coalesce(sum(case when tipo = 'Entrada' then 1 else -1 end * round(quantidade * 1000)), 0) / 1000
  from public.movimentos where insumo_id = p_insumo
$$;

-- O insumo do material na obra; cria (mínimo 0) se ainda não existe.
create or replace function privado.insumo_do_material(p_obra uuid, p_material uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  achado uuid;
begin
  insert into public.insumos (obra_id, material_id, saldo_minimo, created_by)
    values (p_obra, p_material, 0, auth.uid()) on conflict (obra_id, material_id) do nothing;
  select id into achado from public.insumos where obra_id = p_obra and material_id = p_material for update;
  return achado;
end $$;

create or replace function privado.travar_pedido()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.situacao <> 'Solicitar' then
      raise exception 'Pedido novo começa em "Solicitar".' using errcode = '23514';
    end if;
    return new;
  end if;
  if (new.obra_id, new.material_id) is distinct from (old.obra_id, old.material_id) then
    raise exception 'O pedido não muda de obra nem de material.' using errcode = '42501';
  end if;
  if new.situacao is distinct from old.situacao then
    if new.situacao is distinct from privado.proxima_situacao_pedido(old.situacao) then
      raise exception 'O pedido está em "%" e não pode ir para "%".', old.situacao, new.situacao using errcode = '23514';
    end if;
    if new.situacao = 'Comprado' and (new.fornecedor_id is null or new.previsao_entrega is null) then
      raise exception 'Escolha o fornecedor e diga a previsão de entrega.' using errcode = '23514';
    end if;
    if new.situacao = 'No almoxarifado' and (coalesce(new.qtd_recebida, 0) <= 0 or new.qtd_bate_nf is null or new.estado_ok is null) then
      raise exception 'Confira o recebimento: quantidade, nota e estado.' using errcode = '23514';
    end if;
    if new.situacao = 'Entregue na frente' and coalesce(trim(new.frente), '') = '' then
      raise exception 'Confirme a frente de aplicação.' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
create trigger pedidos_travar before insert or update on public.pedidos
  for each row execute function privado.travar_pedido();

-- Depois de criar ou mover: histórico e, se for o caso, o movimento de estoque.
create or replace function privado.lancar_pedido()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  insumo uuid;
  sai numeric;
begin
  if tg_op = 'UPDATE' and new.situacao is not distinct from old.situacao then
    return null;
  end if;
  insert into public.pedido_historico (obra_id, pedido_id, situacao, data, created_by)
    values (new.obra_id, new.id, new.situacao, privado.hoje(), auth.uid());
  if new.situacao = 'No almoxarifado' then
    insumo := privado.insumo_do_material(new.obra_id, new.material_id);
    insert into public.movimentos (obra_id, insumo_id, tipo, quantidade, data, frente, origem, pedido_id, observacao, created_by)
      values (new.obra_id, insumo, 'Entrada', new.qtd_recebida, privado.hoje(), new.frente, 'Pedido', new.id,
              new.observacao_recebimento, auth.uid());
  elsif new.situacao = 'Entregue na frente' then
    insumo := privado.insumo_do_material(new.obra_id, new.material_id);
    -- Sai o que sobrou do lote, nunca mais que o saldo (src/lib/estoque.js, saidaNaEntrega).
    sai := greatest(0, least(round(coalesce(new.qtd_recebida, new.quantidade) * 1000),
                             round(privado.saldo_do_insumo(insumo) * 1000))) / 1000;
    if sai > 0 then
      insert into public.movimentos (obra_id, insumo_id, tipo, quantidade, data, frente, origem, pedido_id, created_by)
        values (new.obra_id, insumo, 'Saída', sai, privado.hoje(), new.frente, 'Pedido', new.id, auth.uid());
    end if;
  end if;
  return null;
end $$;
create trigger pedidos_lancar after insert or update on public.pedidos
  for each row execute function privado.lancar_pedido();

-- Movimento: mesma obra do insumo (e do pedido); saída nunca deixa o saldo negativo.
create or replace function privado.conferir_movimento()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  dono uuid;
begin
  select obra_id into dono from public.insumos where id = new.insumo_id for update;
  if dono is distinct from new.obra_id then
    raise exception 'O insumo não está nesta obra.' using errcode = '23514';
  end if;
  if new.pedido_id is not null and not exists (select 1 from public.pedidos where id = new.pedido_id and obra_id = new.obra_id) then
    raise exception 'O pedido não está nesta obra.' using errcode = '23514';
  end if;
  if new.tipo = 'Saída' and round(new.quantidade * 1000) > round(privado.saldo_do_insumo(new.insumo_id) * 1000) then
    raise exception 'A baixa passa do saldo do almoxarifado.' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger movimentos_conferir before insert on public.movimentos
  for each row execute function privado.conferir_movimento();

-- Insumo: não muda de obra nem de material (o saldo é dos movimentos dele).
create or replace function privado.travar_insumo()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (new.obra_id, new.material_id) is distinct from (old.obra_id, old.material_id) then
    raise exception 'O insumo não muda de obra nem de material.' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger insumos_travar before update on public.insumos
  for each row execute function privado.travar_insumo();
