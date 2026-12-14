-- Teste de Planejamento, serviços e medição (Fase 4). Transação DESFEITA: nada fica gravado.
-- Rodar pelo MCP (execute_sql), sem o rollback do fim, e depois conferir que nada ficou.
-- Contas: gerente (2); usuário da APTO302 padrão (3: Planejamento e Diário ligados, Obras desligado);
-- usuário da APTO302 só com Diário (4); usuário da EMLR com Obras ligado (5); cliente da APTO302 (6).
-- Ids do seed: md5('lqz:<id do exemplo>')::uuid.
begin;
create temp table resultado (teste text, deu text) on commit drop;
grant all on resultado to authenticated;
insert into auth.users (id, email, aud, role, instance_id)
  select ('00000000-0000-4000-c000-00000000000' || n)::uuid, 'plan' || n || '@teste.exemplo', 'authenticated', 'authenticated',
         '00000000-0000-0000-0000-000000000000' from generate_series(2, 6) n;
update public.profiles set role = 'gerente', status = 'ativo' where id = '00000000-0000-4000-c000-000000000002';
update public.profiles set status = 'ativo' where id = '00000000-0000-4000-c000-000000000003';
update public.profiles set status = 'ativo', module_permissions = '{"planejamento": false}' where id = '00000000-0000-4000-c000-000000000004';
update public.profiles set status = 'ativo', module_permissions = '{"obras": true}' where id = '00000000-0000-4000-c000-000000000005';
update public.profiles set role = 'cliente', status = 'ativo' where id = '00000000-0000-4000-c000-000000000006';
insert into public.membros (obra_id, profile_id) values
  (md5('lqz:o-apto302')::uuid, '00000000-0000-4000-c000-000000000003'),
  (md5('lqz:o-apto302')::uuid, '00000000-0000-4000-c000-000000000004'),
  (md5('lqz:o-emlr')::uuid, '00000000-0000-4000-c000-000000000005'),
  (md5('lqz:o-apto302')::uuid, '00000000-0000-4000-c000-000000000006');

set local role authenticated;

-- Usuário padrão da APTO302
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000003","role":"authenticated"}', true);
insert into resultado select 'usuário: EAP que vê', coalesce(string_agg(distinct o.codigo, ', '), '—') || ' (' || count(*) || ')'
  from public.eap_atividades e join public.obras o on o.id = e.obra_id;
insert into resultado select 'usuário: restrições que vê', coalesce(string_agg(distinct o.codigo, ', '), '—') || ' (' || count(*) || ')'
  from public.restricoes r join public.obras o on o.id = r.obra_id;
insert into resultado select 'usuário: medições/preços/serviços que vê',
  (select count(*) from public.medicoes) || '/' || (select count(*) from public.servicos_precos) || '/' || (select count(*) from public.servicos);
do $$ begin
  insert into public.eap_atividades (obra_id, titulo, inicio, fim) values (md5('lqz:o-apto302')::uuid, 'Teste', '2026-12-14', '2026-12-15');
  insert into resultado values ('usuário cria atividade da EAP na APTO302', 'PASSOU');
