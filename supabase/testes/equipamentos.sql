-- Teste de Equipamentos (Fase 4). Roda numa transação DESFEITA: nada fica gravado.
-- Rodar pelo MCP (execute_sql). Contas: gerente (2), usuário da APTO302 (3), usuário da APTO302
-- com Equipamentos desligado (5), cliente da APTO302 (6). APTO302/EMLR pelos ids do seed.
begin;
create temp table resultado (teste text, deu text) on commit drop;
grant all on resultado to authenticated;
insert into auth.users (id, email, aud, role, instance_id)
  select ('00000000-0000-4000-e000-00000000000' || n)::uuid, 'equip' || n || '@teste.exemplo', 'authenticated', 'authenticated',
         '00000000-0000-0000-0000-000000000000' from generate_series(2, 6) n;
update public.profiles set role = 'gerente', status = 'ativo' where id = '00000000-0000-4000-e000-000000000002';
update public.profiles set status = 'ativo' where id = '00000000-0000-4000-e000-000000000003';
update public.profiles set status = 'ativo', module_permissions = '{"equipamentos": false}' where id = '00000000-0000-4000-e000-000000000005';
update public.profiles set role = 'cliente', status = 'ativo' where id = '00000000-0000-4000-e000-000000000006';
insert into public.membros (obra_id, profile_id)
  select md5('lqz:o-apto302')::uuid, ('00000000-0000-4000-e000-00000000000' || n)::uuid from generate_series(3, 6) n where n <> 4;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-e000-000000000003","role":"authenticated"}', true);
insert into resultado select 'usuário: equipamentos que vê, por obra', coalesce(string_agg(distinct o.codigo, ', '), '—') || ' (' || count(*) || ')'
  from public.equipamentos e left join public.obras o on o.id = e.obra_id;
insert into resultado select 'usuário: locadoras que vê', count(*)::text from public.locadoras_dos_equipamentos();
do $$ begin
  insert into public.equipamentos (obra_id, nome, origem, situacao) values (md5('lqz:o-apto302')::uuid, 'Furadeira teste', 'Próprio', 'Em uso');
  insert into resultado values ('usuário cadastra na APTO302', 'PASSOU');
exception when others then insert into resultado values ('usuário cadastra na APTO302', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.equipamentos (obra_id, nome, origem, situacao) values (md5('lqz:o-emlr')::uuid, 'Furadeira teste', 'Próprio', 'Em uso');
  insert into resultado values ('usuário cadastra na EMLR', 'PASSOU');
exception when others then insert into resultado values ('usuário cadastra na EMLR', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.equipamentos set obra_id = md5('lqz:o-emlr')::uuid where obra_id = md5('lqz:o-apto302')::uuid;
  insert into resultado values ('usuário leva equipamento para a EMLR', 'PASSOU');
exception when others then insert into resultado values ('usuário leva equipamento para a EMLR', 'RECUSADO: ' || sqlerrm); end $$;
with u as (update public.equipamentos set obra_id = null where obra_id = md5('lqz:o-apto302')::uuid and nome = 'Furadeira teste' returning 1)
insert into resultado select 'usuário manda para o depósito', count(*)::text || ' linha' from u;
with u as (update public.equipamentos set situacao = 'Parado' where obra_id = md5('lqz:o-emlr')::uuid returning 1)
insert into resultado select 'usuário mexe em equipamento da EMLR', count(*)::text || ' linha' from u;
with u as (delete from public.equipamentos where nome = 'Furadeira teste' returning 1)
insert into resultado select 'usuário apaga', count(*)::text || ' linha' from u;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-e000-000000000005","role":"authenticated"}', true);
insert into resultado select 'usuário com Equipamentos desligado vê', count(*)::text from public.equipamentos;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-e000-000000000006","role":"authenticated"}', true);
insert into resultado select 'cliente vê', count(*)::text from public.equipamentos;
insert into resultado select 'cliente: locadoras', count(*)::text from public.locadoras_dos_equipamentos();

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-e000-000000000002","role":"authenticated"}', true);
insert into resultado select 'gerente: equipamentos que vê, por obra', coalesce(string_agg(distinct coalesce(o.codigo, 'depósito'), ', '), '—') || ' (' || count(*) || ')'
  from public.equipamentos e left join public.obras o on o.id = e.obra_id;
with u as (delete from public.equipamentos where nome = 'Furadeira teste' returning 1)
insert into resultado select 'gerente apaga', count(*)::text || ' linha' from u;
reset role;
select * from resultado;
rollback;
