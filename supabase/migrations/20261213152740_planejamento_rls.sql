-- Planejamento (EAP, curto e médio prazo, calendário), serviços e medição (Fase 4).
-- Regras do quadro "Quem pode o quê":
--   planejamento: ver, criar, editar, arquivar e marcar feito: Admin mestre, Gerente e Usuário
--     com o módulo Planejamento (ligado por padrão); apagar: só a gestão. Cliente: nada.
--   atividades da semana: também quem tem o Diário, porque o Diário de hoje marca feito/não feito.
--   serviços: ver as quantidades (sem preço) quem vê o planejamento, o diário ou o módulo Obras;
--     criar, editar e apagar: a gestão; o Usuário com o módulo Obras só aumenta o % realizado.
--   preços dos serviços e medição: módulo Obras (dinheiro; desligado para o Usuário por padrão);
--     criar, editar, enviar e aprovar só a gestão; medição Aprovada ninguém mexe nem apaga.
-- Nada muda de obra, e o que aponta para outra linha (mãe da EAP, atividade da restrição,
-- serviço da atividade, preço do serviço) tem de ser da mesma obra.

create or replace function privado.vejo_planejamento(p_obra uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.vejo_obra(p_obra) and privado.tenho_modulo('planejamento', true), false)
$$;
create or replace function privado.vejo_semana(p_obra uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.vejo_obra(p_obra)
    and (privado.tenho_modulo('planejamento', true) or privado.tenho_modulo('diario', true)), false)
$$;
create or replace function privado.vejo_medicao(p_obra uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.vejo_obra(p_obra) and privado.tenho_modulo('obras', false), false)
$$;
create or replace function privado.vejo_servicos(p_obra uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.vejo_semana(p_obra) or privado.vejo_medicao(p_obra), false)
$$;
revoke all on function privado.vejo_planejamento(uuid), privado.vejo_semana(uuid),
  privado.vejo_medicao(uuid), privado.vejo_servicos(uuid) from public;
grant execute on function privado.vejo_planejamento(uuid), privado.vejo_semana(uuid),
  privado.vejo_medicao(uuid), privado.vejo_servicos(uuid) to authenticated;

-- EAP ------------------------------------------------------------------------------
create policy "eap: ver" on public.eap_atividades for select to authenticated
  using ((select privado.vejo_planejamento(obra_id)));
create policy "eap: criar" on public.eap_atividades for insert to authenticated
  with check ((select privado.vejo_planejamento(obra_id)) and created_by = (select auth.uid()));
create policy "eap: editar" on public.eap_atividades for update to authenticated
  using ((select privado.vejo_planejamento(obra_id))) with check ((select privado.vejo_planejamento(obra_id)));
create policy "eap: apagar" on public.eap_atividades for delete to authenticated
  using ((select privado.vejo_planejamento(obra_id)) and (select privado.sou_gestao()));

-- Atividades da semana (curto prazo) -----------------------------------------------
create policy "atividades: ver" on public.atividades for select to authenticated
  using ((select privado.vejo_semana(obra_id)));
create policy "atividades: criar" on public.atividades for insert to authenticated
  with check ((select privado.vejo_planejamento(obra_id)) and created_by = (select auth.uid()));
create policy "atividades: marcar" on public.atividades for update to authenticated
  using ((select privado.vejo_semana(obra_id))) with check ((select privado.vejo_semana(obra_id)));
create policy "atividades: apagar" on public.atividades for delete to authenticated
  using ((select privado.vejo_planejamento(obra_id)) and (select privado.sou_gestao()));

-- Restrições (médio prazo) -----------------------------------------------------------
create policy "restricoes: ver" on public.restricoes for select to authenticated
  using ((select privado.vejo_planejamento(obra_id)));
create policy "restricoes: criar" on public.restricoes for insert to authenticated
  with check ((select privado.vejo_planejamento(obra_id)) and created_by = (select auth.uid()));
create policy "restricoes: editar" on public.restricoes for update to authenticated
  using ((select privado.vejo_planejamento(obra_id))) with check ((select privado.vejo_planejamento(obra_id)));
create policy "restricoes: apagar" on public.restricoes for delete to authenticated
  using ((select privado.vejo_planejamento(obra_id)) and (select privado.sou_gestao()));

-- Calendário da obra ----------------------------------------------------------------------
create policy "calendario: ver" on public.obras_calendario for select to authenticated
  using ((select privado.vejo_semana(obra_id)));
create policy "calendario: criar" on public.obras_calendario for insert to authenticated
  with check ((select privado.vejo_planejamento(obra_id)) and created_by = (select auth.uid()));
create policy "calendario: editar" on public.obras_calendario for update to authenticated
  using ((select privado.vejo_planejamento(obra_id))) with check ((select privado.vejo_planejamento(obra_id)));

-- Serviços (quantidades, sem preço) ---------------------------------------------------------
create policy "servicos: ver" on public.servicos for select to authenticated
  using ((select privado.vejo_servicos(obra_id)));
create policy "servicos: criar" on public.servicos for insert to authenticated
  with check ((select privado.vejo_obra(obra_id)) and (select privado.sou_gestao()) and created_by = (select auth.uid()));
create policy "servicos: editar" on public.servicos for update to authenticated
  using ((select privado.vejo_medicao(obra_id)) and (select privado.meu_papel()) in ('admin_master', 'gerente', 'usuario'))
  with check ((select privado.vejo_medicao(obra_id)));
