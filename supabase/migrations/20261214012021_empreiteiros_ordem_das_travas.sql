-- Revisão de código: a trava de coluna vizinha roda antes das travas de campo, para quem tenta
-- pular coluna ler o motivo certo (e não "o valor só se cadastra ao aprová-lo").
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
  de := array_position(ordem, old.situacao);
  para := array_position(ordem, new.situacao);
  if para <> de and abs(para - de) <> 1 then
    raise exception 'O contrato está em "%" e não pode ir para "%".', old.situacao, new.situacao using errcode = '23514';
  end if;
  if (new.fornecedor_id, new.descricao) is distinct from (old.fornecedor_id, old.descricao)
     and not (old.situacao = 'Em Elaboração' and new.situacao = 'Em Elaboração') then
    raise exception 'Empreiteiro e descrição só mudam com o contrato em Elaboração.' using errcode = '23514';
  end if;
  if (new.tipo_valor, new.valor_global) is distinct from (old.tipo_valor, old.valor_global)
     and not (old.situacao = 'Enviado p/ Aprovação' and new.situacao = 'Aprovado / Ativo') then
    raise exception 'O valor do contrato só se cadastra ao aprová-lo.' using errcode = '23514';
  end if;
  if para = de then
    return new;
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
