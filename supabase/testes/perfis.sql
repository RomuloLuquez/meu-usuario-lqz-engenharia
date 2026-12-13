-- Teste de permissões de profiles (Fase 2). Roda tudo numa transação DESFEITA no fim:
-- nenhuma conta fica criada. Rodar pelo MCP (execute_sql) depois de mexer em profiles.
-- Esperado: com o banco vazio, 1º cadastro admin_master/ativo e 2º usuario/pendente (com contas já
-- existentes, os dois nascem usuario/pendente e o teste promove o 1º); pendente vê 1 perfil, não se
-- aprova (status continua pendente), não vira admin (0 linhas), não cria perfil (permission denied),
-- lê 0 obras, não liga módulo para si (recusado); admin vê todas as contas, não muda o próprio papel nem os próprios
-- módulos (recusado), aprova o outro (ativo), liga um módulo dele ({"pagamentos": true}) e não grava
-- módulo com valor que não seja true/false (recusado pelo CHECK).
begin;
create temp table resultado (teste text, deu text) on commit drop;
grant all on resultado to authenticated;
insert into auth.users (id, email, raw_user_meta_data, aud, role, instance_id) values
 ('00000000-0000-4000-a000-000000000001', 'primeiro@teste.exemplo', '{"nome":"Primeiro"}', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'),
 ('00000000-0000-4000-a000-000000000002', 'segundo@teste.exemplo', '{"nome":"Segundo"}', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000');
insert into resultado select 'cadastros nascem como', string_agg(email || '=' || role || '/' || status, ', ' order by email) from public.profiles where email like '%@teste.exemplo';
-- Com o banco já tendo contas, nenhum dos dois nasce admin: o teste promove o primeiro (como dono do banco, fora do gatilho).
update public.profiles set role = 'admin_master', status = 'ativo' where id = '00000000-0000-4000-a000-000000000001';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-000000000002","role":"authenticated"}', true);
insert into resultado select 'pendente vê quantos perfis', count(*)::text from public.profiles;
do $$ begin
  update public.profiles set status = 'ativo' where id = '00000000-0000-4000-a000-000000000002';
  insert into resultado values ('pendente se aprova', 'status ficou: ' || (select status from public.profiles where id='00000000-0000-4000-a000-000000000002'));
exception when others then insert into resultado values ('pendente se aprova', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.profiles set role = 'admin_master' where id = '00000000-0000-4000-a000-000000000002';
  insert into resultado values ('pendente vira admin', 'virou admin: ' || (select count(*) from public.profiles where role='admin_master' and id='00000000-0000-4000-a000-000000000002'));
exception when others then insert into resultado values ('pendente vira admin', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.profiles (id, email, role, status) values ('00000000-0000-4000-a000-000000000002', 'x@x.exemplo', 'admin_master', 'ativo');
  insert into resultado values ('pendente cria perfil admin', 'PASSOU');
exception when others then insert into resultado values ('pendente cria perfil admin', 'RECUSADO: ' || sqlerrm); end $$;
insert into resultado select 'pendente lê obras', count(*)::text from public.obras;
do $$ begin
  update public.profiles set module_permissions = '{"pagamentos": true}' where id = '00000000-0000-4000-a000-000000000002';
  insert into resultado values ('pendente liga módulo para si', 'módulos: ' || (select module_permissions::text from public.profiles where id='00000000-0000-4000-a000-000000000002'));
exception when others then insert into resultado values ('pendente liga módulo para si', 'RECUSADO: ' || sqlerrm); end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-000000000001","role":"authenticated"}', true);
insert into resultado select 'admin vê quantos perfis', count(*)::text from public.profiles;
do $$ begin
  update public.profiles set role = 'gerente' where id = '00000000-0000-4000-a000-000000000001';
  insert into resultado values ('admin muda o próprio papel', 'PASSOU');
exception when others then insert into resultado values ('admin muda o próprio papel', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.profiles set status = 'ativo' where id = '00000000-0000-4000-a000-000000000002';
  insert into resultado values ('admin aprova o outro', 'status ficou: ' || (select status from public.profiles where id='00000000-0000-4000-a000-000000000002'));
exception when others then insert into resultado values ('admin aprova o outro', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.profiles set module_permissions = '{"relatorios": false}' where id = '00000000-0000-4000-a000-000000000001';
  insert into resultado values ('admin mexe nos próprios módulos', 'PASSOU');
exception when others then insert into resultado values ('admin mexe nos próprios módulos', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.profiles set module_permissions = '{"pagamentos": true}' where id = '00000000-0000-4000-a000-000000000002';
  insert into resultado values ('admin liga módulo do outro', 'módulos: ' || (select module_permissions::text from public.profiles where id='00000000-0000-4000-a000-000000000002'));
exception when others then insert into resultado values ('admin liga módulo do outro', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.profiles set module_permissions = '{"pagamentos": "sim"}' where id = '00000000-0000-4000-a000-000000000002';
  insert into resultado values ('módulo com valor torto', 'PASSOU');
exception when others then insert into resultado values ('módulo com valor torto', 'RECUSADO: ' || sqlerrm); end $$;
reset role;
select * from resultado;
rollback;