create policy "servicos: apagar" on public.servicos for delete to authenticated
  using ((select privado.vejo_obra(obra_id)) and (select privado.sou_gestao()));

-- Preços dos serviços e medição (dinheiro) ----------------------------------------------------
create policy "precos: ver" on public.servicos_precos for select to authenticated
  using ((select privado.vejo_medicao(obra_id)));
create policy "precos: criar" on public.servicos_precos for insert to authenticated
  with check ((select privado.vejo_obra(obra_id)) and (select privado.sou_gestao()) and created_by = (select auth.uid()));
create policy "precos: editar" on public.servicos_precos for update to authenticated
  using ((select privado.vejo_obra(obra_id)) and (select privado.sou_gestao()))
  with check ((select privado.vejo_obra(obra_id)) and (select privado.sou_gestao()));
create policy "precos: apagar" on public.servicos_precos for delete to authenticated
  using ((select privado.vejo_obra(obra_id)) and (select privado.sou_gestao()));

create policy "medicoes: ver" on public.medicoes for select to authenticated
  using ((select privado.vejo_medicao(obra_id)));
create policy "medicoes: criar" on public.medicoes for insert to authenticated
  with check ((select privado.vejo_obra(obra_id)) and (select privado.sou_gestao())
    and situacao = 'Rascunho' and created_by = (select auth.uid()));
create policy "medicoes: editar" on public.medicoes for update to authenticated
  using ((select privado.vejo_obra(obra_id)) and (select privado.sou_gestao()))
  with check ((select privado.vejo_obra(obra_id)) and (select privado.sou_gestao()));
create policy "medicoes: apagar" on public.medicoes for delete to authenticated
  using ((select privado.vejo_obra(obra_id)) and (select privado.sou_gestao()) and situacao = 'Rascunho');

-- Travas (gatilhos) ---------------------------------------------------------------------------
-- Nada muda de obra; o que aponta para outra linha aponta para a mesma obra.
create or replace function privado.travar_planejamento()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  outra uuid;
begin
  if tg_op = 'UPDATE' and new.obra_id is distinct from old.obra_id then
    raise exception 'O registro não muda de obra.' using errcode = '42501';
  end if;
  if tg_table_name = 'eap_atividades' then
    if new.pai_id is not null then
      select obra_id into outra from public.eap_atividades where id = new.pai_id;
      if outra is distinct from new.obra_id then
        raise exception 'A atividade escolhida para ficar dentro não está nesta obra.' using errcode = '23514';
      end if;
    end if;
    if new.servico_id is not null then
      select obra_id into outra from public.servicos where id = new.servico_id;
      if outra is distinct from new.obra_id then
        raise exception 'O serviço escolhido não está nesta obra.' using errcode = '23514';
      end if;
    end if;
  elsif tg_table_name = 'atividades' then
    if new.servico_id is not null then
      select obra_id into outra from public.servicos where id = new.servico_id;
      if outra is distinct from new.obra_id then
        raise exception 'O serviço escolhido não está nesta obra.' using errcode = '23514';
      end if;
    end if;
  elsif tg_table_name = 'restricoes' then
    if new.atividade_id is not null then
      select obra_id into outra from public.eap_atividades where id = new.atividade_id;
      if outra is distinct from new.obra_id then
        raise exception 'A atividade escolhida não está nesta obra.' using errcode = '23514';
      end if;
    end if;
  elsif tg_table_name = 'servicos_precos' then
    select obra_id into outra from public.servicos where id = new.servico_id;
    if outra is distinct from new.obra_id then
      raise exception 'O serviço escolhido não está nesta obra.' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
create trigger eap_atividades_travar before insert or update on public.eap_atividades
  for each row execute function privado.travar_planejamento();
create trigger atividades_travar before insert or update on public.atividades
  for each row execute function privado.travar_planejamento();
create trigger restricoes_travar before insert or update on public.restricoes
  for each row execute function privado.travar_planejamento();
create trigger servicos_precos_travar before insert or update on public.servicos_precos
  for each row execute function privado.travar_planejamento();
create trigger obras_calendario_travar before update on public.obras_calendario
  for each row execute function privado.travar_planejamento();
create trigger medicoes_travar_obra before update on public.medicoes
  for each row execute function privado.travar_planejamento();

-- Serviço: fora da gestão, só o % realizado muda, e só para mais.
create or replace function privado.travar_servico()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.obra_id is distinct from old.obra_id then
    raise exception 'O registro não muda de obra.' using errcode = '42501';
  end if;
  if privado.sou_gestao() then
    return new;
  end if;
  if (new.item, new.descricao, new.unidade, new.quantidade, new.inicio_previsto, new.fim_previsto, new.created_by)
     is distinct from (old.item, old.descricao, old.unidade, old.quantidade, old.inicio_previsto, old.fim_previsto, old.created_by) then
    raise exception 'Só o Admin mestre e o Gerente mudam o serviço; você atualiza o %% realizado.' using errcode = '42501';
  end if;
  if new.percentual_realizado < old.percentual_realizado then
    raise exception 'O %% realizado só aumenta. Peça ao Gerente para corrigir.' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger servicos_travar before update on public.servicos
  for each row execute function privado.travar_servico();

-- Medição Aprovada ninguém mexe (nem reabre).
create or replace function privado.travar_medicao()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.situacao = 'Aprovada' then
    raise exception 'Medição aprovada não muda mais.' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger medicoes_travar before update on public.medicoes
  for each row execute function privado.travar_medicao();
