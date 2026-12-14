-- Materiais: travas da revisão de código (Fase 4).
-- 1. Pedido só muda ao passar de coluna (e só com os campos daquela coluna). Fora disso, só a
--    gestão; ninguém troca o autor. Assim a ficha do pedido e o estoque contam a mesma história.
-- 2. Saldo lido depois da trava do insumo (sem STABLE, cada chamada vê o que já foi gravado).
-- 3. Movimento com data depois de hoje: recusado.
-- 4. Funções internas de privado fechadas para public.

create or replace function privado.saldo_do_insumo(p_insumo uuid)
returns numeric language sql volatile security definer set search_path = '' as $$
  select coalesce(sum(case when tipo = 'Entrada' then 1 else -1 end * round(quantidade * 1000)), 0) / 1000
  from public.movimentos where insumo_id = p_insumo
$$;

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
  if new.created_by is distinct from old.created_by then
    raise exception 'O autor do pedido não muda.' using errcode = '42501';
  end if;
  if new.situacao is not distinct from old.situacao then
    if not privado.sou_gestao() and (to_jsonb(new) - 'updated_at') is distinct from (to_jsonb(old) - 'updated_at') then
      raise exception 'O pedido só muda ao passar para a próxima coluna.' using errcode = '42501';
    end if;
    return new;
  end if;
  if new.situacao is distinct from privado.proxima_situacao_pedido(old.situacao) then
    raise exception 'O pedido está em "%" e não pode ir para "%".', old.situacao, new.situacao using errcode = '23514';
  end if;
  -- Cada coluna só preenche o que é dela; o resto do pedido fica como estava.
  if (new.quantidade, new.prioridade) is distinct from (old.quantidade, old.prioridade)
     or (new.situacao <> 'Comprado' and (new.fornecedor_id, new.previsao_entrega) is distinct from (old.fornecedor_id, old.previsao_entrega))
     or (new.situacao <> 'No almoxarifado' and (new.qtd_recebida, new.qtd_bate_nf, new.estado_ok, new.avarias, new.observacao_recebimento)
         is distinct from (old.qtd_recebida, old.qtd_bate_nf, old.estado_ok, old.avarias, old.observacao_recebimento))
     or (new.situacao <> 'Entregue na frente' and new.frente is distinct from old.frente) then
    raise exception 'Ao mover o pedido, só mudam os dados da coluna nova.' using errcode = '42501';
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
  return new;
end $$;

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
  if new.data > privado.hoje() then
    raise exception 'A data da baixa não pode ser depois de hoje.' using errcode = '23514';
  end if;
  if new.tipo = 'Saída' and round(new.quantidade * 1000) > round(privado.saldo_do_insumo(new.insumo_id) * 1000) then
    raise exception 'A baixa passa do saldo do almoxarifado.' using errcode = '23514';
  end if;
  return new;
end $$;

revoke all on function privado.saldo_do_insumo(uuid), privado.insumo_do_material(uuid, uuid),
  privado.proxima_situacao_pedido(text) from public;