exception when others then insert into resultado values ('usuário cria atividade da EAP na APTO302', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.eap_atividades (obra_id, titulo, inicio, fim) values (md5('lqz:o-emlr')::uuid, 'Teste', '2026-12-14', '2026-12-15');
  insert into resultado values ('usuário cria atividade da EAP na EMLR', 'PASSOU');
exception when others then insert into resultado values ('usuário cria atividade da EAP na EMLR', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.eap_atividades (obra_id, pai_id, titulo, inicio, fim) values (md5('lqz:o-apto302')::uuid, md5('lqz:p6')::uuid, 'Teste', '2026-12-14', '2026-12-15');
  insert into resultado values ('usuário pendura na APTO302 dentro de atividade da EMLR', 'PASSOU');
exception when others then insert into resultado values ('usuário pendura na APTO302 dentro de atividade da EMLR', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.restricoes (obra_id, atividade_id, descricao, tipo) values (md5('lqz:o-apto302')::uuid, md5('lqz:p6')::uuid, 'Teste', 'Material');
  insert into resultado values ('usuário prende restrição a atividade da EMLR', 'PASSOU');
exception when others then insert into resultado values ('usuário prende restrição a atividade da EMLR', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.eap_atividades set obra_id = md5('lqz:o-emlr')::uuid where id = md5('lqz:p2')::uuid;
  insert into resultado values ('usuário leva atividade da EAP para a EMLR', 'PASSOU');
exception when others then insert into resultado values ('usuário leva atividade da EAP para a EMLR', 'RECUSADO: ' || sqlerrm); end $$;
with u as (update public.eap_atividades set arquivada = true where id = md5('lqz:p2')::uuid returning 1)
insert into resultado select 'usuário arquiva atividade da APTO302', count(*)::text || ' linha' from u;
with u as (update public.eap_atividades set arquivada = true where id = md5('lqz:p6')::uuid returning 1)
insert into resultado select 'usuário arquiva atividade da EMLR', count(*)::text || ' linha' from u;
with u as (update public.atividades set situacao = 'Concluída' where id = (select id from public.atividades where obra_id = md5('lqz:o-apto302')::uuid order by id limit 1) returning 1)
insert into resultado select 'usuário marca atividade da semana', count(*)::text || ' linha' from u;
with u as (delete from public.restricoes where id = md5('lqz:r1')::uuid returning 1)
insert into resultado select 'usuário exclui restrição', count(*)::text || ' linha' from u;
do $$ begin
  insert into public.obras_calendario (obra_id, dias, feriados) values (md5('lqz:o-apto302')::uuid, '[1,2,3,4,5,6]', '[]')
    on conflict (obra_id) do update set dias = excluded.dias;
  insert into public.obras_calendario (obra_id, dias, feriados) values (md5('lqz:o-apto302')::uuid, '[1,2,3,4,5]', '[]')
    on conflict (obra_id) do update set dias = excluded.dias;
  insert into resultado select 'usuário salva o calendário duas vezes', count(*)::text || ' calendário' from public.obras_calendario where obra_id = md5('lqz:o-apto302')::uuid;
exception when others then insert into resultado values ('usuário salva o calendário duas vezes', 'RECUSADO: ' || sqlerrm); end $$;

-- Usuário só com o Diário
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000004","role":"authenticated"}', true);
insert into resultado select 'só Diário: EAP/atividades da semana que vê',
  (select count(*) from public.eap_atividades) || '/' || (select count(*) from public.atividades);
with u as (update public.atividades set situacao = 'Em andamento' where id = (select id from public.atividades where obra_id = md5('lqz:o-apto302')::uuid order by id limit 1) returning 1)
insert into resultado select 'só Diário: marca atividade da semana', count(*)::text || ' linha' from u;
do $$ begin
  insert into public.eap_atividades (obra_id, titulo, inicio, fim) values (md5('lqz:o-apto302')::uuid, 'Teste', '2026-12-14', '2026-12-15');
  insert into resultado values ('só Diário: cria atividade da EAP', 'PASSOU');
exception when others then insert into resultado values ('só Diário: cria atividade da EAP', 'RECUSADO: ' || sqlerrm); end $$;

-- Usuário da EMLR com o módulo Obras
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000005","role":"authenticated"}', true);
insert into resultado select 'usuário com Obras: medições/preços que vê',
  (select count(*) from public.medicoes) || '/' || (select count(*) from public.servicos_precos);
with u as (update public.servicos set percentual_realizado = percentual_realizado + 1 where id = (select id from public.servicos where percentual_realizado < 99 order by id limit 1) returning 1)
insert into resultado select 'usuário aumenta o % de serviço', count(*)::text || ' linha' from u;
do $$ begin
  update public.servicos set percentual_realizado = 0 where id = (select id from public.servicos where percentual_realizado > 0 order by id limit 1);
  insert into resultado values ('usuário baixa o % de serviço', 'PASSOU');
exception when others then insert into resultado values ('usuário baixa o % de serviço', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.servicos set quantidade = 1 where id = md5('lqz:s1')::uuid;
  insert into resultado values ('usuário muda a quantidade do serviço', 'PASSOU');
exception when others then insert into resultado values ('usuário muda a quantidade do serviço', 'RECUSADO: ' || sqlerrm); end $$;
with u as (update public.medicoes set situacao = 'Enviada' where id = md5('lqz:md4')::uuid returning 1)
insert into resultado select 'usuário envia medição', count(*)::text || ' linha' from u;

-- Cliente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000006","role":"authenticated"}', true);
insert into resultado select 'cliente vê EAP/atividades/serviços/medições/restrições',
  (select count(*) from public.eap_atividades) || '/' || (select count(*) from public.atividades) || '/' ||
  (select count(*) from public.servicos) || '/' || (select count(*) from public.medicoes) || '/' || (select count(*) from public.restricoes);

-- Gerente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000002","role":"authenticated"}', true);
insert into resultado select 'gerente vê medições', count(*)::text from public.medicoes;
do $$ begin
  update public.medicoes set situacao = 'Rascunho' where id = md5('lqz:md1')::uuid;
  insert into resultado values ('gerente reabre medição aprovada', 'PASSOU');
exception when others then insert into resultado values ('gerente reabre medição aprovada', 'RECUSADO: ' || sqlerrm); end $$;
with u as (delete from public.medicoes where id = md5('lqz:md1')::uuid returning 1)
insert into resultado select 'gerente apaga medição aprovada', count(*)::text || ' linha' from u;
with u as (update public.medicoes set situacao = 'Enviada' where id = md5('lqz:md4')::uuid returning 1)
insert into resultado select 'gerente envia medição em rascunho', count(*)::text || ' linha' from u;
with u as (delete from public.restricoes where id = md5('lqz:r5')::uuid returning 1)
insert into resultado select 'gerente exclui restrição', count(*)::text || ' linha' from u;

-- Medição enviada só muda de situação (migration medicao_so_rascunho)
do $$ begin
  update public.medicoes set mes_referencia = '2020-01-01' where id = md5('lqz:md3')::uuid;
  insert into resultado values ('gerente muda o mês de medição enviada', 'PASSOU');
exception when others then insert into resultado values ('gerente muda o mês de medição enviada', 'RECUSADO: ' || sqlerrm); end $$;
with u as (update public.medicoes set situacao = 'Aprovada' where id = md5('lqz:md3')::uuid returning 1)
insert into resultado select 'gerente aprova medição enviada', count(*)::text || ' linha' from u;

select * from resultado;
rollback;
