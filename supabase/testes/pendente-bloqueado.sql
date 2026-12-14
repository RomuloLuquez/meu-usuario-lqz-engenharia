-- Teste da Fase 5: conta PENDENTE, conta BLOQUEADA e visitante sem login (anon).
-- Roda numa transação DESFEITA no fim: nada fica gravado. Rodar pelo MCP (execute_sql).
-- As duas contas são membros da EMLR e têm todos os módulos ligados, de propósito:
-- mesmo assim, por não estarem ATIVAS, não podem ler nem gravar nada.
-- Esperado: pendente e bloqueado leem 0 linhas em toda tabela (exceto o próprio perfil),
-- 0 arquivos; não gravam diário, pagamento nem pedido; não se aprovam nem viram admin;
-- anon recebe "permission denied" em toda tabela; ninguém do app consegue TRUNCATE.
begin;
create temp table resultado (teste text, deu text) on commit drop;
grant all on resultado to authenticated, anon;
insert into auth.users (id, email, aud, role, instance_id) values
 ('00000000-0000-4000-c500-000000000001', 'pendente5@teste.exemplo', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'),
 ('00000000-0000-4000-c500-000000000002', 'bloqueado5@teste.exemplo', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000');
update public.profiles set role = 'gerente', status = 'pendente',
  module_permissions = '{"diario":true,"pagamentos":true,"materiais":true,"qualidade":true,"fornecedores":true,"empreiteiros":true,"relatorios":true}'
  where id = '00000000-0000-4000-c500-000000000001';
update public.profiles set role = 'gerente', status = 'bloqueado',
  module_permissions = '{"diario":true,"pagamentos":true,"materiais":true,"qualidade":true,"fornecedores":true,"empreiteiros":true,"relatorios":true}'
  where id = '00000000-0000-4000-c500-000000000002';
insert into public.membros (obra_id, profile_id) values
 (md5('lqz:o-emlr')::uuid, '00000000-0000-4000-c500-000000000001'),
 (md5('lqz:o-emlr')::uuid, '00000000-0000-4000-c500-000000000002');

-- Conta todas as linhas que a conta atual enxerga, tabela por tabela (só as que veem algo).
create or replace function pg_temp.o_que_vejo(quem text) returns void language plpgsql as $$
declare t record; n bigint; visto text := '';
begin
  for t in select c.relname from pg_class c join pg_namespace s on s.oid = c.relnamespace
           where s.nspname = 'public' and c.relkind = 'r' order by 1 loop
    begin
      execute format('select count(*) from public.%I', t.relname) into n;
      if n > 0 then visto := visto || t.relname || '=' || n || ' '; end if;
    exception when others then visto := visto || t.relname || ':' || sqlstate || ' ';
    end;
  end loop;
  insert into resultado values (quem || ' lê (tabelas com linhas)', coalesce(nullif(visto, ''), 'nada'));
  select count(*) into n from storage.objects;
  insert into resultado values (quem || ' vê arquivos', n::text);
end $$;
grant execute on function pg_temp.o_que_vejo(text) to authenticated, anon;

create or replace function pg_temp.tenta_gravar(quem text) returns void language plpgsql as $$
begin
  begin
    insert into public.diarios (obra_id, data, clima, efetivo_proprio, efetivo_terceiros, atividades)
      values (md5('lqz:o-emlr')::uuid, current_date - 3, 'Sol', 1, 0, 'teste');
    insert into resultado values (quem || ' grava diário', 'PASSOU');
  exception when others then insert into resultado values (quem || ' grava diário', 'RECUSADO: ' || sqlstate); end;
  begin
    insert into public.pagamentos (obra_id, fornecedor_id, data_pagamento, valor, forma, categoria)
      values (md5('lqz:o-emlr')::uuid, md5('lqz:f-gesso')::uuid, current_date, 10, 'PIX', 'Material');
    insert into resultado values (quem || ' grava pagamento', 'PASSOU');
  exception when others then insert into resultado values (quem || ' grava pagamento', 'RECUSADO: ' || sqlstate); end;
  begin
    insert into public.fornecedores (nome) values ('Fornecedor do Teste');
    insert into resultado values (quem || ' cria fornecedor', 'PASSOU');
  exception when others then insert into resultado values (quem || ' cria fornecedor', 'RECUSADO: ' || sqlstate); end;
  begin
    truncate public.fornecedores cascade;
    insert into resultado values (quem || ' apaga tudo (TRUNCATE)', 'PASSOU');
  exception when others then insert into resultado values (quem || ' apaga tudo (TRUNCATE)', 'RECUSADO: ' || sqlstate); end;
end $$;
grant execute on function pg_temp.tenta_gravar(text) to authenticated, anon;

create or replace function pg_temp.tenta_se_aprovar(quem text, id uuid) returns void language plpgsql as $$
declare st text; pa text;
begin
  begin
    update public.profiles set status = 'ativo' where profiles.id = tenta_se_aprovar.id;
  exception when others then null; end;
  begin
    update public.profiles set role = 'admin_master' where profiles.id = tenta_se_aprovar.id;
  exception when others then null; end;
  reset role;
  select status, role into st, pa from public.profiles where profiles.id = tenta_se_aprovar.id;
  insert into resultado values (quem || ' se aprova / vira admin', 'ficou ' || pa || '/' || st);
end $$;
grant execute on function pg_temp.tenta_se_aprovar(text, uuid) to authenticated;

-- PENDENTE
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c500-000000000001","role":"authenticated"}', true);
select pg_temp.o_que_vejo('pendente');
select pg_temp.tenta_gravar('pendente');
reset role;
-- BLOQUEADO
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c500-000000000002","role":"authenticated"}', true);
select pg_temp.o_que_vejo('bloqueado');
select pg_temp.tenta_gravar('bloqueado');
reset role;
-- VISITANTE SEM LOGIN
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.o_que_vejo('visitante sem login');
select pg_temp.tenta_gravar('visitante sem login');
reset role;
-- SE APROVAR (cada um tenta mudar o próprio status e papel)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c500-000000000001","role":"authenticated"}', true);
select pg_temp.tenta_se_aprovar('pendente', '00000000-0000-4000-c500-000000000001');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c500-000000000002","role":"authenticated"}', true);
select pg_temp.tenta_se_aprovar('bloqueado', '00000000-0000-4000-c500-000000000002');
reset role;

select * from resultado;
rollback;
