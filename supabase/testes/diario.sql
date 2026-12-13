-- Teste do Diário (Fase 4 · Diário). Roda numa transação DESFEITA: nada fica gravado.
-- Rodar pelo MCP (execute_sql) depois de mexer em diarios, fotos ou nas funções privado.*.
-- Contas: admin (1), gerente (2), usuário da APTO302 (3), outro usuário da APTO302 (4),
-- usuário da APTO302 com o Diário desligado (5), cliente da APTO302 (6).
begin;
create temp table resultado (teste text, deu text) on commit drop;
grant all on resultado to authenticated;
insert into auth.users (id, email, aud, role, instance_id)
  select ('00000000-0000-4000-c000-00000000000' || n)::uuid, 'diario' || n || '@teste.exemplo', 'authenticated', 'authenticated',
         '00000000-0000-0000-0000-000000000000' from generate_series(1, 6) n;
update public.profiles set role = 'admin_master', status = 'ativo' where id = '00000000-0000-4000-c000-000000000001';
update public.profiles set role = 'gerente', status = 'ativo' where id = '00000000-0000-4000-c000-000000000002';
update public.profiles set status = 'ativo' where id in ('00000000-0000-4000-c000-000000000003', '00000000-0000-4000-c000-000000000004');
update public.profiles set status = 'ativo', module_permissions = '{"diario": false}' where id = '00000000-0000-4000-c000-000000000005';
update public.profiles set role = 'cliente', status = 'ativo' where id = '00000000-0000-4000-c000-000000000006';
insert into public.membros (obra_id, profile_id)
  select o.id, ('00000000-0000-4000-c000-00000000000' || n)::uuid from public.obras o, generate_series(3, 6) n where o.codigo = 'APTO302';
-- Diário de hoje da APTO302 vira do usuário 3; um de 10 dias atrás também.
update public.diarios set created_by = '00000000-0000-4000-c000-000000000003'
  where obra_id = (select id from public.obras where codigo = 'APTO302')
    and data in (privado.hoje(), (select max(data) from public.diarios where data <= privado.hoje() - 10));

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000003","role":"authenticated"}', true);
insert into resultado select 'usuário: diários que vê, por obra', string_agg(distinct o.codigo, ', ') || ' (' || count(*) || ')'
  from public.diarios d join public.obras o on o.id = d.obra_id;
insert into resultado select 'usuário: fotos da EMLR', count(*)::text from public.fotos f join public.obras o on o.id = f.obra_id where o.codigo = 'EMLR';
with u as (update public.diarios set ocorrencias = 'teste' where data = privado.hoje()
  and obra_id = (select id from public.obras where codigo = 'APTO302') returning 1)
insert into resultado select 'usuário edita o próprio de hoje', count(*)::text || ' linha' from u;
with u as (update public.diarios set ocorrencias = 'teste' where created_by = '00000000-0000-4000-c000-000000000003'
  and data < privado.hoje() - 7 returning 1)
insert into resultado select 'usuário edita o próprio de 10 dias atrás', count(*)::text || ' linha' from u;
with u as (update public.diarios set ocorrencias = 'teste' where created_by is null
  and obra_id = (select id from public.obras where codigo = 'APTO302') returning 1)
insert into resultado select 'usuário edita diário de outra pessoa', count(*)::text || ' linha' from u;
with u as (delete from public.diarios where data = privado.hoje() returning 1)
insert into resultado select 'usuário apaga diário', count(*)::text || ' linha' from u;
do $$ begin
  -- Pelo id direto: o usuário não enxerga a EMLR, então um select em obras viria vazio e não provaria nada.
  insert into public.diarios (obra_id, data, clima, atividades) values (md5('lqz:o-emlr')::uuid, privado.hoje() + 1, 'Sol', 'x');
  insert into resultado values ('usuário cria diário na EMLR', 'PASSOU');
exception when others then insert into resultado values ('usuário cria diário na EMLR', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.diarios (obra_id, data, clima, atividades, created_by)
    select id, privado.hoje() + 1, 'Sol', 'x', '00000000-0000-4000-c000-000000000004' from public.obras where codigo = 'APTO302';
  insert into resultado values ('usuário cria diário em nome de outro', 'PASSOU');
exception when others then insert into resultado values ('usuário cria diário em nome de outro', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.diarios (obra_id, data, clima, atividades)
    select id, privado.hoje() + 1, 'Sol', 'x' from public.obras where codigo = 'APTO302';
  insert into resultado values ('usuário cria diário na APTO302', 'PASSOU');
  insert into public.diarios (obra_id, data, clima, atividades)
    select id, privado.hoje() + 1, 'Sol', 'x' from public.obras where codigo = 'APTO302';
  insert into resultado values ('segundo diário no mesmo dia', 'PASSOU');
exception when others then insert into resultado values ('segundo diário no mesmo dia', 'RECUSADO: ' || sqlerrm); end $$;
insert into resultado select 'usuário: nomes de quem lançou', count(*)::text
  from public.autores_dos_diarios((select id from public.obras where codigo = 'APTO302'));

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000004","role":"authenticated"}', true);
with u as (update public.diarios set ocorrencias = 'teste' where data = privado.hoje()
  and obra_id = (select id from public.obras where codigo = 'APTO302') returning 1)
insert into resultado select 'outro usuário edita o diário do colega', count(*)::text || ' linha' from u;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000005","role":"authenticated"}', true);
insert into resultado select 'usuário com Diário desligado vê', count(*)::text from public.diarios;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000006","role":"authenticated"}', true);
insert into resultado select 'cliente vê diários', count(*)::text from public.diarios;
insert into resultado select 'cliente vê fotos (só visíveis)', count(*) || ' de ' || count(*) filter (where visivel_cliente) from public.fotos;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000002","role":"authenticated"}', true);
insert into resultado select 'gerente vê diários, por obra', string_agg(distinct o.codigo, ', ') || ' (' || count(*) || ')'
  from public.diarios d join public.obras o on o.id = d.obra_id;
with u as (update public.diarios set ocorrencias = 'teste' where created_by is null and data < privado.hoje() - 7 returning 1)
insert into resultado select 'gerente edita diário antigo de outro', case when count(*) > 0 then 'editou' else '0' end from u;
reset role;
select * from resultado;
rollback;
