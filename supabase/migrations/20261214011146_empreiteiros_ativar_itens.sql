-- Conserto de ativar_contrato_empreiteiro: "with ordinality" não aceita a lista de colunas do
-- jsonb_to_recordset; os itens passam a ser lidos com jsonb_array_elements, na ordem em que vieram.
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
    select v_obra, p_contrato, trim(e.item ->> 'descricao'), e.item ->> 'unidade',
           (e.item ->> 'quantidade')::numeric, (e.item ->> 'preco_unitario')::numeric, e.n::int
    from jsonb_array_elements(coalesce(p_itens, '[]')) with ordinality as e(item, n);
  end if;
  update public.empreiteiro_contratos
    set tipo_valor = p_tipo, valor_global = case when p_tipo = 'Global' then p_valor_global end, situacao = 'Aprovado / Ativo'
    where id = p_contrato;
  if not found then
    raise exception 'Você não tem permissão para fazer isso nesta obra.' using errcode = '42501';
  end if;
end $$;
